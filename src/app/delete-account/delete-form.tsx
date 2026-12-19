"use client";

import * as React from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { api, errorMessage } from "@/lib/api";

/** Phone number → code → deletion request. No login is kept in the browser. */
export function DeleteForm() {
  const [step, setStep] = React.useState<"phone" | "code" | "done">("phone");
  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [testCode, setTestCode] = React.useState<string>();
  const [error, setError] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);

  const run = async (fn: () => Promise<void>) => {
    setError(undefined);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === "phone") {
      if (!/^[6-9]\d{9}$/.test(phone)) return setError("Enter your 10-digit mobile number");
      void run(async () => {
        const { data } = await api.post<{ devCode?: string }>("/auth/otp/request", { phone, purpose: "DELETE" }, { auth: false });
        setTestCode(data.devCode);
        setStep("code");
      });
    } else {
      if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code");
      void run(async () => {
        await api.post("/auth/delete-request", { phone, code }, { auth: false });
        setStep("done");
      });
    }
  };

  if (step === "done") {
    return (
      <Card>
        <CardContent className="flex gap-3 pt-6" role="status">
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-primary" />
          <div>
            <p className="font-medium">We got your request</p>
            <p className="text-sm text-muted-foreground">Your account and personal data will be deleted within 30 days.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate>
        <CardHeader>
          <CardTitle>Ask for deletion</CardTitle>
          <CardDescription>
            {step === "phone" ? "Enter the mobile number of your account. We send a code to check it is yours." : `Enter the code sent to +91 ${phone}.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid max-w-sm gap-4">
          {step === "phone" ? (
            <Field label="Mobile number" htmlFor="del-phone" error={error}>
              <Input
                id="del-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10-digit number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                aria-invalid={!!error}
              />
            </Field>
          ) : (
            <Field label="6-digit code" htmlFor="del-code" error={error} hint={testCode ? `Test mode code: ${testCode}` : undefined}>
              <Input
                id="del-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                aria-invalid={!!error}
              />
            </Field>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant={step === "code" ? "destructive" : "default"} loading={busy}>
              {step === "phone" ? "Send code" : "Delete my account"}
            </Button>
            {step === "code" && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setStep("phone");
                  setCode("");
                  setError(undefined);
                }}
              >
                Change number
              </Button>
            )}
          </div>
        </CardContent>
      </form>
    </Card>
  );
}
