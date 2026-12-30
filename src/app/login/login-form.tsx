"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CircleExclamationPoint, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { errorMessage, isApiError } from "@/lib/api";
import { APP_DOWNLOAD_URL, APP_NAME } from "@/lib/config";
import { homePathForRole, useAuth } from "@/providers/auth-provider";

const schema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});
type Values = z.infer<typeof schema>;

/** Only allow same-origin relative redirects. */
function safeNext(next: string | null, home: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return home;
  return next.startsWith(home) ? next : home;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login, logout, user, status } = useAuth();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [mobileOnly, setMobileOnly] = React.useState(
    params.get("reason") === "mobile-only",
  );

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  // Set while a submit is in flight so the "already signed in" redirect below doesn't race the post-login checks.
  const submittingRef = React.useRef(false);

  // Already signed in → go home.
  React.useEffect(() => {
    if (
      submittingRef.current ||
      status !== "authenticated" ||
      !user ||
      user.status !== "ACTIVE"
    )
      return;
    const home = homePathForRole(user.role);
    if (home) router.replace(safeNext(params.get("next"), home));
  }, [status, user, router, params]);

  const submitHandler = async (values: Values) => {
    setFormError(null);
    setMobileOnly(false);
    submittingRef.current = true;
    try {
      const u = await login(values.email, values.password);
      const home = homePathForRole(u.role);
      if (!home) {
        await logout();
        setMobileOnly(true);
        return;
      }
      if (u.status !== "ACTIVE") {
        await logout();
        setFormError("This account is not active. Contact support.");
        return;
      }
      router.replace(safeNext(params.get("next"), home));
    } catch (e) {
      if (isApiError(e) && (e.status === 401 || e.code === "UNAUTHORIZED")) {
        setFormError("Incorrect email or password.");
      } else if (isApiError(e) && e.code === "RATE_LIMITED") {
        setFormError(
          "Too many attempts. Please wait a few minutes and try again.",
        );
      } else {
        setFormError(errorMessage(e));
      }
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <Card className="w-full max-w-sm border-0 shadow-none sm:border sm:shadow-sm">
      <CardHeader className="items-center pb-2 text-center">
        {/* eslint-disable @next/next/no-img-element -- small static logos */}
        <img
          src="/assets/images/goviral-logo-light.webp"
          alt={APP_NAME}
          className="mx-auto mb-3 h-14 w-auto dark:hidden"
        />
        <img
          src="/assets/images/goviral-logo-dark.webp"
          alt={APP_NAME}
          className="mx-auto mb-3 hidden h-14 w-auto dark:block"
        />
        {/* eslint-enable @next/next/no-img-element */}
        <CardTitle className="text-xl">Sign in to {APP_NAME}</CardTitle>
        <CardDescription>For influencers and administrators</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {mobileOnly && (
          <div
            role="status"
            className="flex gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm"
          >
            <Smartphone className="mt-0.5 size-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Users use the mobile app</p>
              <p className="text-muted-foreground">
                This dashboard is for influencers and admins. Please sign in
                with your phone number in the mobile app to earn rewards.
                {APP_DOWNLOAD_URL && (
                  <>
                    {" "}
                    <a
                      href={APP_DOWNLOAD_URL}
                      className="font-medium text-primary underline-offset-2 hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Get the app
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>
        )}
        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <CircleExclamationPoint className="size-4 shrink-0" />
            {formError}
          </div>
        )}
        <form
          onSubmit={(e) => void form.handleSubmit(submitHandler)(e)}
          className="grid gap-4"
          noValidate
        >
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              aria-invalid={!!errors.email}
              {...form.register("email")}
            />
          </Field>
          <Field
            label="Password"
            htmlFor="password"
            error={errors.password?.message}
          >
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...form.register("password")}
            />
          </Field>
          <Button type="submit" className="w-full" loading={isSubmitting}>
            Sign in
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
