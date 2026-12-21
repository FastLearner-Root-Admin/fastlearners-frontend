"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, Loader2, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { authApi } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import { forgotPasswordSchema } from "@/lib/validations/auth";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const email = watch("email");

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await authApi.forgotPassword({ email: data.email });

      if (!response.success) {
        throw new Error(response.message || "Failed to send reset code.");
      }

      setSuccess(true);
      toast.success("Reset code sent!", {
        description: "Please check your email for the password reset code.",
      });

      // Redirect to reset code verification page after a brief delay
      setTimeout(() => {
        router.push(
          `/auth/verify-reset-code?email=${encodeURIComponent(data.email)}`,
        );
      }, 2000);
    } catch (err: any) {
      let errorMessage = "Failed to send reset code. Please try again.";

      if (err && typeof err === "object") {
        if (err.message) {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
      // Don't show toast for network errors as they're already shown in the form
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

  if (success) {
    return (
      <div className={cn("flex flex-col", className)} {...props}>
        <Card className="mx-auto w-full max-w-md shadow-sm">
          <CardHeader className="items-center space-y-2 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-950/50">
              <Mail className="size-6 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-xl font-semibold">
              Check your email
            </CardTitle>
            <CardDescription className="text-sm">
              We sent a password reset code to{" "}
              <span className="font-medium text-foreground">{email}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            <p>Didn&apos;t receive the code?</p>
            <Button
              variant="link"
              onClick={() => {
                setSuccess(false);
                setError(null);
              }}
              className="mt-1 h-auto p-0 font-normal"
            >
              Try a different email address
            </Button>
          </CardContent>
          <CardFooter className="justify-center border-t bg-muted/20 pt-5">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              <span>Back to login</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col", className)} {...props}>
      <Card className="mx-auto w-full max-w-md shadow-sm">
        <CardHeader className="space-y-1.5">
          <CardTitle className="text-xl font-semibold">
            Reset your password
          </CardTitle>
          <CardDescription className="text-sm">
            Enter your email address and we&apos;ll send you a code to reset
            your password.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                {...register("email")}
                className={errors.email ? "border-destructive" : ""}
                disabled={isLoading}
                required
                autoComplete="off"
                data-lpignore="true"
              />
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex-col gap-3 border-t bg-muted/20 pt-5">
            <Button
              type="submit"
              className="w-full"
              disabled={isLoading || isSubmitting}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Sending code...
                </>
              ) : (
                "Send reset code"
              )}
            </Button>

            <div className="text-center text-sm text-muted-foreground">
              Remember your password?{" "}
              <Link
                href="/auth/login"
                className="font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
              >
                Sign in
              </Link>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
