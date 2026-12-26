"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Loader2,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { registerAgent } from "@/lib/api/agent";
import { getLgas, getStates } from "@/lib/api/quiz-competition";
import { QuizLga, QuizState } from "@/lib/types/quiz-competition";
import { showApiToast } from "@/lib/utils/api-toast";
import { isValidDate, parseProfileDate } from "@/lib/utils/dates";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/date-picker";

const agentRegistrationSchema = z.object({
  name: z.string().trim().min(1, "Full name is required"),
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters"),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number"),
  gender: z.enum(["male", "female"], {
    required_error: "Please select your gender",
  }),
  date_of_birth: z.preprocess(
    (value) => (isValidDate(value) ? value : undefined),
    z.date({ required_error: "Date of birth is required" }),
  ),
  business_name: z.string().trim().min(1, "Business name is required"),
  nature_of_business: z
    .string()
    .trim()
    .min(1, "Nature of business is required"),
  business_address: z.string().trim().min(1, "Business address is required"),
  state_id: z.string().min(1, "Please select a state"),
  lga_id: z.string().min(1, "Please select an LGA"),
});

type AgentRegistrationFormValues = z.infer<typeof agentRegistrationSchema>;

export function AgentRegistrationForm() {
  const router = useRouter();
  const { user, setUser, updateUserProfile } = useAuthStore();

  const [states, setStates] = useState<QuizState[]>([]);
  const [lgas, setLgas] = useState<QuizLga[]>([]);
  const [isLoadingStates, setIsLoadingStates] = useState(true);
  const [isLoadingLgas, setIsLoadingLgas] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<AgentRegistrationFormValues>({
    resolver: zodResolver(agentRegistrationSchema),
    defaultValues: {
      name: user?.name || "",
      username: user?.username || "",
      phone: user?.phone || "",
      gender:
        user?.gender === "male" || user?.gender === "female"
          ? user.gender
          : undefined,
      date_of_birth: parseProfileDate(user?.date_of_birth),
      business_name: "",
      nature_of_business: "",
      business_address: "",
      state_id: "",
      lga_id: "",
    },
  });

  const selectedStateId = watch("state_id");
  const selectedGender = watch("gender");
  const selectedDob = watch("date_of_birth");

  useEffect(() => {
    let active = true;
    async function loadStates() {
      setIsLoadingStates(true);
      const res = await getStates();
      if (!active) return;
      if (res.success && res.content?.states) {
        setStates(res.content.states);
      } else {
        showApiToast("error", res.message || "Failed to load states.");
      }
      setIsLoadingStates(false);
    }
    loadStates();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedStateId) {
      setLgas([]);
      return;
    }

    let active = true;
    async function loadLgas() {
      setIsLoadingLgas(true);
      setValue("lga_id", "");
      const res = await getLgas(Number(selectedStateId));
      if (!active) return;
      if (res.success && res.content?.lgas) {
        setLgas(res.content.lgas);
      } else {
        setLgas([]);
        showApiToast("error", res.message || "Failed to load LGAs.");
      }
      setIsLoadingLgas(false);
    }
    loadLgas();
    return () => {
      active = false;
    };
  }, [selectedStateId, setValue]);

  const onSubmit = async (data: AgentRegistrationFormValues) => {
    setIsSubmitting(true);
    setServerError(null);

    const payload = {
      name: data.name.trim(),
      username: data.username.trim(),
      phone: data.phone.trim(),
      gender: data.gender,
      date_of_birth: format(data.date_of_birth, "dd/MM/yyyy"),
      business_name: data.business_name.trim(),
      nature_of_business: data.nature_of_business.trim(),
      business_address: data.business_address.trim(),
      state_id: data.state_id,
      lga_id: data.lga_id,
    };

    const res = await registerAgent(payload);

    if (res.success) {
      showApiToast(
        res.type ?? "success",
        res.message || "Your agent account has been created successfully!",
      );

      // Refresh session so the user's updated ["agent"] role is reflected everywhere
      try {
        const sessionRes = await fetch("/api/auth/session", {
          cache: "no-store",
        });
        if (sessionRes.ok) {
          const sessionData = await sessionRes.json();
          if (sessionData?.user) {
            setUser(sessionData.user);
          } else {
            updateUserProfile({
              role: ["agent"],
              name: payload.name,
              username: payload.username,
              phone: payload.phone,
            });
          }
        } else {
          updateUserProfile({
            role: ["agent"],
            name: payload.name,
            username: payload.username,
            phone: payload.phone,
          });
        }
      } catch {
        updateUserProfile({
          role: ["agent"],
          name: payload.name,
          username: payload.username,
          phone: payload.phone,
        });
      }

      router.replace("/dashboard/agent");
      return;
    }

    if (res.code === 401) {
      showApiToast("error", res.message || "Please log in to continue.");
      router.push("/auth/login?callbackUrl=/dashboard/agent/register");
      setIsSubmitting(false);
      return;
    }

    let detailMessage: string | null = null;
    if (typeof (res as any).errors === "string" && (res as any).errors.trim()) {
      detailMessage = (res as any).errors.trim();
    } else if (res.errors && typeof res.errors === "object") {
      const validFields = new Set<keyof AgentRegistrationFormValues>([
        "name",
        "username",
        "phone",
        "gender",
        "date_of_birth",
        "business_name",
        "nature_of_business",
        "business_address",
        "state_id",
        "lga_id",
      ]);

      Object.entries(res.errors).forEach(([field, messages]) => {
        const firstMsg = Array.isArray(messages)
          ? messages[0]
          : typeof messages === "string"
            ? messages
            : null;
        if (validFields.has(field as keyof AgentRegistrationFormValues) && firstMsg) {
          setError(field as keyof AgentRegistrationFormValues, {
            type: "server",
            message: firstMsg,
          });
        } else if (firstMsg && !detailMessage) {
          detailMessage = firstMsg;
        }
      });
    }

    const baseMessage =
      res.message || "Failed to create agent account. Please try again.";
    const message =
      detailMessage && detailMessage !== baseMessage
        ? `${baseMessage} (${detailMessage})`
        : baseMessage;
    setServerError(message);
    showApiToast(res.type ?? "error", message);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {serverError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="size-5 text-primary" />
              Personal Information
            </CardTitle>
            <CardDescription>
              Your personal and contact details for your agent profile.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Full Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                placeholder="Enter your full name"
                {...register("name")}
                disabled={isSubmitting}
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">
                Username <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 font-mono text-sm text-muted-foreground">
                  @
                </span>
                <Input
                  id="username"
                  placeholder="Choose a unique username"
                  {...register("username")}
                  disabled={isSubmitting}
                  className={
                    errors.username ? "border-destructive pl-8" : "pl-8"
                  }
                />
              </div>
              {errors.username && (
                <p className="text-xs text-destructive">
                  {errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="phone"
                  type="tel"
                  placeholder="08012345678"
                  {...register("phone")}
                  disabled={isSubmitting}
                  className={errors.phone ? "border-destructive pl-9" : "pl-9"}
                />
              </div>
              {errors.phone && (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="gender">
                Gender <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedGender || ""}
                onValueChange={(value) =>
                  setValue("gender", value as "male" | "female", {
                    shouldValidate: true,
                  })
                }
                disabled={isSubmitting}
              >
                <SelectTrigger
                  id="gender"
                  className={errors.gender ? "border-destructive" : ""}
                >
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
              {errors.gender && (
                <p className="text-xs text-destructive">
                  {errors.gender.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5">
                <Calendar className="size-3.5 text-muted-foreground" />
                Date of Birth <span className="text-destructive">*</span>
              </Label>
              <DatePicker
                selected={selectedDob}
                onSelect={(date) =>
                  setValue("date_of_birth", date as Date, {
                    shouldValidate: true,
                  })
                }
                disabled={isSubmitting}
              />
              {errors.date_of_birth && (
                <p className="text-xs text-destructive">
                  {errors.date_of_birth.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Business & Location Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Briefcase className="size-5 text-primary" />
              Business &amp; Location Details
            </CardTitle>
            <CardDescription>
              Tell us about your business and operating location.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="business_name">
                Business Name <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  id="business_name"
                  placeholder="Enter your business or organization name"
                  {...register("business_name")}
                  disabled={isSubmitting}
                  className={
                    errors.business_name ? "border-destructive pl-9" : "pl-9"
                  }
                />
              </div>
              {errors.business_name && (
                <p className="text-xs text-destructive">
                  {errors.business_name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="nature_of_business">
                Nature of Business <span className="text-destructive">*</span>
              </Label>
              <Input
                id="nature_of_business"
                placeholder="e.g., Educational Consultancy, Bookshop, ICT Center"
                {...register("nature_of_business")}
                disabled={isSubmitting}
                className={
                  errors.nature_of_business ? "border-destructive" : ""
                }
              />
              {errors.nature_of_business && (
                <p className="text-xs text-destructive">
                  {errors.nature_of_business.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="business_address">
                Business Address <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 size-4 text-muted-foreground" />
                <Textarea
                  id="business_address"
                  rows={2}
                  placeholder="Enter full street address"
                  {...register("business_address")}
                  disabled={isSubmitting}
                  className={
                    errors.business_address ? "border-destructive pl-9" : "pl-9"
                  }
                />
              </div>
              {errors.business_address && (
                <p className="text-xs text-destructive">
                  {errors.business_address.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="state_id">
                  State <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={selectedStateId}
                  onValueChange={(value) =>
                    setValue("state_id", value, { shouldValidate: true })
                  }
                  disabled={isSubmitting || isLoadingStates}
                >
                  <SelectTrigger
                    id="state_id"
                    className={errors.state_id ? "border-destructive" : ""}
                  >
                    <SelectValue
                      placeholder={
                        isLoadingStates ? "Loading states..." : "Select state"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {states.map((state) => (
                      <SelectItem key={state.id} value={String(state.id)}>
                        {state.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.state_id && (
                  <p className="text-xs text-destructive">
                    {errors.state_id.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="lga_id">
                  Local Government Area{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={watch("lga_id")}
                  onValueChange={(value) =>
                    setValue("lga_id", value, { shouldValidate: true })
                  }
                  disabled={isSubmitting || !selectedStateId || isLoadingLgas}
                >
                  <SelectTrigger
                    id="lga_id"
                    className={errors.lga_id ? "border-destructive" : ""}
                  >
                    <SelectValue
                      placeholder={
                        !selectedStateId
                          ? "Select state first"
                          : isLoadingLgas
                            ? "Loading LGAs..."
                            : "Select LGA"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {lgas.map((lga) => (
                      <SelectItem key={lga.id} value={String(lga.id)}>
                        {lga.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.lga_id && (
                  <p className="text-xs text-destructive">
                    {errors.lga_id.message}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 pt-5">
            <Button asChild variant="ghost" disabled={isSubmitting}>
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 size-4" />
                Back to Dashboard
              </Link>
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Creating Agent Account...
                </>
              ) : (
                "Complete Agent Registration"
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </form>
  );
}
