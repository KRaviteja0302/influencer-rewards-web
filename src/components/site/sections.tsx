/* eslint-disable @next/next/no-img-element -- pictures come from the admin panel (any size, our API host) */
import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react";
import type { SiteContent, SiteFaq } from "@/lib/site";
import { SITE_NAME, SITE_NAV } from "@/lib/site-info";
import { ContactForm } from "./contact-form";
import {
  FacebookIcon,
  GoogleIcon,
  InstagramIcon,
  LogoMark,
  Pic,
  PlayIcon,
  Sparkle,
  YouTubeIcon,
} from "./site-icons";

const reveal = (
  d = 0,
  kind?: "left" | "right" | "zoom",
  style?: React.CSSProperties,
) => ({
  "data-reveal": kind ?? "",
  style: { ...style, "--d": `${d}s` } as React.CSSProperties,
});

function Heading({
  eyebrow,
  title,
  sub,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center" {...reveal()}>
      {eyebrow && (
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--gv-lavender)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--gv-purple)]">
          <Sparkles className="size-3.5" />
          {eyebrow}
        </span>
      )}
      <h2 className="text-[26px] font-extrabold leading-tight sm:text-[32px] lg:text-[42px]">
        {title}
      </h2>
      {sub && (
        <p className="mt-3 text-base text-[var(--gv-text-2)] sm:text-[17px]">
          {sub}
        </p>
      )}
    </div>
  );
}

function Wave({ fill, flip }: { fill: string; flip?: boolean }) {
  return (
    <svg
      className="gv-wave"
      viewBox="0 0 1440 70"
      preserveAspectRatio="none"
      aria-hidden
      style={flip ? { transform: "rotate(180deg)" } : undefined}
    >
      <path
        d="M0 40c160-30 320-40 480-20s320 50 480 40 320-40 480-40v50H0z"
        fill={fill}
      />
    </svg>
  );
}

// ───────────────────────────── Hero ─────────────────────────────

function Floating({
  children,
  className,
  dur = 6,
  delay = 0,
  rot = 6,
  depth = 14,
}: {
  children: React.ReactNode;
  className: string;
  dur?: number;
  delay?: number;
  rot?: number;
  depth?: number;
}) {
  return (
    <div
      className={`gv-parallax absolute ${className}`}
      style={{ "--depth": `${depth}px` } as React.CSSProperties}
    >
      <div
        className="gv-float gv-icon3d"
        style={
          {
            "--dur": `${dur}s`,
            "--delay": `${delay}s`,
            "--rot": `${rot}deg`,
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </div>
  );
}

export function Hero({ site }: { site: SiteContent }) {
  return (
    <section
      id="home"
      className="gv-hero relative overflow-hidden"
      data-parallax
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-10 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:pb-16 lg:pt-20">
        <div>
          <span className="gv-fade-up gv-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[var(--gv-deep)] sm:text-sm">
            <span className="size-2 rounded-full bg-[var(--gv-green)]" />
            Digital Marketing &amp; Social Media Solutions
          </span>
          <h1 className="mt-6 text-[34px] font-black italic leading-[1.05] sm:text-[48px] lg:text-[70px]">
            <span className="gv-line">
              <span style={{ "--d": "0.05s" } as React.CSSProperties}>
                Grow Your Brand
              </span>
            </span>
            <span className="gv-line">
              <span style={{ "--d": "0.18s" } as React.CSSProperties}>
                Presence with
              </span>
            </span>
            <span className="gv-line pb-1">
              <span
                className="gv-grad-text pr-2"
                style={{ "--d": "0.31s" } as React.CSSProperties}
              >
                Real Engagement
              </span>
            </span>
          </h1>
          <p
            className="gv-fade-up mt-5 max-w-xl text-base text-[var(--gv-text-2)] sm:text-[17px]"
            style={{ "--d": "0.45s" } as React.CSSProperties}
          >
            Connect with your audience, strengthen your online presence and grow
            your brand through creative digital marketing strategies.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#contact"
              className="gv-btn gv-btn-primary gv-fade-up"
              style={{ "--d": "0.55s" } as React.CSSProperties}
            >
              Get Started <ArrowRight className="size-4" />
            </a>
            <a
              href="#services"
              className="gv-btn gv-btn-ghost gv-fade-up"
              style={{ "--d": "0.65s" } as React.CSSProperties}
            >
              Explore Services
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[var(--gv-text)]">
            {["Creative Campaigns", "Authentic Engagement", "Brand Growth"].map(
              (t, i) => (
                <li
                  key={t}
                  className="gv-fade-up flex items-center gap-2"
                  style={{ "--d": `${0.75 + i * 0.1}s` } as React.CSSProperties}
                >
                  <CheckCircle2 className="size-5 text-[var(--gv-purple)]" />
                  {t}
                </li>
              ),
            )}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[600px]">
          <div className="absolute inset-[12%] rounded-full bg-white/50 blur-3xl" />
          <div
            className="gv-parallax relative"
            style={{ "--depth": "-10px" } as React.CSSProperties}
          >
            <div
              className="gv-float"
              style={{ "--dur": "7s", "--rot": "0deg" } as React.CSSProperties}
            >
              <img
                src={site.heroImageUrl || "/assets/images/hero-creator.webp"}
                alt="GoViral content creator with Instagram, YouTube, Google and Facebook icons"
                width={1200}
                height={895}
                className="h-auto w-full object-contain drop-shadow-[0_30px_40px_rgb(60_10_140/0.3)]"
                fetchPriority="high"
                style={{
                  maskImage:
                    "linear-gradient(to bottom, #000 78%, transparent 99%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, #000 78%, transparent 99%)",
                }}
              />
            </div>
          </div>
          <Floating
            className="-left-2 bottom-[6%] hidden sm:block"
            dur={5.5}
            delay={0.4}
            depth={24}
          >
            <Pic name="review-stars" className="size-16 lg:size-20" />
          </Floating>
          <Floating
            className="-right-1 top-[2%] hidden sm:block"
            dur={6}
            delay={1}
            rot={-8}
            depth={28}
          >
            <Pic name="lightning" className="size-12 lg:size-14" />
          </Floating>
          {[
            ["left-[30%] top-[2%]", "0s", "size-4 text-white"],
            [
              "right-[22%] bottom-[2%]",
              "0.8s",
              "size-5 text-[var(--gv-yellow)]",
            ],
            ["left-[4%] top-[30%]", "1.6s", "size-3 text-[var(--gv-pink)]"],
            ["right-[2%] top-[40%]", "2.2s", "size-3.5 text-white"],
          ].map(([pos, delay, cls]) => (
            <Sparkle
              key={pos}
              className={`gv-sparkle absolute ${pos} ${cls}`}
              style={{ "--delay": delay } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
      <Wave fill="var(--gv-bg)" />
    </section>
  );
}

// ───────────────────────────── Services ─────────────────────────────

const SERVICES = [
  {
    title: "Instagram Marketing",
    text: "Content strategy, Reels promotion and organic audience engagement.",
    bg: "#FCE7F3",
    Icon: InstagramIcon,
  },
  {
    title: "YouTube Promotion",
    text: "Video discovery, content promotion and audience development.",
    bg: "#FEE2E2",
    Icon: YouTubeIcon,
  },
  {
    title: "Google Reviews",
    text: "Genuine customer feedback and online reputation management.",
    bg: "#E0F7F1",
    Icon: GoogleIcon,
  },
  {
    title: "Facebook Marketing",
    text: "Page promotion, community building and content engagement.",
    bg: "#E0EAFF",
    Icon: FacebookIcon,
  },
  {
    title: "Video Promotion",
    text: "Video visibility, audience reach and creative promotion.",
    bg: "#EDE9FE",
    Icon: PlayIcon,
  },
];

export function Services() {
  return (
    <section
      id="services"
      className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24"
    >
      <Heading
        eyebrow="What we do"
        title="Our Digital Marketing Services"
        sub="Build meaningful connections and strengthen your brand across leading digital platforms."
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {SERVICES.map(({ title, text, bg, Icon }, i) => (
          <div key={title} {...reveal(i * 0.08)}>
            <article className="gv-card h-full p-6" style={{ background: bg }}>
              <div className="gv-card-icon gv-icon3d mb-5 w-fit">
                <div
                  className="gv-float"
                  style={
                    {
                      "--dur": `${5 + i * 0.4}s`,
                      "--rot": "0deg",
                    } as React.CSSProperties
                  }
                >
                  <Icon className="size-16" />
                </div>
              </div>
              <h3 className="text-lg font-extrabold">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--gv-text-2)]">
                {text}
              </p>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}

// ───────────────────────────── How it works ─────────────────────────────

const STEPS = [
  {
    title: "Connect With Us",
    text: "Discuss your business and marketing goals.",
    pic: "handshake",
  },
  {
    title: "Plan Your Campaign",
    text: "Create a strategy tailored to your audience.",
    pic: "megaphone-blue",
  },
  {
    title: "Launch & Promote",
    text: "Execute creative campaigns across selected platforms.",
    pic: "checklist",
  },
  {
    title: "Track & Grow",
    text: "Monitor campaign performance and improve results.",
    pic: "target",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative">
      <Wave fill="var(--gv-lavender)" />
      <div className="bg-[var(--gv-lavender)] py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Heading
            eyebrow="Simple process"
            title="How It Works?"
            sub="Grow your digital presence in four simple steps."
          />
          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            <div
              className="gv-dash absolute left-[12.5%] right-[12.5%] top-14 hidden h-0.5 lg:block"
              aria-hidden
            />
            <div
              className="absolute bottom-10 left-14 top-14 w-0.5 bg-[linear-gradient(var(--gv-violet)_50%,transparent_50%)] bg-[length:2px_14px] lg:hidden"
              aria-hidden
            />
            {STEPS.map(({ title, text, pic }, i) => (
              <li
                key={title}
                className="relative flex gap-5 lg:flex-col lg:items-center lg:text-center"
                {...reveal(i * 0.15, "zoom")}
              >
                <div className="gv-card relative z-10 grid size-28 shrink-0 place-items-center !rounded-[30px]">
                  <div
                    className="gv-card-icon gv-float"
                    style={
                      {
                        "--dur": `${5 + i * 0.5}s`,
                        "--delay": `${i * 0.3}s`,
                        "--rot": "0deg",
                      } as React.CSSProperties
                    }
                  >
                    <Pic
                      name={pic}
                      className="size-20 drop-shadow-[0_10px_12px_rgb(60_10_120/0.25)]"
                    />
                  </div>
                  <span
                    className="absolute -right-2 -top-2 grid size-8 place-items-center rounded-full text-sm font-extrabold text-white shadow"
                    style={{ background: "var(--gv-grad)" }}
                  >
                    {i + 1}
                  </span>
                </div>
                <div className="pt-3">
                  <h3 className="text-lg font-extrabold">{title}</h3>
                  <p className="mt-1.5 text-[15px] text-[var(--gv-text-2)]">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <Wave fill="var(--gv-lavender)" flip />
    </section>
  );
}

// ───────────────────────────── Campaigns ─────────────────────────────

const CAMPAIGNS = [
  {
    title: "Instagram Campaigns",
    text: "Eye-catching posts and Reels that people love to share.",
    bg: "linear-gradient(150deg,#fdf2f8,#fbcfe8)",
    main: "phone-post",
    logo: "instagram-3d",
    extra: "thumbs-up",
  },
  {
    title: "YouTube Video Promotion",
    text: "Help the right viewers find and enjoy your videos.",
    bg: "linear-gradient(150deg,#fff1f2,#fecaca)",
    main: "clapperboard",
    logo: "youtube-3d",
    extra: "play-3d",
  },
  {
    title: "Google Reputation Management",
    text: "Ask happy customers for honest feedback and reply to every review.",
    bg: "linear-gradient(150deg,#ecfdf5,#bbf7d0)",
    main: "review-stars",
    logo: "google-3d",
    extra: "shield-green",
  },
  {
    title: "Facebook Brand Promotion",
    text: "Build a friendly community around your page.",
    bg: "linear-gradient(150deg,#eff6ff,#bfdbfe)",
    main: "thumbs-up",
    logo: "facebook-3d",
    extra: "user-add",
  },
];

export function Campaigns() {
  return (
    <section
      id="campaigns"
      className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-20"
    >
      <Heading
        eyebrow="Featured solutions"
        title={
          <>
            Creative Campaigns That{" "}
            <span className="gv-grad-text">Make an Impact</span>
          </>
        }
      />
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {CAMPAIGNS.map(({ title, text, bg, main, logo, extra }, i) => (
          <div key={title} {...reveal(i * 0.1)}>
            <article className="gv-card flex h-full flex-col overflow-hidden">
              <div
                className="relative grid h-48 place-items-center"
                style={{ background: bg }}
              >
                <div className="gv-card-icon">
                  <div
                    className="gv-float"
                    style={
                      {
                        "--dur": `${5.5 + i * 0.4}s`,
                        "--rot": "0deg",
                      } as React.CSSProperties
                    }
                  >
                    <Pic
                      name={main}
                      className="size-32 drop-shadow-[0_16px_18px_rgb(60_10_120/0.25)]"
                    />
                  </div>
                </div>
                <div
                  className="gv-float absolute left-4 top-4"
                  style={
                    {
                      "--dur": "5s",
                      "--delay": "0.4s",
                      "--rot": "-6deg",
                    } as React.CSSProperties
                  }
                >
                  <Pic name={logo} className="size-12 drop-shadow-md" />
                </div>
                <div
                  className="gv-float absolute bottom-4 right-4"
                  style={
                    {
                      "--dur": "6s",
                      "--delay": "1s",
                      "--rot": "8deg",
                    } as React.CSSProperties
                  }
                >
                  <Pic name={extra} className="size-11 drop-shadow-md" />
                </div>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-lg font-extrabold">{title}</h3>
                <p className="mt-2 flex-1 text-[15px] text-[var(--gv-text-2)]">
                  {text}
                </p>
                <a
                  href="#contact"
                  className="gv-link mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[var(--gv-purple)]"
                >
                  Learn More <ArrowRight className="size-4" />
                </a>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}

// ───────────────────────────── Why us ─────────────────────────────

const WHY = [
  {
    title: "Creative Strategies",
    text: "Fresh ideas made for your brand.",
    pic: "lightning",
  },
  {
    title: "Audience-Focused Marketing",
    text: "We reach people who care.",
    pic: "user-add",
  },
  {
    title: "Transparent Process",
    text: "Clear plans and honest updates.",
    pic: "shield-purple",
  },
  {
    title: "Brand Collaborations",
    text: "Work with creators who fit you.",
    pic: "handshake",
  },
];

export function WhyUs() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8 lg:pb-24">
      <Heading
        title={
          <>
            Why Choose <span className="gv-grad-text">GoViral?</span>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-y-8 rounded-3xl bg-white p-6 shadow-[0_20px_50px_-35px_rgb(60_20_120/0.5)] sm:p-8 lg:grid-cols-4 lg:divide-x lg:divide-[#ede7f8]">
        {WHY.map(({ title, text, pic }, i) => (
          <div
            key={title}
            className="group flex flex-col items-center px-3 text-center lg:px-6"
            {...reveal(i * 0.08)}
          >
            <Pic
              name={pic}
              className="mb-3 size-16 transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-6deg] sm:size-20"
            />
            <h3 className="text-base font-extrabold sm:text-lg">{title}</h3>
            <p className="mt-1.5 text-sm text-[var(--gv-text-2)]">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ───────────────────────────── About ─────────────────────────────

function AboutArt() {
  const fl = (dur: number, delay = 0, rot = 6) =>
    ({
      "--dur": `${dur}s`,
      "--delay": `${delay}s`,
      "--rot": `${rot}deg`,
    }) as React.CSSProperties;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[440px]">
      <div
        className="absolute inset-[8%] rounded-full"
        style={{
          background:
            "radial-gradient(circle at 40% 35%,#f3e8ff,#d8b4fe 60%,#c084fc)",
        }}
      />
      <div className="absolute left-[8%] top-[22%] w-[58%]">
        <div className="gv-float" style={fl(6, 0, -4)}>
          <Pic
            name="megaphone"
            className="w-full drop-shadow-[0_24px_24px_rgb(60_10_120/0.35)]"
          />
        </div>
      </div>
      <div className="absolute right-[6%] top-[10%] w-[30%]">
        <div className="gv-float" style={fl(7, 0.5)}>
          <Pic
            name="phone-post"
            className="w-full drop-shadow-[0_16px_18px_rgb(60_10_120/0.3)]"
          />
        </div>
      </div>
      <div className="absolute bottom-[8%] right-[10%] w-[20%]">
        <div className="gv-float" style={fl(5.5, 1)}>
          <Pic name="instagram-3d" className="w-full drop-shadow-lg" />
        </div>
      </div>
      <div className="absolute bottom-[4%] left-[22%] w-[20%]">
        <div className="gv-float" style={fl(6.5, 0.3)}>
          <Pic name="youtube-3d" className="w-full drop-shadow-lg" />
        </div>
      </div>
      <div className="absolute right-[38%] top-[2%] w-[15%]">
        <div className="gv-float" style={fl(5)}>
          <Pic name="thumbs-up" className="w-full drop-shadow-lg" />
        </div>
      </div>
      <Sparkle className="gv-sparkle absolute left-[6%] top-[8%] size-5 text-[var(--gv-pink)]" />
      <Sparkle
        className="gv-sparkle absolute bottom-[30%] right-[2%] size-4 text-[var(--gv-yellow)]"
        style={{ "--delay": "1.2s" } as React.CSSProperties}
      />
    </div>
  );
}

export function About({ site }: { site: SiteContent }) {
  return (
    <section
      id="about"
      className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:px-8 lg:py-20"
    >
      <div {...reveal(0, "left")}>
        {site.aboutImageUrl ? (
          <img
            src={site.aboutImageUrl}
            alt="GoViral digital marketing"
            loading="lazy"
            className="mx-auto max-h-[460px] w-auto rounded-3xl object-contain"
          />
        ) : (
          <AboutArt />
        )}
      </div>
      <div {...reveal(0.1, "right")}>
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--gv-lavender)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--gv-purple)]">
          <Sparkles className="size-3.5" /> About us
        </span>
        <h2 className="text-[26px] font-extrabold leading-tight sm:text-[32px] lg:text-[42px]">
          We Make Brands <span className="gv-grad-text">Go Viral</span>
        </h2>
        <p className="mt-5 text-base leading-relaxed text-[var(--gv-text-2)] sm:text-[17px]">
          {SITE_NAME} is a digital marketing company helping businesses
          strengthen their online presence through creative campaigns, social
          media strategies and meaningful audience engagement. Our goal is to
          connect brands with the right audiences across leading digital
          platforms.
        </p>
        <a href="#contact" className="gv-btn gv-btn-primary mt-8">
          Talk to us <ArrowRight className="size-4" />
        </a>
      </div>
    </section>
  );
}

// ───────────────────────────── FAQ (only when the admin added questions) ─────────────────────────────

export function Faq({ items }: { items: SiteFaq[] }) {
  if (!items.length) return null;
  return (
    <section id="faq" className="mx-auto max-w-3xl px-5 pb-16 lg:pb-20">
      <Heading title="Questions? We have answers" />
      <div className="space-y-3">
        {items.map((f, i) => (
          <details
            key={i}
            className="group rounded-2xl bg-white p-5 shadow-[0_10px_30px_-24px_rgb(60_20_120/0.6)]"
            {...reveal(i * 0.05)}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
              {f.question}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--gv-lavender)] text-[var(--gv-purple)] transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 whitespace-pre-line text-[15px] text-[var(--gv-text-2)]">
              {f.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

// ───────────────────────────── Contact ─────────────────────────────

function telHref(p: string) {
  return `tel:${p.replace(/[^\d+]/g, "")}`;
}

export function Contact({ site }: { site: SiteContent }) {
  const wa = site.whatsapp.replace(/\D/g, "");
  return (
    <section id="contact" className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
      <div
        className="relative overflow-hidden rounded-[32px] px-6 py-12 text-white sm:px-12 lg:py-16"
        {...reveal(0, "zoom", { background: "var(--gv-grad)" })}
      >
        <Sparkle className="gv-sparkle absolute right-[8%] top-8 size-6 text-white/80" />
        <Sparkle
          className="gv-sparkle absolute bottom-10 right-[30%] size-4 text-[var(--gv-yellow)]"
          style={{ "--delay": "1s" } as React.CSSProperties}
        />
        <div className="grid items-center gap-8 lg:grid-cols-[auto_1fr_auto]">
          <div
            className="gv-float mx-auto hidden w-36 sm:block lg:w-44"
            style={{ "--dur": "5s", "--rot": "-8deg" } as React.CSSProperties}
          >
            <Pic
              name="megaphone"
              className="w-full drop-shadow-[0_20px_24px_rgb(40_0_90/0.45)]"
            />
          </div>
          <div className="text-center lg:text-left">
            <h2 className="text-[26px] font-extrabold leading-tight sm:text-[34px] lg:text-[40px]">
              Ready to Make Your Brand GoViral?
            </h2>
            <p className="mt-2 text-white/85 sm:text-lg">
              Let&apos;s create a stronger digital presence for your business.
            </p>
          </div>
          <a
            href="#contact-form"
            className="gv-btn mx-auto bg-white text-[var(--gv-deep)] hover:-translate-y-0.5 hover:shadow-xl"
          >
            Contact Us <ArrowRight className="size-4" />
          </a>
        </div>
      </div>

      <div
        id="contact-form"
        className="mt-12 grid scroll-mt-24 gap-8 lg:grid-cols-[0.8fr_1.2fr]"
      >
        <div {...reveal(0, "left")}>
          <h3 className="text-2xl font-extrabold sm:text-3xl">
            Tell us about your brand
          </h3>
          <p className="mt-3 text-[var(--gv-text-2)]">
            Fill in the form and our team will get back to you.
          </p>
          <ul className="mt-8 space-y-4">
            {site.phone && (
              <li>
                <a
                  href={telHref(site.phone)}
                  className="flex items-center gap-3 font-medium hover:text-[var(--gv-purple)]"
                >
                  <span className="grid size-11 place-items-center rounded-2xl bg-[var(--gv-lavender)] text-[var(--gv-purple)]">
                    <Phone className="size-5" />
                  </span>
                  {site.phone}
                </a>
              </li>
            )}
            {wa && (
              <li>
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 font-medium hover:text-[var(--gv-purple)]"
                >
                  <span className="grid size-11 place-items-center rounded-2xl bg-[#dcfce7] text-[var(--gv-green)]">
                    <MessageCircle className="size-5" />
                  </span>
                  WhatsApp us
                </a>
              </li>
            )}
            {site.email && (
              <li>
                <a
                  href={`mailto:${site.email}`}
                  className="flex items-center gap-3 break-all font-medium hover:text-[var(--gv-purple)]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--gv-lavender)] text-[var(--gv-purple)]">
                    <Mail className="size-5" />
                  </span>
                  {site.email}
                </a>
              </li>
            )}
            {site.address && (
              <li className="flex items-start gap-3 font-medium">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--gv-lavender)] text-[var(--gv-purple)]">
                  <MapPin className="size-5" />
                </span>
                <span className="whitespace-pre-line pt-2.5">
                  {site.address}
                </span>
              </li>
            )}
          </ul>
        </div>
        <div {...reveal(0.1, "right")}>
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

// ───────────────────────────── Footer ─────────────────────────────

function FooterCol({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-white">
        {title}
      </h3>
      <ul className="space-y-2.5 text-[15px] text-white/65">{children}</ul>
    </div>
  );
}

export function Footer({
  site,
  hasFaq,
  year,
  base = "",
}: {
  site: SiteContent;
  hasFaq: boolean;
  year: number;
  /** "/" on other pages, so #services becomes /#services. */
  base?: string;
}) {
  const social = [
    { href: site.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: site.youtubeUrl, label: "YouTube", Icon: YouTubeIcon },
    { href: site.facebookUrl, label: "Facebook", Icon: FacebookIcon },
  ].filter((s) => s.href);
  const linkCls = "gv-link hover:text-white";
  return (
    <footer className="relative mt-4 bg-[var(--gv-footer)] text-white">
      <Wave fill="var(--gv-footer)" flip />
      <div
        className="mx-auto grid max-w-7xl gap-10 px-5 pb-10 pt-6 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] lg:px-8"
        {...reveal()}
      >
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="size-10" />
            <span className="gv-display text-lg font-extrabold">
              {SITE_NAME}
            </span>
          </div>
          <p className="mt-4 max-w-xs text-[15px] text-white/65">
            A digital marketing company helping brands connect with audiences
            and grow their online presence.
          </p>
        </div>
        <FooterCol title="Quick Links">
          {[
            SITE_NAV[0]!,
            SITE_NAV[3]!,
            SITE_NAV[1]!,
            SITE_NAV[2]!,
            SITE_NAV[4]!,
          ].map((n) => (
            <li key={n.href}>
              <a href={base + n.href} className={linkCls}>
                {n.label === "Contact" ? "Contact Us" : n.label}
              </a>
            </li>
          ))}
        </FooterCol>
        <FooterCol title="Legal">
          <li>
            <Link href="/terms" className={linkCls}>
              Terms &amp; Conditions
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={linkCls}>
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link href="/delete-account" className={linkCls}>
              Delete account
            </Link>
          </li>
          {site.refundUrl && (
            <li>
              <a href={site.refundUrl} className={linkCls}>
                Refund Policy
              </a>
            </li>
          )}
        </FooterCol>
        <FooterCol title="Support">
          <li>
            <a href={`${base}#contact-form`} className={linkCls}>
              Contact Us
            </a>
          </li>
          {hasFaq && (
            <li>
              <a href={`${base}#faq`} className={linkCls}>
                FAQs
              </a>
            </li>
          )}
          {site.email && (
            <li>
              <a href={`mailto:${site.email}`} className={linkCls}>
                Email Support
              </a>
            </li>
          )}
          <li>
            <Link href="/login" className={linkCls}>
              Login
            </Link>
          </li>
        </FooterCol>
        <FooterCol title="Follow Us">
          {social.length ? (
            <li className="flex gap-3">
              {social.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="transition-transform hover:-translate-y-1"
                >
                  <Icon className="size-10" />
                </a>
              ))}
            </li>
          ) : (
            <li>Coming soon</li>
          )}
          {site.appUrl && (
            <li>
              <a
                href={site.appUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={linkCls}
              >
                Get the app
              </a>
            </li>
          )}
        </FooterCol>
      </div>
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="border-t border-white/10 pb-20 pt-6 text-center sm:pb-6 text-sm text-white/55">
          © {year} {SITE_NAME}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
