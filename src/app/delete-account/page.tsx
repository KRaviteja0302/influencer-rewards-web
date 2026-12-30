import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/legal/contact-details";
import { Bullets, LegalPage, Section, STORE_APP_NAME } from "@/components/legal/legal-page";
import { cn } from "@/lib/utils";
import { DeleteForm } from "./delete-form";

export const metadata: Metadata = {
  title: { absolute: "Delete account | GoViral PVT LTD" },
  description: `Ask ${STORE_APP_NAME} to delete your account and data.`,
};

function Part({ title, className, children }: { title: string; className: string; children: React.ReactNode }) {
  return (
    <section className={cn("grid content-start gap-3 rounded-xl p-5 leading-7", className)}>
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export default function DeleteAccountPage() {
  return (
    <LegalPage
      path="/delete-account"
      title="Delete your account"
      updated="19 December 2026"
      intro={<p>Ask us to delete your {STORE_APP_NAME} account and the data in it. You do not need to have the app installed.</p>}
    >
      <DeleteForm />

      <Section title="Before you ask">
        <Bullets
          items={[
            "Withdraw your wallet money first. Money left in the wallet is lost when the account is deleted.",
            "We first finish screenshots, withdrawals and add-money requests that are waiting.",
            "Influencers: live campaigns must be completed or cancelled first. See the refund rules in our Terms.",
          ]}
        />
      </Section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Part title="What is deleted" className="bg-brand-coral/12 dark:bg-brand-coral/20">
          <Bullets
            items={[
              "Phone number, email and password",
              "Name, photo, date of birth, gender, city and state",
              "Instagram username and saved UPI ID",
              "Task screenshots and notes",
              "Notifications",
            ]}
          />
          <p>We finish within 30 days. It cannot be undone.</p>
        </Part>
        <Part title="What we keep" className="bg-brand-violet/10 dark:bg-brand-violet/30">
          <Bullets items={["Payment records", "Support messages", "Security and admin logs"]} />
          <p>
            We need them for tax, accounts, disputes and stopping fraud, and keep them only as long as the law or these reasons require. See the{" "}
            <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
              Privacy Policy
            </Link>
            .
          </p>
        </Part>
      </div>

      <Section title="Other ways">
        <p>In the app: Profile → Delete account. Or contact us:</p>
        <ContactDetails />
      </Section>
    </LegalPage>
  );
}
