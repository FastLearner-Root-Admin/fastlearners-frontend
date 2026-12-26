"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { motion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Copy,
  HelpCircle,
  Link2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Settings,
  Share2,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { getAgentDashboard } from "@/lib/api/agent";
import { getMotd, isMotdForRole } from "@/lib/api/motd";
import { AgentDashboardContent } from "@/lib/types/agent";
import type { Motd } from "@/lib/types/motd";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassGreetingCard } from "@/components/dashboard/glass-greeting-card";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 16, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring" as const,
      stiffness: 110,
    },
  },
};

function formatCurrency(amount: number | string | null | undefined) {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return "₦0";
  return `₦${num.toLocaleString("en-NG")}`;
}

export function AgentDashboard() {
  const { user } = useAuthStore();
  const [data, setData] = useState<AgentDashboardContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [motd, setMotd] = useState<Motd | null>(null);
  const [motdDismissed, setMotdDismissed] = useState(true);

  useEffect(() => {
    if (!user) return;
    const dismissedKey = `motd_dismissed_${user.id}`;
    const isDismissed = sessionStorage.getItem(dismissedKey) === "true";
    setMotdDismissed(isDismissed);

    if (isDismissed) return;
    const fetchMotd = async () => {
      try {
        const res = await getMotd();
        if (
          res.success &&
          res.content?.motd &&
          isMotdForRole(res.content.motd, "agent")
        ) {
          setMotd(res.content.motd);
        } else {
          setMotd(null);
        }
      } catch {
        // Ignore MOTD errors on agent dashboard
      }
    };
    fetchMotd();
  }, [user]);

  const handleDismissMotd = () => {
    if (!user) return;
    sessionStorage.setItem(`motd_dismissed_${user.id}`, "true");
    setMotdDismissed(true);
  };

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const res = await getAgentDashboard();
    if (res.success && res.content) {
      setData(res.content);
    } else {
      setError(
        res.message || "An error occurred while retrieving agent information!",
      );
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const agent = data?.agent_details;
  const referrals = data?.referral_details;
  const displayName =
    agent?.name || user?.name || user?.username || user?.email || "Agent";

  const handleCopyCode = async () => {
    if (!agent?.referral_code) return;
    try {
      await navigator.clipboard.writeText(agent.referral_code);
      setCopiedCode(true);
      toast.success("Referral code copied to clipboard!");
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      toast.error("Failed to copy referral code.");
    }
  };

  const handleCopyLink = async () => {
    if (!agent?.referral_code || typeof window === "undefined") return;
    const referralUrl = `${window.location.origin}/auth/register?referral_code=${encodeURIComponent(agent.referral_code)}`;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedLink(true);
      toast.success("Referral signup link copied to clipboard!");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Failed to copy referral link.");
    }
  };

  if (isLoading) {
    return (
      <div className="dashboard-spacing space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !agent) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader className="items-center space-y-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertCircle className="size-6 text-destructive" />
          </div>
          <CardTitle>Unable to Load Agent Dashboard</CardTitle>
          <CardDescription>
            {error || "An error occurred while retrieving agent information."}
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button onClick={loadDashboard} variant="outline">
            <RefreshCw className="mr-2 size-4" />
            Try Again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="dashboard-spacing space-y-6"
    >
      {/* MOTD Banner */}
      {motd && !motdDismissed && (
        <motion.div variants={itemVariants}>
          <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-900/20">
            <CardContent className="flex items-start justify-between p-4">
              <div className="flex gap-3">
                <div className="mt-1 rounded-full bg-amber-100 p-2 dark:bg-amber-900/50">
                  <Bell className="size-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-900 dark:text-amber-100">
                    {motd.title}
                  </h4>
                  <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                    {motd.message}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleDismissMotd}
                className="text-amber-700 hover:bg-amber-200/50 hover:text-amber-900 dark:text-amber-300 dark:hover:bg-amber-800/50 dark:hover:text-amber-100"
              >
                <X className="size-4" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Greeting Banner */}
      <motion.div variants={itemVariants}>
        <GlassGreetingCard
          userName={displayName}
          role="Agent"
          level={1}
          showStats={false}
        />
      </motion.div>

      {/* Referral Code Share Banner */}
      <motion.div variants={itemVariants}>
        <Card className="border-primary/25 bg-gradient-to-r from-primary/5 via-background to-cyan-500/5">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                <Share2 className="size-5 text-primary" />
                Your Agent Referral Code
              </CardTitle>
              <CardDescription>
                Share your referral code or registration link with new students
                and guardians to earn commissions.
              </CardDescription>
            </div>
            <Badge
              className={
                agent.status
                  ? "w-fit border-emerald-200 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "w-fit border-amber-200 bg-amber-100 text-amber-800 hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-300"
              }
            >
              {agent.status ? "Active Agent" : "Inactive"}
            </Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center justify-between rounded-lg border bg-background px-4 py-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Referral Code
                </p>
                <p className="font-mono text-2xl font-bold tracking-widest text-foreground">
                  {agent.referral_code}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCode}
              >
                {copiedCode ? (
                  <>
                    <Check className="mr-1.5 size-4 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 size-4" />
                    Copy Code
                  </>
                )}
              </Button>
            </div>

            <Button
              type="button"
              onClick={handleCopyLink}
              className="h-auto py-3.5 sm:px-5"
            >
              {copiedLink ? (
                <>
                  <Check className="mr-2 size-4" />
                  Link Copied
                </>
              ) : (
                <>
                  <Link2 className="mr-2 size-4" />
                  Copy Signup Link
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* KPI Stats Grid */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Total Referrals
              </p>
              <p className="text-2xl font-bold">
                {referrals?.no_of_referrals ?? 0}
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Users className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Referral Commission
              </p>
              <p className="text-2xl font-bold">
                {formatCurrency(referrals?.referral_commission)}
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Wallet className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Referral Code
              </p>
              <p className="font-mono text-xl font-bold tracking-wider">
                {agent.referral_code}
              </p>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <BadgeCheck className="size-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div className="space-y-1">
              <p className="text-sm font-medium text-muted-foreground">
                Account Status
              </p>
              <div className="pt-0.5">
                <Badge
                  className={
                    agent.status
                      ? "border-emerald-200 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-red-200 bg-red-100 text-red-800 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300"
                  }
                >
                  {agent.status ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Briefcase className="size-5" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Agent & Business Details */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        {/* Business Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="size-5 text-primary" />
              Business Details
            </CardTitle>
            <CardDescription>
              Registered organization and location information.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Business Name
                </p>
                <p className="text-sm font-semibold">{agent.business_name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Nature of Business
                </p>
                <p className="text-sm font-semibold">
                  {agent.nature_of_business}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <MapPin className="size-3.5" />
                Business Address
              </p>
              <p className="text-sm">{agent.business_address}</p>
            </div>

            <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  State
                </p>
                <p className="text-sm font-medium">{agent.state}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">LGA</p>
                <p className="text-sm font-medium">{agent.lga}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Agent Profile Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="size-5 text-primary" />
              Agent Information
            </CardTitle>
            <CardDescription>
              Your verified agent account and contact details.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Full Name
                </p>
                <p className="text-sm font-semibold">{agent.name}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Username
                </p>
                <p className="font-mono text-sm font-medium">
                  @{agent.username}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Mail className="size-3.5" />
                  Email Address
                </p>
                <p className="truncate text-sm">{agent.email}</p>
              </div>
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Phone className="size-3.5" />
                  Phone Number
                </p>
                <p className="text-sm">{agent.phone}</p>
              </div>
            </div>

            <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Calendar className="size-3.5" />
                  Date of Birth
                </p>
                <p className="text-sm">{agent.date_of_birth}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Account Role
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(agent.role || ["agent"]).map((r) => (
                    <Badge key={r} variant="secondary" className="capitalize">
                      {r}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap gap-2 border-t bg-muted/20 pt-4">
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/tickets">
                <HelpCircle className="mr-1.5 size-4" />
                Support Tickets
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/settings">
                <Settings className="mr-1.5 size-4" />
                Account Settings
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </motion.div>
  );
}
