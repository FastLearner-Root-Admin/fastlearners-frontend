"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  CreditCard,
  GraduationCap,
  HelpCircle,
  Info,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import { getMotd, isMotdForRole } from "@/lib/api/motd";
import { Motd } from "@/lib/types/motd";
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
import { DismissibleCard } from "@/components/ui/dismissible-card";
import { GlassGreetingCard } from "@/components/dashboard/glass-greeting-card";
import { OverviewGrid } from "@/components/dashboard/OverviewGrid";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring" as const,
      stiffness: 100,
    },
  },
};

function formatDisplayName(user?: {
  name?: string | null;
  username?: string | null;
  email?: string | null;
}) {
  if (!user) return "Guest";
  const candidates = [user.name, user.username, user.email].filter(
    (v): v is string => typeof v === "string" && v.trim().length > 0,
  );
  const first = candidates[0];
  if (!first) return "Guest";
  const base = first.includes("@") ? first.split("@")[0] : first;
  return base.split(" ")[0].replace(/\./g, " ");
}

const FEATURED_SUBJECTS = [
  {
    name: "Information & Comm. Tech (ICT)",
    tag: "Python & Coding",
    description: "Interactive coding notes, syntax examples, and exercises.",
  },
  {
    name: "General Mathematics",
    tag: "JSS & SSS",
    description: "Step-by-step worked examples with visual diagrams.",
  },
  {
    name: "English Language",
    tag: "Comprehension",
    description: "Guided reading passages, grammar rules, and practice sets.",
  },
];

const PLATFORM_HIGHLIGHTS = [
  {
    title: "Curriculum Lessons",
    description: "Structured term-by-term lessons across JSS1–3 & SSS1–3.",
    icon: BookOpen,
    colorClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    title: "Interactive Exercises",
    description: "Instant answer feedback, hints, and concept scores.",
    icon: Sparkles,
    colorClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Quiz Competitions",
    description: "Test readiness and track performance reports over time.",
    icon: Award,
    colorClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
];

export function GuestDashboard() {
  const { user } = useAuthStore();
  const displayName = formatDisplayName(user as any);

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
          isMotdForRole(res.content.motd, "guest")
        ) {
          setMotd(res.content.motd);
        } else {
          setMotd(null);
        }
      } catch {
        // Ignore MOTD errors on guest dashboard
      }
    };
    fetchMotd();
  }, [user]);

  const handleDismissMotd = () => {
    if (!user) return;
    sessionStorage.setItem(`motd_dismissed_${user.id}`, "true");
    setMotdDismissed(true);
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="dashboard-spacing"
    >
      {/* MOTD + Welcome Tips */}
      <motion.div variants={itemVariants}>
        {motd && !motdDismissed && (
          <Card className="mb-6 border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-900/20">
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
        )}

        <DismissibleCard
          id="guest_dashboard_intro"
          title="Welcome to FastLearners!"
          icon={<Info className="size-5 text-blue-500" />}
          content={
            <div className="space-y-2">
              <p>Here are a few quick tips to explore your workspace:</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <strong>Curriculum Preview:</strong> Browse the subjects and
                  features available across JSS and SSS levels below.
                </li>
                <li>
                  <strong>Pricing &amp; Plans:</strong> Review Phase 2
                  subscription details anytime from the quick links.
                </li>
                <li>
                  <strong>Settings:</strong> Manage your security and display
                  preferences from the sidebar or top-right menu.
                </li>
              </ul>
            </div>
          }
          className="mb-6 border-blue-200 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-900/20"
        />
      </motion.div>

      {/* Glassmorphism Greeting Card (matching StudentDashboard) */}
      <motion.div variants={itemVariants}>
        <GlassGreetingCard
          userName={displayName}
          role="GUEST"
          level={1}
          showStats={false}
        />
      </motion.div>

      {/* Agent Partner Registration CTA */}
      <motion.div variants={itemVariants}>
        <Card className="border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-background to-cyan-50/60 dark:border-emerald-900/40 dark:from-emerald-950/25 dark:via-background dark:to-cyan-950/20">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Briefcase className="size-5" />
              </div>
              <div className="space-y-1">
                <CardTitle className="text-lg">
                  Become a FastLearners Agent
                </CardTitle>
                <CardDescription>
                  Partner with FastLearners as a registered agent, get your
                  unique referral code, and earn commission on referrals.
                </CardDescription>
              </div>
            </div>
            <Button asChild className="shrink-0">
              <Link href="/dashboard/agent/register">
                Register as Agent
                <ArrowRight className="ml-1.5 size-4" />
              </Link>
            </Button>
          </CardHeader>
        </Card>
      </motion.div>

      {/* Top 4 Stats Grid */}
      <motion.div
        variants={itemVariants}
        className="responsive-gap grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
      >
        <motion.div
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Card className="relative overflow-hidden border-gray-200/50 bg-gradient-to-br from-white to-gray-50/50 dark:border-gray-700/50 dark:from-gray-900 dark:to-gray-800/50">
            <CardContent className="responsive-padding">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Account Type
                </p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs font-semibold">
                    Guest Access
                  </Badge>
                </div>
              </div>
              <div className="absolute right-0 top-0 flex size-8 items-center justify-center rounded-bl-xl bg-primary/10">
                <div className="size-2 rounded-full bg-primary/40" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Card className="relative overflow-hidden border-gray-200/50 bg-gradient-to-br from-white to-gray-50/50 dark:border-gray-700/50 dark:from-gray-900 dark:to-gray-800/50">
            <CardContent className="responsive-padding">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Curriculum Levels
                </p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-xl font-bold sm:text-2xl">6</h3>
                  <span className="text-xs text-muted-foreground">
                    JSS1 – SSS3
                  </span>
                </div>
              </div>
              <div className="absolute right-0 top-0 flex size-8 items-center justify-center rounded-bl-xl bg-primary/10">
                <div className="size-2 rounded-full bg-primary/40" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Card className="relative overflow-hidden border-gray-200/50 bg-gradient-to-br from-white to-gray-50/50 dark:border-gray-700/50 dark:from-gray-900 dark:to-gray-800/50">
            <CardContent className="responsive-padding">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Available Subjects
                </p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-xl font-bold sm:text-2xl">12+</h3>
                  <span className="text-xs text-muted-foreground">
                    Core &amp; Electives
                  </span>
                </div>
              </div>
              <div className="absolute right-0 top-0 flex size-8 items-center justify-center rounded-bl-xl bg-primary/10">
                <div className="size-2 rounded-full bg-primary/40" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02, y: -2 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <Card className="relative overflow-hidden border-gray-200/50 bg-gradient-to-br from-white to-gray-50/50 dark:border-gray-700/50 dark:from-gray-900 dark:to-gray-800/50">
            <CardContent className="responsive-padding">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Account Status
                </p>
                <div className="flex items-center gap-2">
                  <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                    Active
                  </Badge>
                </div>
              </div>
              <div className="absolute right-0 top-0 flex size-8 items-center justify-center rounded-bl-xl bg-primary/10">
                <div className="size-2 rounded-full bg-primary/40" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Account Overview + Experience Snapshot */}
      <motion.div
        variants={itemVariants}
        className="responsive-gap grid grid-cols-1 lg:grid-cols-3"
      >
        <OverviewGrid
          title="Guest Snapshot"
          description="Your current account status"
          stats={[
            {
              label: "Access Level",
              value: "Guest Preview",
              icon: <Compass className="size-4 text-primary" />,
            },
            {
              label: "Platform Phase",
              value: "Phase 2",
              icon: <GraduationCap className="size-4 text-blue-500" />,
            },
            {
              label: "Email Verification",
              value: (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-4" />
                  Verified
                </span>
              ),
              icon: <ShieldCheck className="size-4 text-emerald-500" />,
            },
            {
              label: "Account Status",
              value: (
                <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
                  Active
                </Badge>
              ),
              icon: <Sparkles className="size-4 text-amber-500" />,
            },
          ]}
        />

        {/* What FastLearners Offers (2 columns) */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-amber-500" />
              Explore FastLearners
            </CardTitle>
            <CardDescription>
              Discover how FastLearners supports secondary school mastery
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {PLATFORM_HIGHLIGHTS.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="flex flex-col justify-between rounded-xl border bg-muted/25 p-4 transition-colors hover:bg-muted/45"
                >
                  <div className="space-y-2.5">
                    <div className={`w-fit rounded-lg p-2 ${feature.colorClass}`}>
                      <Icon className="size-5" />
                    </div>
                    <h4 className="font-semibold">{feature.title}</h4>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
          <CardFooter className="flex flex-wrap gap-3 border-t pt-4">
            <Button asChild size="sm">
              <Link href="/features">
                Explore All Features
                <ArrowRight className="ml-1.5 size-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/pricing-refund-policy">View Pricing &amp; Phases</Link>
            </Button>
          </CardFooter>
        </Card>
      </motion.div>

      {/* Curriculum Highlights */}
      <motion.div variants={itemVariants}>
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-blue-50/50 dark:to-blue-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="size-5 text-primary" />
              Curriculum Highlights
            </CardTitle>
            <CardDescription>
              Featured subjects included in Phase 2 across JSS and SSS
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {FEATURED_SUBJECTS.map((subject) => (
              <div
                key={subject.name}
                className="flex flex-col justify-between rounded-xl border bg-background/80 p-4 shadow-sm"
              >
                <div className="space-y-2">
                  <Badge variant="secondary" className="text-[11px]">
                    {subject.tag}
                  </Badge>
                  <h4 className="font-semibold leading-snug">{subject.name}</h4>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {subject.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Links */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="size-4 text-primary" />
              Subscription Plans
            </CardTitle>
            <CardDescription>
              See Phase 2 subjects and billing details
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/pricing-refund-policy">View Pricing Policy</Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Settings className="size-4 text-primary" />
              Account Settings
            </CardTitle>
            <CardDescription>
              Manage your password and account preferences
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-2">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/dashboard/settings">Open Settings</Link>
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <HelpCircle className="size-4 text-primary" />
              Platform Guide
            </CardTitle>
            <CardDescription>
              Learn more about FastLearners tools and subjects
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-2">
            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href="/features">Explore Features</Link>
            </Button>
          </CardFooter>
        </Card>
      </motion.div>
    </motion.div>
  );
}
