"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

import { AuthLayout } from "@/components/auth/AuthLayout";
import { VerifyResetCodeForm } from "@/components/auth/verify-reset-code-form";

function VerifyResetCodeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";

  return (
    <AuthLayout>
      <VerifyResetCodeForm email={email} />
    </AuthLayout>
  );
}

export default function VerifyResetCodePage() {
  return (
    <Suspense
      fallback={
        <AuthLayout>
          <div className="flex items-center justify-center p-6">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        </AuthLayout>
      }
    >
      <VerifyResetCodeContent />
    </Suspense>
  );
}
