"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

import { getPrimaryRole } from "@/lib/utils/roles";
import { AgentDashboard } from "@/components/dashboard/role-dashboards/AgentDashboard";

export default function AgentDashboardPage() {
  const router = useRouter();
  const { user, isHydrated, hydrate } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) {
      hydrate();
    }
  }, [isHydrated, hydrate]);

  const primaryRole = getPrimaryRole(user);

  useEffect(() => {
    if (!isHydrated) return;

    if (!user) {
      router.replace("/auth/login?callbackUrl=/dashboard/agent");
      return;
    }

    if (primaryRole === "guest") {
      router.replace("/dashboard/agent/register");
      return;
    }

    if (primaryRole !== "agent" && primaryRole !== "superadmin") {
      router.replace("/dashboard");
    }
  }, [isHydrated, primaryRole, router, user]);

  if (
    !isHydrated ||
    !user ||
    (primaryRole !== "agent" && primaryRole !== "superadmin")
  ) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 sm:px-6">
      <AgentDashboard />
    </div>
  );
}
