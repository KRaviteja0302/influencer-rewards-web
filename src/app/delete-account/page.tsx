import type { Metadata } from "next";
import Link from "next/link";
import { ContactDetails } from "@/components/legal/contact-details";
import { Bullets, LegalPage, Section, STORE_APP_NAME } from "@/components/legal/legal-page";
import { DeleteForm } from "./delete-form";

export const metadata: Metadata = {
  title: "Delete account",
  description: `Ask ${STORE_APP_NAME} to delete your account and data.`,
};

export default function DeleteAccountPage() {
  return (
    <LegalPage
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

      <Section title="What is deleted">
        <p>
          Your phone number, email, password, name, photo, date of birth, gender, city, state, Instagram username, saved UPI ID, task screenshots and notes, and
          notifications. We finish within 30 days. It cannot be undone.
        </p>
      </Section>

      <Section title="What we keep">
        <p>
          Payment records, support messages, and security and admin logs. We need them for tax, accounts, disputes and stopping fraud, and keep them only as long as
          the law or these reasons require. See the{" "}
          <Link href="/privacy" className="font-medium text-primary underline underline-offset-4">
            Privacy Policy
          </Link>
          .
        </p>
      </Section>

      <Section title="Other ways">
        <p>In the app: Profile → Delete account. Or contact us:</p>
        <ContactDetails />
      </Section>
    </LegalPage>
  );
}
