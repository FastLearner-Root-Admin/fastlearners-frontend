"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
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

const otpSchema = z.object({
  code: z
    .string()
    .min(6, "Please enter the 6-digit code")
    .max(6, "Code must be exactly 6 digits"),
});

type OtpFormData = z.infer<typeof otpSchema>;

interface VerifyOtpFormProps extends React.ComponentProps<"form"> {
  email?: string;
}

export function VerifyOtpForm({
  className,
  email,
  ...props
}: VerifyOtpFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);
  const { setUser } = useAuthStore();

  const {
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<OtpFormData>({
    resolver: zodResolver(otpSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const onSubmit = async (data: OtpFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await authApi.verifyEmail({
        email: email || "",
        code: data.code,
      });

      if (response.success && response.content) {
        toast.success("Email verified!", {
          description: "Your email has been successfully verified.",
        });

        const { user } = response.content;
        setUser(user);

        router.push("/auth/create-password");
      } else {
        setError(
          response.message || "Email verification failed. Please try again.",
        );
      }
    } catch (err: any) {
      let errorMessage = "Invalid verification code. Please try again.";

      if (err?.message) {
        errorMessage = err.message;
      } else if (err?.errors) {
        const validationErrors = Object.values(err.errors).flat();
        errorMessage = validationErrors.join(", ");
      } else if (typeof err === "string") {
        errorMessage = err;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email || countdown > 0) return;

    try {
      setIsResending(true);
      setError(null);

      const response = await authApi.resendVerificationCode(email);

      if (response.success) {
        toast.success("Code sent!", {
          description: "A new verification code has been sent to your email.",
        });

        setCountdown(60);
      } else {
        setError(
          response.message || "Failed to resend code. Please try again.",
        );
      }
    } catch (err: any) {
      const errorMessage =
        err?.message || "Failed to resend code. Please try again.";
      setError(errorMessage);
    } finally {
      setIsResending(false);
    }
  };

  const codeValue = watch("code") || "";

  return (
    <Card className="mx-auto w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl font-semibold">
          Verify your email
        </CardTitle>
        <CardDescription className="text-sm">
          Enter the verification code we sent to your email address:{" "}
          <span className="font-medium text-foreground">
            {email || "your email"}
          </span>
          .
        </CardDescription>
      </CardHeader>

      <form
        className={cn("flex flex-col", className)}
        {...props}
        onSubmit={handleSubmit(onSubmit)}
      >
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Field>
            <div className="flex items-center justify-between gap-2">
              <FieldLabel htmlFor="otp-verification">
                Verification code
              </FieldLabel>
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
              id="otp-verification"
              maxLength={6}
              pattern={REGEXP_ONLY_DIGITS}
              value={codeValue}
              onChange={(value) =>
                setValue("code", value, { shouldValidate: codeValue.length === 6 })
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
              <Link href="/auth/register">
                Use a different email address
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
                "Verify email"
              )}
            </Button>
            <div className="text-center text-sm text-muted-foreground">
              Already verified?{" "}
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
  );
}
