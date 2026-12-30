"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { api, errorMessage, isApiError } from "@/lib/api";
import { SITE_SERVICES } from "@/lib/site-info";
import { type EnquiryValues, validateEnquiry } from "@/lib/website-checks";

const EMPTY: EnquiryValues = {
  name: "",
  email: "",
  phone: "",
  company: "",
  service: "",
  message: "",
  website: "",
};
type Values = EnquiryValues;
type Errors = Partial<Record<keyof Values, string>>;

const inputCls =
  "w-full rounded-2xl border border-[#e4dcf5] bg-white px-4 py-3 text-[15px] text-[var(--gv-text)] outline-none transition placeholder:text-[#a29cb5] focus:border-[var(--gv-purple)] focus:shadow-[0_0_0_4px_rgb(124_20_245/0.12)] aria-[invalid=true]:border-[#e11d48]";

export function ContactForm() {
  const [v, setV] = React.useState<Values>(EMPTY);
  const [errors, setErrors] = React.useState<Errors>({});
  const [state, setState] = React.useState<"idle" | "sending" | "sent">("idle");
  const [failure, setFailure] = React.useState<string | null>(null);

  const set =
    (k: keyof Values) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      setV((o) => ({ ...o, [k]: e.target.value }));
      if (errors[k]) setErrors((o) => ({ ...o, [k]: undefined }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validateEnquiry(v);
    setErrors(found);
    setFailure(null);
    if (Object.keys(found).length) {
      document.getElementById(`gv-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setState("sending");
    try {
      await api.post(
        "/website/enquiries",
        {
          name: v.name.trim(),
          email: v.email.trim(),
          phone: v.phone.trim(),
          company: v.company.trim() || undefined,
          service: v.service,
          message: v.message.trim(),
          website: v.website || undefined,
        },
        { auth: false },
      );
      setState("sent");
      setV(EMPTY);
    } catch (err) {
      setState("idle");
      if (isApiError(err) && err.status === 429)
        setFailure(
          "You have sent a few messages already. Please try again in an hour.",
        );
      else if (
        isApiError(err) &&
        err.fieldErrors &&
        Object.keys(err.fieldErrors).length
      )
        setErrors(err.fieldErrors as Errors);
      else
        setFailure(
          errorMessage(
            err,
            "Could not send. Please check your internet and try again.",
          ),
        );
    }
  };

  if (state === "sent") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 rounded-3xl bg-white p-10 text-center shadow-[0_20px_50px_-30px_rgb(60_20_120/0.5)]"
      >
        <CheckCircle2 className="size-14 text-[var(--gv-green)]" />
        <h3 className="text-2xl font-extrabold">Thank you!</h3>
        <p className="max-w-sm text-[var(--gv-text-2)]">
          We got your message. Our team will contact you soon.
        </p>
        <button
          type="button"
          className="gv-btn gv-btn-ghost mt-2"
          onClick={() => setState("idle")}
        >
          Send another message
        </button>
      </div>
    );
  }

  const field = (
    k: keyof Values,
    label: string,
    node: React.ReactNode,
    optional = false,
  ) => (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={`gv-${k}`}
        className="text-sm font-semibold text-[var(--gv-text)]"
      >
        {label}{" "}
        {optional && (
          <span className="font-normal text-[var(--gv-text-2)]">
            (optional)
          </span>
        )}
      </label>
      {node}
      {errors[k] && (
        <p id={`gv-${k}-err`} className="text-sm text-[#e11d48]">
          {errors[k]}
        </p>
      )}
    </div>
  );
  const aria = (k: keyof Values) => ({
    id: `gv-${k}`,
    "aria-invalid": !!errors[k],
    "aria-describedby": errors[k] ? `gv-${k}-err` : undefined,
  });

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid gap-4 rounded-3xl bg-white p-6 shadow-[0_20px_50px_-30px_rgb(60_20_120/0.5)] sm:grid-cols-2 sm:p-8"
    >
      {field(
        "name",
        "Full Name",
        <input
          {...aria("name")}
          className={inputCls}
          autoComplete="name"
          maxLength={80}
          value={v.name}
          onChange={set("name")}
        />,
      )}
      {field(
        "email",
        "Email Address",
        <input
          {...aria("email")}
          type="email"
          className={inputCls}
          autoComplete="email"
          maxLength={160}
          value={v.email}
          onChange={set("email")}
        />,
      )}
      {field(
        "phone",
        "Phone Number",
        <input
          {...aria("phone")}
          type="tel"
          className={inputCls}
          autoComplete="tel"
          maxLength={16}
          placeholder="+91 98765 43210"
          value={v.phone}
          onChange={set("phone")}
        />,
      )}
      {field(
        "company",
        "Company Name",
        <input
          {...aria("company")}
          className={inputCls}
          autoComplete="organization"
          maxLength={120}
          value={v.company}
          onChange={set("company")}
        />,
        true,
      )}
      <div className="sm:col-span-2">
        {field(
          "service",
          "Select Service",
          <select
            {...aria("service")}
            className={inputCls}
            value={v.service}
            onChange={set("service")}
          >
            <option value="" disabled>
              Choose a service
            </option>
            {SITE_SERVICES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>,
        )}
      </div>
      <div className="sm:col-span-2">
        {field(
          "message",
          "Message",
          <textarea
            {...aria("message")}
            rows={4}
            className={inputCls}
            maxLength={2000}
            value={v.message}
            onChange={set("message")}
          />,
        )}
      </div>
      {/* Hidden from people; bots fill it in. */}
      <div
        aria-hidden
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor="gv-website">Website</label>
        <input
          id="gv-website"
          tabIndex={-1}
          autoComplete="off"
          value={v.website}
          onChange={set("website")}
        />
      </div>
      {failure && (
        <p
          role="alert"
          className="rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm text-[#be123c] sm:col-span-2"
        >
          {failure}
        </p>
      )}
      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={state === "sending"}
          className="gv-btn gv-btn-primary w-full sm:w-auto disabled:opacity-70"
        >
          {state === "sending" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          {state === "sending" ? "Sending…" : "Submit"}
        </button>
      </div>
    </form>
  );
}
