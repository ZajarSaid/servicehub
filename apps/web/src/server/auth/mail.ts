import "server-only";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function sendEmail(email: string, subject: string, html: string, text: string, key?: string) {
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

export async function sendProviderApprovalEmail(email: string, userId: string, version: number) {
  const subject = "Your ServiceHub provider application is approved";
  const message = "You can now create and publish services in the ServiceHub app.";
  const nextStep =
    "Open the app and go to Services to add your first listing. Set your availability under Appointments when you’re ready to take bookings.";
  await sendEmail(
    email,
    subject,
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;padding:24px 12px;background:#faf8ed;color:#172e23;font-family:Arial,sans-serif">
<div style="max-width:540px;margin:auto;padding:24px;background:#fffef8;border:1px solid #e4ddc4;border-radius:16px">
<p style="margin:0;color:#236044;font-weight:700">ServiceHub</p>
<h1 style="font-size:26px;line-height:1.25;margin:16px 0 12px">${subject}</h1>
<p style="line-height:1.55">${message}</p>
<p style="line-height:1.55;margin-bottom:0">${nextStep}</p>
</div></body></html>`,
    [subject, message, nextStep].join("\n\n"),
    `provider-approval/${userId}/${version}`,
  );
}

export async function sendAuthEmail(email: string, token: string, purpose: "ACTIVATION" | "RESET") {
  const activation = purpose === "ACTIVATION";
  const origin = process.env.APP_ORIGIN;
  if (!origin) throw new Error("Authentication mail is not configured.");

  const url = new URL(activation ? "/activate" : "/reset-password", origin);
  url.hash = new URLSearchParams({ token }).toString();

  const subject = activation
    ? "Activate your ServiceHub account"
    : "Reset your ServiceHub password";
  const action = activation ? "Open activation page" : "Choose a new password";
  const description = activation
    ? "Verify your email address to finish setting up your ServiceHub account."
    : "Open the secure link below to set a new password for your ServiceHub account.";
  const expiry = activation ? "This link expires in 24 hours." : "This link expires in 1 hour.";
  const ignore = "If you did not request this email, you can safely ignore it.";
  const link = escapeHtml(url.href);

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;background:#f1f5f9;color:#0f172a;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1f5f9">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px">
<tr><td style="padding:24px 24px 0;color:#4338ca;font-size:18px;font-weight:700">ServiceHub</td></tr>
<tr><td style="padding:24px">
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.25;color:#0f172a">${subject}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:#475569">${description}</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#4338ca" style="border-radius:10px">
<a href="${link}" style="display:inline-block;padding:14px 20px;color:#ffffff;font-size:16px;font-weight:700;text-decoration:none">${action}</a>
</td></tr></table>
<p style="margin:16px 0 0;font-size:14px;line-height:1.55;color:#475569">${expiry}</p>
<p style="margin:24px 0 6px;font-size:14px;line-height:1.55;color:#475569">If the button does not work, copy this full link into your browser.</p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#4338ca;word-break:break-all">${link}</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#475569">${ignore}</td></tr>
</table>
</td></tr></table>
</body></html>`;

  await sendEmail(
    email,
    subject,
    html,
    [description, action + ": " + url.href, expiry, ignore].join("\n\n"),
  );
}
