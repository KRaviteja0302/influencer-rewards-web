import type { Metadata } from "next";
import Link from "next/link";
import { Tag, Undo2, UserCheck, Wallet } from "lucide-react";
import { ContactDetails } from "@/components/legal/contact-details";
import { Bullets, LegalPage, RefundExample, Section, STORE_APP_NAME } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: { absolute: "Terms & Conditions | GoViral PVT LTD" },
  description: `Terms & Conditions of the ${STORE_APP_NAME} app.`,
};

const link = "font-medium text-primary underline underline-offset-4";

export default function TermsPage() {
  return (
    <LegalPage
      path="/terms"
      title="Terms & Conditions"
      updated="19 December 2026"
      summary={[
        { icon: UserCheck, text: "You must be 18 or older, with one account per person." },
        { icon: Wallet, text: "Users are paid after we approve their screenshot." },
        { icon: Tag, text: "Influencers see the price before paying. Our fee is inside it." },
        { icon: Undo2, text: "If a campaign with a target ends early, the money for the missing people comes back." },
      ]}
      intro={
        <p>
          These are the rules for using the {STORE_APP_NAME} app and website. By creating an account or using the app you agree to them. If you do not agree,
          please do not use the app.
        </p>
      }
    >
      <Section title="1. What the app does">
        <p>
          Influencers pay to share a link with people. Users open the link, do the task shown in the app and send a screenshot. When we approve the screenshot,
          the user gets the reward shown for that task. “We” means the business named at the end of this page.
        </p>
      </Section>

      <Section title="2. Who can use it">
        <Bullets
          items={[
            "You must be 18 or older.",
            "You need your own Indian mobile number. We send a code to it when you log in.",
            "One person may have only one account.",
            "Your details must be true. You are responsible for what is done from your account, so never share your login code.",
          ]}
        />
      </Section>

      <Section title="3. Doing tasks (users)">
        <Bullets
          items={[
            "Each campaign shows its task and its reward before you start.",
            "Some campaigns have a limited number of places. When you take a place you have 15 minutes to send your screenshot. If the time ends, the place goes to the next person.",
            "If all places are taken you can join the waiting list. Waiting does not promise you a place.",
            "Send only your own, real and unedited screenshot.",
            "We check screenshots by hand. We can reject one that is unclear, fake, used before, or does not show the task. You will see the reason in the app.",
            "You can do each task only as many times as the app allows, normally once.",
          ]}
        />
      </Section>

      <Section title="4. Rewards and withdrawals">
        <Bullets
          items={[
            "A reward is “pending” until we approve your screenshot. After approval it is added to your wallet. A rejected screenshot gets no reward.",
            "You can withdraw wallet money to your own UPI ID or bank account. The minimum amount and daily limit are shown in the app.",
            "We check and pay withdrawals by hand. If a withdrawal is rejected, the money goes back to your wallet and you see the reason.",
            "Please check your UPI ID and bank details. We may not be able to get back money sent to wrong details you gave us.",
            "Wallet money earns no interest and cannot be given to another user.",
            "You are responsible for any tax on what you earn. We may deduct tax if the law requires it.",
          ]}
        />
      </Section>

      <Section title="5. Campaigns (influencers)">
        <Bullets
          items={[
            "You can post campaigns as soon as you register. We can block an influencer who breaks these terms.",
            "Post only links you own or have permission to promote. The link must work and must follow the law.",
            "You add money to your wallet by UPI or bank transfer and send us the payment reference. It is added after we check that the payment arrived.",
            "The price is shown before you pay and is taken from your wallet when you send the campaign. Our platform fee (if any) is inside the price and is shown to you. You pay nothing extra.",
            "A campaign with a target (for example 50 likes) runs until that many screenshots are approved or until its end date, whichever comes first.",
            "We do not promise sales, followers or reach. A like, view or comment can later be removed by the person or by the other app.",
            "Pausing a campaign stops new users from starting. Users who already have a place can finish. The end date does not change.",
          ]}
        />
      </Section>

      <Section title="6. Refunds (influencers)">
        <Bullets
          items={[
            "If we reject your campaign, or you cancel it before it first goes live, the full amount including the platform fee goes back to your wallet.",
            "Campaigns with a target (for example 50 likes): if the campaign has ended, or you cancel it after it went live, with fewer approved screenshots than the target, the part of the price meant for the missing people goes back to your wallet. This happens after all sent screenshots are checked. The platform fee is kept.",
            "Campaigns without a target: there is no refund after the campaign has gone live, even if you cancel or pause it.",
            "Refunds go to your wallet in the app, not to your bank or UPI.",
            "If you think we charged you by mistake, contact us and we will check it.",
          ]}
        />
        <RefundExample />
      </Section>

      <Section title="7. Other apps have their own rules">
        <p>
          Instagram, YouTube, Facebook, X, Google and other apps are separate companies. They do not own, support or approve {STORE_APP_NAME}. You must also follow
          their rules.
        </p>
        <p>
          <strong>Please know:</strong> some of these apps do not allow giving or taking money for likes, views, comments or follows. They may remove such
          activity or limit or close an account. It is your own choice to take part, and we cannot undo what another app does.
        </p>
      </Section>

      <Section title="8. Reviews">
        <p>
          We never pay for a Google review. A review is always optional and must be your own honest opinion of a place you really visited. Do not ask for, offer or
          write fake reviews.
        </p>
      </Section>

      <Section title="9. What is not allowed">
        <Bullets
          items={[
            "Fake, edited, copied or repeated screenshots.",
            "More than one account, fake accounts, bots, or tools that do tasks automatically.",
            "Links or content that are illegal, adult, hateful, violent or misleading, or that promote gambling, fraud or harmful files.",
            "Using another person's phone number, photo, content or payment details without permission.",
            "Trying to break, overload or get around the security of the app.",
          ]}
        />
        <p>
          If you break these rules we may reject your tasks, stop your campaign, hold back rewards that came from cheating, or suspend your account. If you think we
          made a mistake, contact us and we will look again.
        </p>
      </Section>

      <Section title="10. Closing your account">
        <p>
          You can ask us to delete your account at any time in the app (Profile → Delete account) or on the{" "}
          <Link href="/delete-account" className={link}>
            Delete account
          </Link>{" "}
          page. Withdraw your money first: money left in the wallet is lost when the account is deleted.
        </p>
      </Section>

      <Section title="11. Privacy">
        <p>
          The{" "}
          <Link href="/privacy" className={link}>
            Privacy Policy
          </Link>{" "}
          explains what information we use and why.
        </p>
      </Section>

      <Section title="12. Our responsibility">
        <p>
          We try to keep the app working and correct, but we cannot promise that it will always be available or free of mistakes. As far as the law allows, we are
          not responsible for losses we could not reasonably prevent, such as problems in other apps, banks, UPI or your phone network. Nothing here takes away
          rights that the law gives you.
        </p>
      </Section>

      <Section title="13. Changes and law">
        <p>
          We may change these terms. The date at the top shows the latest version. If you keep using the app after a change, you accept the new terms. These terms
          follow the laws of India, and Indian courts decide any dispute. Please contact us first so we can try to solve the problem.
        </p>
      </Section>

      <Section title="14. Contact">
        <ContactDetails />
      </Section>
    </LegalPage>
  );
}
