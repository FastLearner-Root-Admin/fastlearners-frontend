"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { ArrowLeft, Briefcase, LogOut, ShieldAlert } from "lucide-react";

import { getPrimaryRole } from "@/lib/utils/roles";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AgentRegistrationForm } from "@/components/agent/AgentRegistrationForm";

export default function AgentRegisterPage() {
  const router = useRouter();
  const { user, isHydrated, hydrate, logout } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) {
      hydrate();
    }
  }, [isHydrated, hydrate]);

  const primaryRole = getPrimaryRole(user);

  useEffect(() => {
    if (!isHydrated) return;

    if (!user) {
      router.replace("/auth/login?callbackUrl=/dashboard/agent/register");
      return;
    }

    if (primaryRole === "agent") {
      router.replace("/dashboard/agent");
    }
  }, [isHydrated, primaryRole, router, user]);

  if (!isHydrated || !user || primaryRole === "agent") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (primaryRole !== "guest") {
    const handleSwitchToGuest = async () => {
      await logout();
      router.push("/auth/login?callbackUrl=/dashboard/agent/register");
    };

    return (
      <div className="mx-auto max-w-lg py-10">
        <Card>
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-950/40">
              <ShieldAlert className="size-6 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle>Guest Account Required</CardTitle>
            <CardDescription>
              You are currently signed in as{" "}
              <span className="font-medium capitalize text-foreground">
                {primaryRole}
              </span>
              . Only signed-in Guest accounts can register as a FastLearners
              Agent.
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-wrap justify-center gap-3">
            <Button asChild variant="outline">
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 size-4" />
                Back to Dashboard
              </Link>
            </Button>
            <Button onClick={handleSwitchToGuest}>
              <LogOut className="mr-2 size-4" />
              Sign Out &amp; Use Guest Account
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl space-y-6 py-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm text-primary">
          <Briefcase className="size-4" />
          <span className="font-medium">FastLearners Partner Program</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Agent Registration
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Complete your personal and business profile below to activate your
          Agent account and receive your referral code.
        </p>
      </div>

      <AgentRegistrationForm />
    </div>
  );
}
