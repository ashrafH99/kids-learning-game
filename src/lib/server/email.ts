import "server-only";

/**
 * Sending email (password reset) through Resend's HTTP API (https://resend.com).
 * Needs two environment variables on the server (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY  the API key from Resend (starts with "re_")
 *   EMAIL_FROM      the sender, on a domain verified in Resend, e.g. "EduQuest <noreply@yourdomain.com>"
 * Without them, email is reported as not set up: the app never pretends an email was sent.
 * RESEND_BASE_URL is only for the automated test's stand-in server.
 */
export function emailConfigured() {
  return !!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function emailSetupCheck() {
  return { apiKeySet: !!process.env.RESEND_API_KEY, fromSet: !!process.env.EMAIL_FROM };
}

export async function sendEmail(to: string, subject: string, text: string, html: string) {
  if (!emailConfigured()) throw new Error("Email is not set up");
  const base = (process.env.RESEND_BASE_URL || "https://api.resend.com").replace(/\/$/, "");
  const res = await fetch(`${base}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    // Logged on the server only (never shown to the person asking, so it cannot reveal accounts).
    console.error(`Email provider error ${res.status}: ${detail.slice(0, 300)}`);
    throw new Error("Email could not be sent");
  }
}

/** The site's public address for links in emails: never taken from the request's Host header. */
export function siteUrl(requestOrigin: string) {
  const set = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  if (set) return set.replace(/\/$/, "");
  // Local development only (no deployment address known).
  return requestOrigin;
}
