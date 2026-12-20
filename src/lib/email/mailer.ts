import nodemailer from "nodemailer";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  status: "sent" | "failed" | "skipped_no_provider";
  provider: string | null;
  errorMessage?: string;
}

function isLocalhostUrl(raw: string): boolean {
  return /^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(
    raw.trim()
  );
}

function normalizeOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function getAppBaseUrl(): string {
  const isVercel = process.env.VERCEL === "1";
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "";

  if (configured && (!isVercel || !isLocalhostUrl(configured))) {
    return normalizeOrigin(configured);
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return normalizeOrigin(vercelProd);
  }

  const vercelPreview = process.env.VERCEL_URL?.trim();
  if (vercelPreview) {
    return normalizeOrigin(vercelPreview);
  }

  return "http://localhost:3000";
}

export function getActiveEmailProviderName(): "resend" | "smtp" | null {
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return "smtp";
  }
  return null;
}

export async function sendTransactionalEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromAddress =
    process.env.EMAIL_FROM?.trim() || "AulaSync <onboarding@resend.dev>";

  // 1. Resend via native fetch
  if (resendKey) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        return {
          status: "failed",
          provider: "resend",
          errorMessage: `Resend HTTP ${response.status}: ${errBody.slice(0, 240)}`,
        };
      }

      return { status: "sent", provider: "resend" };
    } catch (err) {
      return {
        status: "failed",
        provider: "resend",
        errorMessage:
          err instanceof Error ? err.message : "Error desconocido con Resend",
      };
    }
  }

  // 2. Nodemailer SMTP (e.g. Gmail App Password, Brevo, Mailtrap)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const port = Number(process.env.SMTP_PORT ?? 587);
      const secure =
        process.env.SMTP_SECURE === "true" || port === 465;

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_FROM?.trim() || smtpUser,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      return { status: "sent", provider: "smtp" };
    } catch (err) {
      return {
        status: "failed",
        provider: "smtp",
        errorMessage:
          err instanceof Error ? err.message : "Error desconocido con SMTP",
      };
    }
  }

  // 3. No provider configured yet (graceful dev fallback)
  return {
    status: "skipped_no_provider",
    provider: null,
    errorMessage:
      "No se configuró RESEND_API_KEY ni SMTP_HOST/SMTP_USER/SMTP_PASS en .env.",
  };
}
