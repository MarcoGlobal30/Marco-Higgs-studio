// Outgoing email. Resend (resend.com) when RESEND_API_KEY and MAIL_FROM are
// set. Without them: locally the message is printed in the terminal, and in
// production email is simply off.

import { brand } from "./config";
import { HttpError } from "./http";

export type MailMode = "resend" | "log" | "off";

export function mailMode(): MailMode {
  if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) return "resend";
  return process.env.NODE_ENV === "production" ? "off" : "log";
}

export async function sendMail(to: string, subject: string, lines: string[]): Promise<void> {
  const text = [...lines, "", `${brand.name}`].join("\n");
  const mode = mailMode();
  if (mode === "off") throw new HttpError(503, "Email isn't set up on this site yet.");
  if (mode === "log") {
    console.log(`\n--- Email (not sent, no mail key) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error("Mail provider error", res.status, await res.text().catch(() => ""));
    throw new HttpError(502, "We couldn't send the email. Try again in a moment.");
  }
}
