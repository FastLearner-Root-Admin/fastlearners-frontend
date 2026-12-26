"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpen, Wifi, WifiOff } from "lucide-react";

import { getLessonScore } from "@/lib/api/lessons";
import { useLessonsStore } from "@/lib/store/lessons";
import { LessonContent } from "@/lib/types/lessons";

// Enhanced error types for better error handling
export type ErrorType =
  | "network"
  | "not_found"
  | "unauthorized"
  | "subscription"
  | "server"
  | "unknown";

export interface EnhancedError {
  type: ErrorType;
  message: string;
  details?: string;
  canRetry: boolean;
}

interface UseLessonDataParams {
  lessonId?: number;
  subjectSlug?: string;
  topicSlug?: string;
  autoLoad?: boolean;
  selectedLesson: LessonContent | null;
  progress: number;
}

interface UseLessonDataReturn {
  lessonScore: string | null;
  enhancedError: EnhancedError | null;
  estimatedTimeRemaining: number | null;
  handleRetry: () => Promise<void>;
}

export function useLessonData({
  lessonId,
  subjectSlug,
  topicSlug,
  autoLoad = true,
  selectedLesson,
  progress,
}: UseLessonDataParams): UseLessonDataReturn {
  const {
    fetchLessonContentBySlug,
    fetchLessonContentById,
    setError,
    setIsLoadingLessonContent,
    clearError,
    error,
    isOffline,
  } = useLessonsStore();

  const [lessonScore, setLessonScore] = useState<string | null>(null);

  // Parse error into enhanced format
  const parseError = useCallback(
    (error: string | null): EnhancedError | null => {
      if (!error) return null;

      const lower = error.toLowerCase();

      if (
        lower.includes("active subscription") ||
        lower.includes("please subscribe") ||
        lower.includes("subscription required")
      ) {
        return {
          type: "subscription",
          message: "Subscription Required",
          details: error,
          canRetry: false,
        };
      }

      if (
        error.includes("Network Error") ||
        lower.includes("offline") ||
        lower.includes("fetch")
      ) {
        return {
          type: "network",
          message: "Connection Error",
          details:
            "Unable to connect to the server. Please check your internet connection.",
          canRetry: true,
        };
      }
      if (error.includes("404") || lower.includes("not found")) {
        return {
          type: "not_found",
          message: "Lesson Not Found",
          details:
            "The requested lesson could not be found. It may have been moved or deleted.",
          canRetry: false,
        };
      }
      if (error.includes("401") || lower.includes("unauthorized")) {
        return {
          type: "unauthorized",
          message: "Access Denied",
          details: "You do not have permission to access this lesson.",
          canRetry: false,
        };
      }
      if (error.includes("500") || lower.includes("server")) {
        return {
          type: "server",
          message: "Server Error",
          details: "The server encountered an error. Please try again later.",
          canRetry: true,
        };
      }
      return {
        type: "unknown",
        message: "Unable to Load Lesson",
        details: error,
        canRetry: true,
      };
    },
    [],
  );

  const enhancedError = useMemo(() => parseError(error), [error, parseError]);

  // Calculate estimated time remaining
  const calculateEstimatedTimeRemaining = useCallback(() => {
    if (!selectedLesson || progress >= 100) return null;

    const concepts = selectedLesson.concepts || [];
    const totalSections = concepts.length + 3; // overview + concepts + summary + exercises
    const completedSectionsCount = Math.floor((progress / 100) * totalSections);
    const remainingSections = totalSections - completedSectionsCount;

    // Estimate 5 minutes per section on average
    const estimatedMinutes = remainingSections * 5;
    return estimatedMinutes;
  }, [selectedLesson, progress]);

  const estimatedTimeRemaining = useMemo(
    () => calculateEstimatedTimeRemaining(),
    [calculateEstimatedTimeRemaining],
  );

  // Fetch lesson score
  useEffect(() => {
    const fetchLessonScore = async () => {
      if (!selectedLesson?.id) return;
      const response = await getLessonScore(selectedLesson.id);
      if (response.success && response.content) {
        setLessonScore(response.content.lesson_total_score);
      }
    };

    fetchLessonScore();
  }, [selectedLesson?.id]);

  // Load lesson content
  useEffect(() => {
    const loadLesson = async () => {
      if (subjectSlug && topicSlug && autoLoad) {
        try {
          await fetchLessonContentBySlug(subjectSlug, topicSlug);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to load lesson",
          );
          setIsLoadingLessonContent(false);
        }
      } else if (lessonId && autoLoad) {
        try {
          await fetchLessonContentById(lessonId);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to load lesson",
          );
          setIsLoadingLessonContent(false);
        }
      }
    };

    loadLesson();

    return () => {
      // Optional: Clear selected lesson when component unmounts
      // clearSelectedLesson();
    };
  }, [
    lessonId,
    subjectSlug,
    topicSlug,
    autoLoad,
    fetchLessonContentBySlug,
    fetchLessonContentById,
    setError,
    setIsLoadingLessonContent,
  ]);

  const handleRetry = async () => {
    if (subjectSlug && topicSlug) {
      clearError();
      await fetchLessonContentBySlug(subjectSlug, topicSlug);
    } else if (lessonId) {
      clearError();
      await fetchLessonContentById(lessonId);
    }
  };

  return {
    lessonScore,
    enhancedError,
    estimatedTimeRemaining,
    handleRetry,
  };
}
