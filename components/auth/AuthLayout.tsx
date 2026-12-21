"use client";

import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface AuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  showLogo?: boolean;
  maxWidthClassName?: string;
}

export function AuthLayout({
  children,
  title = "Fast Learners",
  showLogo = true,
  maxWidthClassName = "max-w-md",
}: AuthLayoutProps) {
  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background p-4 text-foreground sm:p-6 md:p-10">
      <div className={cn("flex w-full flex-col gap-6", maxWidthClassName)}>
        {showLogo && (
          <Link
            href="/"
            aria-label={title}
            className="flex items-center justify-center self-center"
          >
            <Image
              src="/fastlearners-logo.svg"
              alt={title}
              width={180}
              height={48}
              className="h-9 w-auto object-contain sm:h-10"
              priority
            />
          </Link>
        )}
        {children}
      </div>
    </div>
  );
}
