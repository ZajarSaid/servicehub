export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function sendEmail(
  email: string,
  subject: string,
  html: string,
  text: string,
  key?: string,
) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.AUTH_EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Email delivery is not configured.");

  const headers = new Headers({
    Authorization: "Bearer " + apiKey,
    "Content-Type": "application/json",
  });
  if (key) headers.set("Idempotency-Key", key);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify({ from, to: [email], subject, html, text }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Email delivery failed (HTTP ${response.status}).`);
}
