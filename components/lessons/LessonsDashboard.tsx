"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  Loader2,
  Lock,
  PlayCircle,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

import { getSubjectsWithSlugs } from "@/lib/api/lessons";
import type { TopicItem, TopicsByTerm } from "@/lib/types/lessons";
import { cn } from "@/lib/utils";
import { userHasRole } from "@/lib/utils/roles";
import { useLessonCompletion } from "@/hooks/use-lesson-completion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useAcademicContext,
  useAcademicDisplay,
} from "@/components/providers/academic-context";

export function LessonsDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subjectParam = searchParams.get("subject");
  const subjectIdParam = searchParams.get("subjectId");

  const { currentClass, currentTerm } = useAcademicContext();
  const { classDisplay, termDisplay } = useAcademicDisplay();
  const { user } = useAuthStore();
  const isSuperAdmin = userHasRole(user, "superadmin");
  const lockedParam = searchParams.get("locked");
  const lockedToastShownRef = useRef(false);

  useEffect(() => {
    if (lockedParam === "true" && !lockedToastShownRef.current) {
      lockedToastShownRef.current = true;
      toast.warning("Complete previous lesson first", {
        description: "Finish the previous lesson to unlock this topic.",
      });
    } else if (lockedParam !== "true") {
      lockedToastShownRef.current = false;
    }
  }, [lockedParam]);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableSubjects, setAvailableSubjects] = useState<
    Array<{ id: number; name: string; slug?: string }>
  >([]);
  const [selectedSubjectTopics, setSelectedSubjectTopics] =
    useState<TopicsByTerm | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(
    subjectIdParam || "all",
  );

  // Sync state with URL params when they change (e.g., back/forward navigation)
  useEffect(() => {
    const urlSubject = searchParams.get("subject");
    const urlSubjectId = searchParams.get("subjectId");
    if (urlSubject) {
      const subject = availableSubjects.find((s) => s.slug === urlSubject);
      if (subject) {
        setSelectedSubjectId(String(subject.id));
      }
    } else if (urlSubjectId && urlSubjectId !== selectedSubjectId) {
      setSelectedSubjectId(urlSubjectId);
    } else if (!urlSubject && !urlSubjectId && selectedSubjectId !== "all") {
      setSelectedSubjectId("all");
    }
  }, [searchParams, selectedSubjectId, availableSubjects]);

  // Fetch subjects from /api/lessons/ endpoint
  useEffect(() => {
    const fetchSubjects = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await getSubjectsWithSlugs();

        if (!response.success) {
          setError(response.message || "Failed to fetch subjects");
          setAvailableSubjects([]);
          return;
        }

        if (response.content?.subjects) {
          const subjects = response.content.subjects.map(
            (s: { id: number; name: string; slug: string }) => ({
              id: s.id,
              name: s.name,
              slug: s.slug,
            }),
          );
          setAvailableSubjects(subjects);
        } else {
          setError(response.message || "No subjects found");
          setAvailableSubjects([]);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to fetch subjects";
        setError(errorMessage);
        setAvailableSubjects([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSubjects();
  }, [user?.class, user?.discipline]);

  const selectedSubject = availableSubjects.find(
    (s) => String(s.id) === selectedSubjectId,
  );

  // Fetch topics when a subject is selected
  useEffect(() => {
    const loadTopics = async () => {
      if (selectedSubjectId === "all") {
        setSelectedSubjectTopics(null);
        return;
      }

      const subject = availableSubjects.find(
        (s) => String(s.id) === selectedSubjectId,
      );

      if (!subject || !subject.slug) {
        setSelectedSubjectTopics(null);
        return;
      }

      setIsLoadingTopics(true);
      setError(null);

      try {
        const response = await fetch(`/api/lessons/${subject.slug}`, {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          credentials: "include",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Failed to load topics");
          setSelectedSubjectTopics(null);
          return;
        }

        if (data.success && data.content?.topics) {
          setSelectedSubjectTopics(data.content.topics);
        } else {
          setError(data.message || "No topics found");
          setSelectedSubjectTopics(null);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to load topics";
        setError(errorMessage);
        setSelectedSubjectTopics(null);
      } finally {
        setIsLoadingTopics(false);
      }
    };

    loadTopics();
  }, [selectedSubjectId, availableSubjects]);

  useEffect(() => {
    if (!currentClass || !currentTerm) {
      setIsLoading(false);
      return;
    }
    setIsLoading(false);
  }, [currentClass, currentTerm]);

  // Combine all term topics for parallel completion checks
  const allTopics = useMemo<TopicItem[]>(() => {
    if (!selectedSubjectTopics) return [];
    return [
      ...(selectedSubjectTopics.first_term || []),
      ...(selectedSubjectTopics.second_term || []),
      ...(selectedSubjectTopics.third_term || []),
    ];
  }, [selectedSubjectTopics]);

  const { completionMap } = useLessonCompletion(allTopics);

  const renderTermTopics = (termValue: string, topics: TopicItem[]) => {
    if (!topics || topics.length === 0 || !selectedSubject?.slug) return null;

    return (
      <TabsContent value={termValue} className="space-y-3">
        {topics.map((topic: TopicItem, index: number) => {
          const isCompleted = Boolean(completionMap[topic.id]);
          const prevTopicCompleted =
            index === 0 ? true : Boolean(completionMap[topics[index - 1].id]);
          const isLocked = !isSuperAdmin && index > 0 && !prevTopicCompleted;

          return (
            <TooltipProvider key={topic.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Card
                    className={cn(
                      "group border-2 bg-gradient-to-r from-background to-muted/30 transition-all duration-300",
                      isLocked
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer hover:border-primary hover:shadow-lg",
                    )}
                    onClick={
                      isLocked
                        ? undefined
                        : () =>
                            router.push(
                              `/dashboard/lessons/${selectedSubject.slug}/${topic.slug}`,
                            )
                    }
                    aria-disabled={isLocked}
                  >
                    <CardContent className="responsive-padding">
                      <div className="flex items-center justify-between gap-3">
                        <div className="responsive-gap flex min-w-0 items-center">
                          <div
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors sm:size-12",
                              isLocked
                                ? "bg-muted text-muted-foreground"
                                : isCompleted
                                  ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400"
                                  : "bg-primary/10 text-primary group-hover:bg-primary/20",
                            )}
                          >
                            {isLocked ? (
                              <Lock className="size-4 sm:size-5" />
                            ) : isCompleted ? (
                              <CheckCircle2 className="size-4 sm:size-5" />
                            ) : (
                              <PlayCircle className="size-4 sm:size-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-semibold sm:text-xs"
                              >
                                Week {topic.week}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground sm:text-xs">
                                Lesson {index + 1}
                              </span>
                            </div>
                            <h3
                              className={cn(
                                "mt-1 break-words text-base font-semibold transition-colors sm:text-lg",
                                !isLocked && "group-hover:text-primary",
                              )}
                            >
                              {topic.topic}
                            </h3>
                            {isLocked && (
                              <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground sm:hidden">
                                <Lock className="size-3.5 shrink-0" />
                                <span>Complete previous lesson first</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {isCompleted && (
                            <CheckCircle2 className="size-5 text-green-600" />
                          )}
                          {isLocked ? (
                            <div className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                              <Lock className="size-4" />
                              <span>Complete previous lesson first</span>
                            </div>
                          ) : (
                            <ChevronRight className="size-4 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary sm:size-5" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TooltipTrigger>
                <TooltipContent>
                  <p>
                    {isLocked
                      ? "Complete previous lesson first"
                      : "Click to start learning"}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        })}
      </TabsContent>
    );
  };

  // Calculate topic counts
  const totalTopics =
    (selectedSubjectTopics?.first_term?.length || 0) +
    (selectedSubjectTopics?.second_term?.length || 0) +
    (selectedSubjectTopics?.third_term?.length || 0);

  if (!currentClass || !currentTerm) {
    return (
      <div className="container mx-auto px-4 py-6 sm:px-6">
        <Card className="border-2 border-dashed">
          <CardContent className="p-12 text-center">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-primary/10 sm:size-20">
              <GraduationCap className="size-8 text-primary sm:size-10" />
            </div>
            <h3 className="mb-2 text-xl font-bold sm:text-2xl">
              Select Class and Term
            </h3>
            <p className="mb-6 text-muted-foreground">
              Please select your class and term to view available lessons.
            </p>
            <Button
              size="default"
              className="bg-primary hover:bg-primary/90 sm:h-11 sm:px-8"
              onClick={() => router.push("/dashboard/subjects")}
            >
              Go to Subjects
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (
    selectedSubjectId === "all" &&
    availableSubjects.length === 0 &&
    !isLoading
  ) {
    return (
      <div className="space-y-6">
        <Card className="border-2 border-dashed">
          <CardContent className="p-12 text-center">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-primary/10 sm:size-20">
              <BookOpen className="size-8 text-primary sm:size-10" />
            </div>
            <h3 className="mb-2 text-xl font-bold sm:text-2xl">
              No Subjects Registered
            </h3>
            <p className="mb-6 text-muted-foreground">
              Please register your subjects to view available lessons.
            </p>
            <Button
              size="default"
              className="bg-primary hover:bg-primary/90 sm:h-11 sm:px-8"
              onClick={() => router.push("/dashboard/subjects")}
            >
              Register Subjects
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="responsive-padding relative min-w-0 overflow-hidden rounded-2xl bg-gradient-to-br from-primary/10 via-primary/5 to-background">
        <div className="relative z-10">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary/20 sm:size-10 md:size-12">
              <GraduationCap className="size-4 text-primary sm:size-5 md:size-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                Interactive Lessons
              </h1>
            </div>
          </div>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base md:text-lg">
            Explore engaging, interactive lessons designed to help you master
            each topic. Start learning at your own pace.
          </p>
        </div>
        <div className="absolute right-0 top-0 -z-0 size-64 rounded-full bg-primary/5 blur-3xl" />
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive" className="border-2">
          <AlertCircle className="size-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setError(null);
                  if (currentClass && currentTerm) {
                    setIsLoading(true);
                    setSelectedSubjectId(selectedSubjectId);
                  }
                }}
              >
                Retry
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/subjects")}
              >
                Go to Subjects
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Subject Selector */}
      <Card className="border-2 shadow-lg">
        <CardHeader className="pb-4">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div>
              <CardTitle className="text-xl sm:text-2xl">
                Choose Your Subject
              </CardTitle>
              <CardDescription className="mt-1">
                Select a subject to explore available lessons
              </CardDescription>
            </div>
            <Badge variant="secondary" className="text-xs sm:text-sm">
              {availableSubjects.length} Subjects
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedSubjectId}
            onValueChange={(value) => {
              setSelectedSubjectId(value);
              const subject = availableSubjects.find(
                (s) => String(s.id) === value,
              );
              const newUrl = subject?.slug
                ? `/dashboard/lessons?subject=${subject.slug}`
                : value !== "all"
                  ? `/dashboard/lessons?subjectId=${value}`
                  : "/dashboard/lessons";
              router.push(newUrl);
            }}
          >
            <SelectTrigger className="h-control-lg text-base sm:h-14">
              <SelectValue placeholder="Select Subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {availableSubjects.map((subject) => (
                <SelectItem key={subject.id} value={String(subject.id)}>
                  {subject.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Topics Display */}
      {selectedSubjectId !== "all" &&
        selectedSubject &&
        selectedSubject.slug && (
          <Card className="border-2 shadow-lg">
            <CardHeader>
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div>
                  <CardTitle className="flex items-center gap-3 text-xl sm:text-2xl">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 sm:size-10">
                      <BookOpen className="size-4 text-primary sm:size-5" />
                    </div>
                    {selectedSubject.name} Lessons
                  </CardTitle>
                  <CardDescription className="mt-2">
                    {totalTopics > 0
                      ? `${totalTopics} topics available across all terms`
                      : "No topics available"}
                  </CardDescription>
                </div>
                {totalTopics > 0 && (
                  <Badge variant="default" className="text-xs sm:text-sm">
                    {totalTopics} Topics
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingTopics ? (
                <div className="space-y-4 py-8">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : selectedSubjectTopics ? (
                <Tabs defaultValue="first_term" className="w-full">
                  <TabsList className="no-scrollbar mb-6 flex w-full flex-nowrap overflow-x-auto bg-muted/50 p-1">
                    {selectedSubjectTopics.first_term &&
                      selectedSubjectTopics.first_term.length > 0 && (
                        <TabsTrigger
                          value="first_term"
                          className="flex-1 px-4 py-2 text-xs transition-all duration-200 sm:text-sm"
                        >
                          <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
                            <TrendingUp className="size-4 sm:size-5" />
                            <span className="whitespace-nowrap">
                              First Term
                            </span>
                            <Badge
                              variant="secondary"
                              className="ml-0 h-5 scale-75 px-1.5 sm:ml-1 sm:scale-100"
                            >
                              {selectedSubjectTopics.first_term.length}
                            </Badge>
                          </span>
                        </TabsTrigger>
                      )}
                    {selectedSubjectTopics.second_term &&
                      selectedSubjectTopics.second_term.length > 0 && (
                        <TabsTrigger
                          value="second_term"
                          className="flex-1 px-4 py-2 text-xs transition-all duration-200 sm:text-sm"
                        >
                          <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
                            <TrendingUp className="size-4 sm:size-5" />
                            <span className="whitespace-nowrap">
                              Second Term
                            </span>
                            <Badge
                              variant="secondary"
                              className="ml-0 h-5 scale-75 px-1.5 sm:ml-1 sm:scale-100"
                            >
                              {selectedSubjectTopics.second_term.length}
                            </Badge>
                          </span>
                        </TabsTrigger>
                      )}
                    {selectedSubjectTopics.third_term &&
                      selectedSubjectTopics.third_term.length > 0 && (
                        <TabsTrigger
                          value="third_term"
                          className="flex-1 px-4 py-2 text-xs transition-all duration-200 sm:text-sm"
                        >
                          <span className="flex flex-col items-center gap-1 sm:flex-row sm:gap-2">
                            <TrendingUp className="size-4 sm:size-5" />
                            <span className="whitespace-nowrap">
                              Third Term
                            </span>
                            <Badge
                              variant="secondary"
                              className="ml-0 h-5 scale-75 px-1.5 sm:ml-1 sm:scale-100"
                            >
                              {selectedSubjectTopics.third_term.length}
                            </Badge>
                          </span>
                        </TabsTrigger>
                      )}
                  </TabsList>

                  {/* First Term */}
                  {renderTermTopics(
                    "first_term",
                    selectedSubjectTopics.first_term,
                  )}

                  {/* Second Term */}
                  {renderTermTopics(
                    "second_term",
                    selectedSubjectTopics.second_term,
                  )}

                  {/* Third Term */}
                  {renderTermTopics(
                    "third_term",
                    selectedSubjectTopics.third_term,
                  )}

                  {/* No topics message */}
                  {totalTopics === 0 && (
                    <div className="py-12 text-center">
                      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-muted sm:size-16">
                        <BookOpen className="size-6 text-muted-foreground sm:size-8" />
                      </div>
                      <h3 className="mb-2 text-base font-semibold sm:text-lg">
                        No topics available
                      </h3>
                      <p className="text-muted-foreground">
                        Topics for this subject will appear here when available.
                      </p>
                    </div>
                  )}
                </Tabs>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
            </CardContent>
          </Card>
        )}

      {selectedSubjectId === "all" && (
        <Card className="border-2 border-dashed">
          <CardContent className="p-6 text-center sm:p-8 md:p-12">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-primary/10 sm:size-20">
              <Sparkles className="size-8 text-primary sm:size-10" />
            </div>
            <h3 className="mb-2 text-xl font-bold sm:text-2xl">
              Select a Subject
            </h3>
            <p className="mb-6 text-sm text-muted-foreground sm:text-base">
              Choose a subject from the dropdown above to view available topics
              and lessons.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
