"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { AlertCircle, Loader2, RefreshCwIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { authApi } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const resetCodeSchema = z.object({
  code: z
    .string()
    .min(6, "Please enter the 6-digit code")
    .max(6, "Code must be exactly 6 digits"),
});

type ResetCodeFormData = z.infer<typeof resetCodeSchema>;

interface VerifyResetCodeFormProps extends React.ComponentProps<"div"> {
  email?: string;
}

export function VerifyResetCodeForm({
  className,
  email,
  ...props
}: VerifyResetCodeFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const {
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<ResetCodeFormData>({
    resolver: zodResolver(resetCodeSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const onSubmit = async (data: ResetCodeFormData) => {
    if (!email) {
      setError("Email is required. Please go back and try again.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await authApi.verifyResetCode({
        email: email,
        code: data.code,
      });

      if (response.success) {
        toast.success("Code verified!", {
          description: "You can now set a new password.",
        });

        if (typeof window !== "undefined") {
          sessionStorage.setItem("reset_token", data.code);
          sessionStorage.setItem("reset_email", email);
        }

        router.push(
          `/auth/reset-password?email=${encodeURIComponent(email)}&token=${data.code}`,
        );
      } else {
        throw new Error(response.message || "Invalid verification code.");
      }
    } catch (err: any) {
      const errorMessage =
        err?.message || "Invalid verification code. Please try again.";
      setError(errorMessage);
      if (
        !errorMessage.includes("Network error") &&
        !errorMessage.includes("Backend API")
      ) {
        toast.error(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email || countdown > 0) return;

    try {
      setIsResending(true);
      setError(null);

      const response = await authApi.resendResetCode(email);

      if (response.success) {
        toast.success("Code sent!", {
          description: "A new reset code has been sent to your email.",
        });

        setCountdown(60);
      } else {
        throw new Error(response.message || "Failed to resend code.");
      }
    } catch (err: any) {
      const errorMessage =
        err?.message || "Failed to resend code. Please try again.";
      setError(errorMessage);
      if (
        !errorMessage.includes("Network error") &&
        !errorMessage.includes("Backend API")
      ) {
        toast.error(errorMessage);
      }
    } finally {
      setIsResending(false);
    }
  };

  const codeValue = watch("code") || "";

  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <Card className="mx-auto w-full max-w-md shadow-sm">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-xl font-semibold">
            Enter reset code
          </CardTitle>
          <CardDescription className="text-sm">
            Enter the 6-digit code we sent to your email address:{" "}
            <span className="font-medium text-foreground">
              {email || "your email"}
            </span>
            .
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="otp-reset-code">Reset code</FieldLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleResendCode}
                  disabled={isResending || !email || countdown > 0}
                >
                  <RefreshCwIcon
                    className={cn("size-3.5", isResending && "animate-spin")}
                  />
                  {countdown > 0
                    ? `Resend in ${countdown}s`
                    : isResending
                      ? "Sending..."
                      : "Resend Code"}
                </Button>
              </div>

              <InputOTP
                id="otp-reset-code"
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                value={codeValue}
                onChange={(value) =>
                  setValue("code", value, {
                    shouldValidate: codeValue.length === 6,
                  })
                }
                disabled={isLoading}
                containerClassName="justify-between pt-1"
                required
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>

              {errors.code && <FieldError>{errors.code.message}</FieldError>}

              <FieldDescription>
                <Link href="/auth/forgot-password">
                  Try a different email address
                </Link>
              </FieldDescription>
            </Field>
          </CardContent>

          <CardFooter className="border-t bg-muted/20 pt-5">
            <Field className="gap-3">
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || isSubmitting || codeValue.length !== 6}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify code"
                )}
              </Button>
              <div className="text-center text-sm text-muted-foreground">
                Remember your password?{" "}
                <Link
                  href="/auth/login"
                  className="underline underline-offset-4 transition-colors hover:text-primary"
                >
                  Back to login
                </Link>
              </div>
            </Field>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
