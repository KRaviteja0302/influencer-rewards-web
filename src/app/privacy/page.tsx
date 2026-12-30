import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { ContactDetails } from "@/components/legal/contact-details";
import { Bullets, LegalPage, Section, STORE_APP_NAME } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: { absolute: "Privacy Policy | GoViral PVT LTD" },
  description: `Privacy Policy of the ${STORE_APP_NAME} app.`,
};

const link = "font-medium text-primary underline underline-offset-4";

export default function PrivacyPage() {
  return (
    <LegalPage
      path="/privacy"
      title="Privacy Policy"
      updated="19 December 2026"
      summary={[
        { icon: ShieldCheck, text: "We do not sell your information or show third-party ads." },
        { icon: KeyRound, text: "We never ask for your Instagram, YouTube, Google or bank password." },
        { icon: EyeOff, text: "Influencers cannot see your full phone number, UPI ID or bank details." },
        { icon: Trash2, text: "You can ask us to delete your account at any time. We finish within 30 days." },
      ]}
      intro={
        <p>
          This page explains what information the {STORE_APP_NAME} app and website collect, why, who can see it, and how you can delete it. We do not sell your
          information and we do not show third-party ads.
        </p>
      }
    >
      <Section title="1. What we collect">
        <Bullets
          items={[
            <>
              <strong>Account:</strong> your mobile number. Influencers can also add an email and password for the website.
            </>,
            <>
              <strong>Profile, if you add it:</strong> name, photo, date of birth, gender, city, state and Instagram username. For influencers, also the creator
              name and social media accounts.
            </>,
            <>
              <strong>Tasks:</strong> the campaigns you join, the screenshots, notes and username you send, and whether they were approved.
            </>,
            <>
              <strong>Money:</strong> wallet history, withdrawals with the UPI ID or bank details you give, and for influencers the add-money payments with their
              reference number and payment screenshot.
            </>,
            <>
              <strong>Device and use:</strong> IP address, device or browser type, campaign links opened, login times, and a notification token if you allow
              notifications.
            </>,
            <>
              <strong>Support:</strong> the messages you send us.
            </>,
          ]}
        />
        <p>
          We do not read your contacts, SMS, location, call history or files. The app opens only the photos you choose yourself. We never ask for your Instagram,
          YouTube, Google or bank password.
        </p>
      </Section>

      <Section title="2. Why we use it">
        <Bullets
          items={[
            "To log you in and keep your account safe.",
            "To give places in campaigns, check screenshots and pay rewards.",
            "To take payments from influencers and show them their campaign results.",
            "To send messages about your tasks, money and account.",
            "To find fake accounts, repeated screenshots and other cheating.",
            "To answer your questions and to follow the law, for example for tax and accounts.",
          ]}
        />
      </Section>

      <Section title="3. Who can see it">
        <Bullets
          items={[
            <>
              <strong>Our team,</strong> to check screenshots, payments and support messages.
            </>,
            <>
              <strong>The influencer whose campaign you join</strong> can see your name, your user ID, your phone number with most digits hidden, and what you sent
              for that campaign (screenshot, username and note). They cannot see your full number, UPI ID or bank details.
            </>,
            <>
              <strong>Companies that run the service for us:</strong> hosting and database, storage for images, the SMS company that sends login codes, and Google
              Firebase for notifications. They may use the information only to provide that service, and may keep it on servers outside India.
            </>,
            <>
              <strong>Banks and UPI,</strong> to send you money.
            </>,
            <>
              <strong>Government or police,</strong> only when the law requires it.
            </>,
          ]}
        />
        <p>When you open a campaign link you go to another app, such as Instagram or YouTube. That app has its own privacy policy.</p>
      </Section>

      <Section title="4. How we protect it">
        <p>
          Information travels between the app and our servers over an encrypted (HTTPS) connection. Passwords are stored only in a scrambled (hashed) form. Team
          members can open only the parts they are given access to, and important actions are recorded. No system is perfectly safe, so please never share your
          login code.
        </p>
      </Section>

      <Section title="5. How long we keep it, and deletion">
        <p>We keep your information while you have an account. When your account is deleted we remove:</p>
        <Bullets
          items={[
            "your phone number, email and password",
            "your name, photo, date of birth, gender, city, state, Instagram username and saved UPI ID",
            "your task screenshots, notes and usernames, and your notifications",
            "the IP address and device type saved with links you opened",
          ]}
        />
        <p>
          We keep records of payments (amounts, dates, the UPI ID or bank account paid, and add-money references and payment screenshots), support messages, and
          security and admin logs. We need them for tax, accounts, disputes and stopping fraud, and we keep them only as long as the law or these reasons require.
        </p>
        <p>
          To delete your account, use Profile → Delete account in the app, or the{" "}
          <Link href="/delete-account" className={link}>
            Delete account
          </Link>{" "}
          page. We finish within 30 days.
        </p>
      </Section>

      <Section title="6. Your choices">
        <Bullets
          items={[
            "See and correct your details: Profile → Edit profile.",
            "Get a copy of your data: write to us using the contact details below.",
            "Turn off notifications in your phone settings.",
            "Ask us a question or make a complaint using the contact details below. If you are not happy with our answer, you can complain to the Data Protection Board of India.",
          ]}
        />
      </Section>

      <Section title="7. Children">
        <p>The app is only for people aged 18 or older. If we learn that a younger person has an account, we will delete it.</p>
      </Section>

      <Section title="8. Website storage">
        <p>The website saves only what it needs to keep you logged in and remember your settings. It uses no advertising cookies.</p>
      </Section>

      <Section title="9. Changes">
        <p>If we change this policy we will update this page and the date at the top.</p>
      </Section>

      <Section title="10. Contact">
        <ContactDetails />
      </Section>
    </LegalPage>
  );
}
