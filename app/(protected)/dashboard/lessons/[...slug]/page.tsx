import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { UPSTREAM_BASE } from "@/lib/api/client";
import { AUTH_EXPIRES_COOKIE, AUTH_TOKEN_COOKIE } from "@/lib/server/cookie-constants";
import { findTopicTermContext } from "@/lib/utils/lesson-topics";
import { userHasRole } from "@/lib/utils/roles";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LessonViewer } from "@/components/lessons/LessonViewer";

// Helper function to format slugs into readable titles
function formatSlug(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string[] };
}): Promise<Metadata> {
  const { slug } = params;

  if (!slug || slug.length !== 2) {
    return {
      title: "Invalid Lesson | Fast Learner",
      description:
        "The lesson URL is invalid. Please check the link and try again.",
    };
  }

  const [subjectSlug, topicSlug] = slug;
  const subject = formatSlug(subjectSlug);
  const topic = formatSlug(topicSlug);

  // URL guard: lock lessons until previous prerequisite lesson is completed
  let shouldRedirectLocked = false;
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(AUTH_TOKEN_COOKIE)?.value;
    const expiresStr = cookieStore.get(AUTH_EXPIRES_COOKIE)?.value;
    const expiresAt = expiresStr ? parseInt(expiresStr, 10) : 0;

    if (token && (!expiresAt || Date.now() < expiresAt)) {
      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const [profileRes, topicsRes] = await Promise.all([
        fetch(`${UPSTREAM_BASE}/profile`, { headers, cache: "no-store" }),
        fetch(`${UPSTREAM_BASE}/lessons/${subjectSlug}`, {
          headers,
          cache: "no-store",
        }),
      ]);

      const profileData = profileRes.ok ? await profileRes.json() : null;
      const isSuperAdmin = userHasRole(
        profileData?.content?.user,
        "superadmin",
      );

      if (!isSuperAdmin && topicsRes.ok) {
        const topicsData = await topicsRes.json();
        const context = findTopicTermContext(
          topicsData?.content?.topics,
          topicSlug,
        );

        if (context && context.topicIndex > 0) {
          const prevTopic = context.termTopics[context.topicIndex - 1];
          let checkRes = await fetch(
            `${UPSTREAM_BASE}/lessons/${prevTopic.id}/check`,
            { headers, cache: "no-store" },
          );

          if (checkRes.status === 404 || checkRes.status === 405) {
            checkRes = await fetch(
              `${UPSTREAM_BASE}/lessons/check/general-exercises/${prevTopic.id}`,
              { headers, cache: "no-store" },
            );
          }

          if (checkRes.ok) {
            const checkData = await checkRes.json();
            const isPrevCompleted = Boolean(
              checkData?.content?.check?.is_completed ??
                checkData?.content?.is_completed ??
                false,
            );
            if (!isPrevCompleted) {
              shouldRedirectLocked = true;
            }
          } else if (checkRes.status === 400) {
            shouldRedirectLocked = true;
          }
        }
      }
    }
  } catch {
    // Allow page to render if prerequisite verification encounters a transient network error
  }

  if (shouldRedirectLocked) {
    redirect(`/dashboard/lessons?subject=${encodeURIComponent(subjectSlug)}&locked=true`);
  }

  return {
    title: `${subject} - ${topic} | Lesson`,
    description: `Learn about ${topic} in ${subject}. Explore concepts, examples, and exercises to master the topic.`,
  };
}

export default async function LessonPage({
  params,
}: {
  params: { slug: string[] };
}) {
  const { slug } = params;

  if (!slug || slug.length !== 2) {
    return (
      <div className="mx-auto max-w-4xl py-6">
        <Card className="border-2 border-dashed">
          <CardHeader>
            <CardTitle>Invalid Lesson URL</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              The lesson URL is invalid. Please check the link and try again.
            </p>
            <Button variant="outline" asChild>
              <a href="/dashboard/lessons">Back to Lessons</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [subjectSlug, topicSlug] = slug;
  const subject = formatSlug(subjectSlug);
  const topic = formatSlug(topicSlug);

  // URL guard: lock lessons until previous prerequisite lesson is completed
  let shouldRedirectLocked = false;
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(AUTH_TOKEN_COOKIE)?.value;
    const expiresStr = cookieStore.get(AUTH_EXPIRES_COOKIE)?.value;
    const expiresAt = expiresStr ? parseInt(expiresStr, 10) : 0;

    if (token && (!expiresAt || Date.now() < expiresAt)) {
      const headers = {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      };

      const [profileRes, topicsRes] = await Promise.all([
        fetch(`${UPSTREAM_BASE}/profile`, { headers, cache: "no-store" }),
        fetch(`${UPSTREAM_BASE}/lessons/${subjectSlug}`, {
          headers,
          cache: "no-store",
        }),
      ]);

      const profileData = profileRes.ok ? await profileRes.json() : null;
      const isSuperAdmin = userHasRole(
        profileData?.content?.user,
        "superadmin",
      );

      if (!isSuperAdmin && topicsRes.ok) {
        const topicsData = await topicsRes.json();
        const context = findTopicTermContext(
          topicsData?.content?.topics,
          topicSlug,
        );

        if (context && context.topicIndex > 0) {
          const prevTopic = context.termTopics[context.topicIndex - 1];
          let checkRes = await fetch(
            `${UPSTREAM_BASE}/lessons/${prevTopic.id}/check`,
            { headers, cache: "no-store" },
          );

          if (checkRes.status === 404 || checkRes.status === 405) {
            checkRes = await fetch(
              `${UPSTREAM_BASE}/lessons/check/general-exercises/${prevTopic.id}`,
              { headers, cache: "no-store" },
            );
          }

          if (checkRes.ok) {
            const checkData = await checkRes.json();
            const isPrevCompleted = Boolean(
              checkData?.content?.check?.is_completed ??
                checkData?.content?.is_completed ??
                false,
            );
            if (!isPrevCompleted) {
              shouldRedirectLocked = true;
            }
          } else if (checkRes.status === 400) {
            shouldRedirectLocked = true;
          }
        }
      }
    }
  } catch {
    // Allow page to render if prerequisite verification encounters a transient network error
  }

  if (shouldRedirectLocked) {
    redirect(`/dashboard/lessons?subject=${encodeURIComponent(subjectSlug)}&locked=true`);
  }

  return (
    <div className="min-w-0 space-y-6 pb-20">
      {/* Breadcrumb Navigation */}
      <Breadcrumb className="max-w-full overflow-hidden">
        <BreadcrumbList className="flex-nowrap overflow-hidden whitespace-nowrap">
          <BreadcrumbItem className="hidden sm:inline-flex">
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden sm:inline-flex" />
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard/lessons">Lessons</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="hidden min-w-0 md:inline-flex">
            <BreadcrumbPage
              className="max-w-[160px] truncate lg:max-w-[220px]"
              title={subject}
            >
              {subject}
            </BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden md:inline-flex" />
          <BreadcrumbItem className="min-w-0 flex-1">
            <BreadcrumbPage
              className="max-w-[220px] truncate sm:max-w-[320px] lg:max-w-[420px]"
              title={topic}
            >
              {topic}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Back to Lessons Button */}
      <Button variant="outline" asChild className="w-fit">
        <a href="/dashboard/lessons">Back to Lessons</a>
      </Button>

      {/* LessonViewer */}
      <LessonViewer
        subjectSlug={subjectSlug}
        topicSlug={topicSlug}
        autoLoad={true}
      />
    </div>
  );
}
