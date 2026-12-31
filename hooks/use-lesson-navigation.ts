"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";

import { markLessonComplete } from "@/lib/api/lessons";
import { useLessonsStore } from "@/lib/store/lessons";
import { Concept, LessonContent } from "@/lib/types/lessons";
import { SectionProgress } from "@/lib/types/progress";
import { userHasRole } from "@/lib/utils/roles";

interface UseLessonNavigationParams {
  selectedLesson: LessonContent | null;
  currentStepIndex: number;
  sectionProgress: Record<string, SectionProgress>;
  concepts: Concept[];
  checkCurrentStepCompletion: () => Promise<boolean>;
  nextStep: () => Promise<boolean>;
  prevStep: () => void;
  fetchCompletionData: (lessonId: number) => Promise<void>;
}

export function useLessonNavigation({
  selectedLesson,
  currentStepIndex,
  sectionProgress,
  concepts,
  checkCurrentStepCompletion,
  nextStep,
  prevStep,
  fetchCompletionData,
}: UseLessonNavigationParams) {
  const router = useRouter();
  const [celebrationShown, setCelebrationShown] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const isProcessing = useRef(false);

  // Memoize validation logic
  const validSectionIds = useMemo(
    () => [
      "overview",
      ...concepts.map((c) => `concept_${c.id}`),
      "summary_application",
      "general_exercises",
    ],
    [concepts],
  );

  const allSectionsComplete = useMemo(
    () => validSectionIds.every((id) => sectionProgress[id]?.isCompleted),
    [validSectionIds, sectionProgress],
  );

  const handleNext = useCallback(async () => {
    if (isRedirecting || isProcessing.current) return;
    isProcessing.current = true;

    if (process.env.NODE_ENV === "development") {
      performance.mark("navigation-start");
    }

    try {
      const canProceed = await checkCurrentStepCompletion();

      if (canProceed) {
        const moved = await nextStep();
        const isLastStep = currentStepIndex === concepts.length + 2;

        // Use fresh state for final completion check to avoid stale closure issues
        const { sectionProgress: currentSectionProgress } =
          useLessonsStore.getState();

        // Re-validate completion with fresh state
        const isActuallyComplete = validSectionIds.every(
          (id) => currentSectionProgress[id]?.isCompleted,
        );

        if (!moved && isLastStep && selectedLesson?.id) {
          const isSuperAdmin =
            useLessonsStore.getState().isSuperadminMode ||
            userHasRole(useAuthStore.getState().user, "superadmin");

          if (isSuperAdmin) {
            setCelebrationShown(true);
            toast.success("Lesson preview complete", {
              description: "You have reached the end of this lesson.",
            });
            return;
          }

          // Self-healing: Verify any missing sections against backend checks & local exercise progress
          const missing = validSectionIds.filter(
            (id) => !currentSectionProgress[id]?.isCompleted,
          );
          let healedCount = 0;

          if (missing.length > 0) {
            const { markSectionCompleted, exerciseProgress } =
              useLessonsStore.getState();

            for (const sectionId of missing) {
              try {
                let verified = false;
                let sectionType:
                  | "overview"
                  | "concept"
                  | "summary_application"
                  | "general_exercises" = "overview";

                if (sectionId === "overview") {
                  sectionType = "overview";
                  const { checkLessonOverview } =
                    await import("@/lib/api/lessons");
                  const res = await checkLessonOverview(selectedLesson.id);
                  if (
                    res?.success &&
                    (res?.content?.check?.is_completed ??
                      (res?.content as any)?.is_completed)
                  ) {
                    verified = true;
                  }
                } else if (sectionId === "summary_application") {
                  sectionType = "summary_application";
                  const { checkLessonSummaryAndApplication } =
                    await import("@/lib/api/lessons");
                  const res = await checkLessonSummaryAndApplication(
                    selectedLesson.id,
                  );
                  if (
                    res?.success &&
                    (res?.content?.check?.is_completed ??
                      (res?.content as any)?.is_completed)
                  ) {
                    verified = true;
                  }
                } else if (sectionId.startsWith("concept_")) {
                  sectionType = "concept";
                  const conceptId = Number(sectionId.replace("concept_", ""));
                  const conceptObj = concepts.find((c) => c.id === conceptId);
                  if (
                    conceptObj &&
                    (!conceptObj.exercises?.length ||
                      conceptObj.exercises.every(
                        (ex) =>
                          exerciseProgress[ex.id]?.isCompleted &&
                          exerciseProgress[ex.id]?.isCorrect,
                      ))
                  ) {
                    verified = true;
                  } else if (conceptId) {
                    const { checkLessonConcept } =
                      await import("@/lib/api/lessons");
                    const res = await checkLessonConcept(
                      selectedLesson.id,
                      conceptId,
                    );
                    if (
                      res?.success &&
                      (res?.content?.check?.is_completed ??
                        (res?.content as any)?.is_completed)
                    ) {
                      verified = true;
                    }
                  }
                } else if (sectionId === "general_exercises") {
                  sectionType = "general_exercises";
                  const genExercises = selectedLesson.general_exercises || [];
                  if (
                    genExercises.length === 0 ||
                    genExercises.every(
                      (ex) => exerciseProgress[ex.id]?.isCompleted,
                    )
                  ) {
                    verified = true;
                  } else {
                    const { checkLessonGeneralExercises } =
                      await import("@/lib/api/lessons");
                    const res = await checkLessonGeneralExercises(
                      selectedLesson.id,
                    );
                    if (
                      res?.success &&
                      (res?.content?.check?.is_completed ??
                        (res?.content as any)?.is_completed)
                    ) {
                      verified = true;
                    }
                  }
                }

                if (verified) {
                  markSectionCompleted(sectionId, sectionType);
                  healedCount++;
                }
              } catch (err) {
                console.error(`Failed to self-heal section ${sectionId}`, err);
              }
            }
          }

          // Re-evaluate completion after attempted healing
          const { sectionProgress: updatedProgress } =
            useLessonsStore.getState();
          const isNowComplete = validSectionIds.every(
            (id) => updatedProgress[id]?.isCompleted,
          );

          if (isNowComplete) {
            try {
              setIsRedirecting(true);
              await Promise.allSettled([
                markLessonComplete(selectedLesson.id),
                fetchCompletionData(selectedLesson.id),
              ]);
              setCelebrationShown(true);
              router.push(`/dashboard/lessons/completed/${selectedLesson.id}`);
            } catch (error) {
              setIsRedirecting(false);
              console.error("Error fetching completion data:", error);
              setCelebrationShown(false);
              toast.error("Failed to load completion summary");
            }
          } else {
            const remainingMissing = validSectionIds.filter(
              (id) => !updatedProgress[id]?.isCompleted,
            );
            console.warn(
              "Cannot finish lesson. Missing sections:",
              remainingMissing,
            );
            toast.warning("Lesson Incomplete", {
              description: `Please complete all sections first. Missing: ${remainingMissing.length}. Try going back.`,
            });
          }
        }
      } else {
        toast.error("Cannot proceed", {
          description: "Please complete the current section first.",
        });
      }
    } catch (error) {
      console.error("Navigation error:", error);
    } finally {
      isProcessing.current = false;
      if (process.env.NODE_ENV === "development") {
        performance.mark("navigation-end");
        performance.measure("navigation", "navigation-start", "navigation-end");
      }
    }
  }, [
    checkCurrentStepCompletion,
    nextStep,
    currentStepIndex,
    concepts.length,
    validSectionIds, // Dependency for validation logic
    celebrationShown,
    selectedLesson,
    fetchCompletionData,
    router,
    isRedirecting,
  ]);

  const handlePrev = useCallback(() => {
    prevStep();
  }, [prevStep]);

  const handleNavigateToSection = useCallback(
    (stepIndex: number) => {
      // Preserve exact logic using store state for fresh data
      const { sectionProgress, isSuperadminMode } = useLessonsStore.getState();
      const isSuperAdmin =
        isSuperadminMode ||
        userHasRole(useAuthStore.getState().user, "superadmin");
      const currentConcepts = selectedLesson?.concepts || [];

      let sectionId = "";
      if (stepIndex === 0) {
        sectionId = "overview";
      } else if (stepIndex <= currentConcepts.length) {
        const concept = currentConcepts[stepIndex - 1];
        if (concept) sectionId = `concept_${concept.id}`;
      } else if (stepIndex === currentConcepts.length + 1) {
        sectionId = "summary_application";
      } else if (stepIndex === currentConcepts.length + 2) {
        sectionId = "general_exercises";
      }

      const sectionProgressData = sectionProgress[sectionId];
      const isCurrent = stepIndex === currentStepIndex;
      const isCompleted = sectionProgressData?.isCompleted;

      if (isSuperAdmin || isCompleted || isCurrent || stepIndex === 0) {
        useLessonsStore.setState({ currentStepIndex: stepIndex });
      } else {
        toast.warning("Section not accessible", {
          description: "Complete previous sections first.",
        });
      }
    },
    [selectedLesson, currentStepIndex],
  );

  return {
    handleNext,
    handlePrev,
    handleNavigateToSection,
    isRedirecting,
    celebrationShown,
    setCelebrationShown, // Exposed to allow LessonViewer to reset state
  };
}
