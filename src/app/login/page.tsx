import type { Metadata } from "next";
import { Suspense } from "react";
import { LegalLinks } from "@/components/legal/legal-links";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.15),transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-end p-12 text-primary-foreground">
          <h2 className="max-w-md text-3xl font-semibold leading-tight">Grow Instagram campaigns with verified, rewarded engagement.</h2>
          <p className="mt-3 max-w-md text-primary-foreground/80">
            Launch campaigns, share tracking links, and pay out rewards in INR — with every rupee accounted for.
          </p>
        </div>
      </div>
      <div className="flex flex-col items-center justify-center gap-4 p-6">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
        <LegalLinks />
      </div>
    </div>
  );
}
