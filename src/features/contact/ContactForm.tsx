import { Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLocale } from "@/app/LocaleProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { localizePath } from "@/lib/url";

type FormStatus = "idle" | "invalid" | "sending" | "success" | "error";

export interface ContactFormProps {
  endpoint: string;
  providerName: string;
}

/**
 * Optional third-party form delivery. Success is only shown after the configured
 * endpoint returns a successful response; no message is ever stored locally.
 */
export const ContactForm = ({ endpoint, providerName }: ContactFormProps) => {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const [status, setStatus] = useState<FormStatus>("idle");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();
    if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("invalid");
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        success?: boolean;
        error?: string;
      } | null;
      if (!response.ok || payload?.ok === false || payload?.success === false) {
        throw new Error(payload?.error ?? `Request failed with ${response.status}`);
      }
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div className="bento-card p-6" role="status">
        <p className="font-display text-[1.3rem] leading-snug font-semibold text-foreground">
          {t("contact.formSuccess")}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t("contact.formPrivacy", { provider: providerName })}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bento-card p-5 sm:p-6"
      data-contact-form="true"
    >
      <h2 className="section-title text-[1.45rem]">{t("contact.formTitle")}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="meta-label">
            {t("contact.formName")}
          </label>
          <Input id="contact-name" name="name" autoComplete="name" required className="mt-1.5" />
        </div>
        <div>
          <label htmlFor="contact-email" className="meta-label">
            {t("contact.formEmail")}
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="mt-1.5"
          />
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="contact-message" className="meta-label">
          {t("contact.formMessage")}
        </label>
        <Textarea id="contact-message" name="message" required className="mt-1.5" />
      </div>
      <input
        type="text"
        name="_gotcha"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {status === "invalid" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t("contact.formRequired")}
        </p>
      )}
      {status === "error" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t("contact.formError")}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={status === "sending"} className="rounded-full">
          <Send aria-hidden="true" />
          {status === "sending" ? t("contact.formSending") : t("contact.formSubmit")}
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("contact.formPrivacy", { provider: providerName })}{" "}
          <Link to={localizePath(locale, "/privacy/")} className="link-underline text-primary">
            {t("contact.privacyLink")}
          </Link>
        </p>
      </div>
    </form>
  );
};
