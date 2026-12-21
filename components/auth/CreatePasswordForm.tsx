"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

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

export function CreatePasswordForm() {
  const router = useRouter();
  const { setUser } = useAuthStore();

  // Form state
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Loading and error states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Password validation
  const passwordRequirements = [
    { text: "At least 8 characters", met: password.length >= 8 },
    { text: "One uppercase letter", met: /[A-Z]/.test(password) },
    { text: "One lowercase letter", met: /[a-z]/.test(password) },
    { text: "One number", met: /\d/.test(password) },
    { text: "One special character", met: /[^A-Za-z0-9]/.test(password) },
  ];

  const isPasswordValid = passwordRequirements.every((req) => req.met);
  const doPasswordsMatch = password === confirmPassword && password.length > 0;
  const canSubmit = isPasswordValid && doPasswordsMatch && !isLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canSubmit) {
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const r = await fetch("/api/auth/create-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password,
          password_confirmation: confirmPassword,
        }),
      });
      const response = await r.json();

      if (r.ok && response?.success) {
        setSuccess(true);
        toast.success("Password created!", {
          description: "Continue by selecting your role",
        });

        setTimeout(() => {
          router.push("/auth/set-role");
        }, 200);
      } else {
        setError(
          response?.message || "Failed to create password. Please try again.",
        );
      }
    } catch (err: any) {
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualRedirect = () => {
    window.location.href = "/auth/set-role";
  };

  if (success) {
    return (
      <Card className="mx-auto w-full max-w-md shadow-sm">
        <CardHeader className="items-center space-y-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-green-100 dark:bg-green-950/50">
            <CheckCircle2 className="size-6 text-green-600 dark:text-green-400" />
          </div>
          <CardTitle className="text-xl font-semibold">
            Password created!
          </CardTitle>
          <CardDescription className="text-sm">
            Your account has been successfully set up.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex-col gap-3 border-t bg-muted/20 pt-5">
          <Button onClick={handleManualRedirect} className="w-full">
            Continue to Role Selection
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            You will be automatically redirected in a few seconds...
          </p>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-md shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-xl font-semibold">
          Create your password
        </CardTitle>
        <CardDescription className="text-sm">
          Choose a strong password to secure your account.
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit} className="flex flex-col">
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-component-sm sm:space-y-component-md">
        {/* Password Input */}
        <div className="space-y-component-sm">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              required
              autoComplete="new-password"
              data-lpignore="true"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full w-control-sm px-3 py-2 hover:bg-transparent sm:w-control-md"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Password Requirements */}
        {password && (
          <div className="space-y-component-xs text-xs sm:space-y-component-sm sm:text-sm">
            <p className="font-medium">Password requirements:</p>
            {passwordRequirements.map((req, index) => (
              <div key={index} className="flex items-center gap-2">
                <CheckCircle2
                  className={
                    req.met ? "size-4 text-green-500" : "size-4 text-gray-300"
                  }
                />
                <span
                  className={
                    req.met ? "text-green-700" : "text-muted-foreground"
                  }
                >
                  {req.text}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Confirm Password Input */}
        <div className="space-y-component-sm">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              required
              autoComplete="new-password"
              data-lpignore="true"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-0 top-0 h-full w-control-sm px-3 py-2 hover:bg-transparent sm:w-control-md"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </Button>
          </div>

          {confirmPassword && !doPasswordsMatch && (
            <p className="text-sm text-red-500">Passwords do not match</p>
          )}

          {confirmPassword && doPasswordsMatch && (
            <p className="text-sm text-green-600">Passwords match ✓</p>
          )}
        </div>

          </div>
        </CardContent>

        <CardFooter className="flex-col gap-3 border-t bg-muted/20 pt-5">
          <Button
            type="submit"
            disabled={!canSubmit}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Creating password...
              </>
            ) : (
              "Create password"
            )}
          </Button>

          <p className="text-center text-xs text-muted-foreground">
            By creating a password, you agree to our{" "}
            <Link
              href="/terms"
              className="underline underline-offset-4 transition-colors hover:text-primary"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline underline-offset-4 transition-colors hover:text-primary"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
