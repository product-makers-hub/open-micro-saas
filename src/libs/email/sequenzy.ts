import { mailConfig } from "@/config/mail-config";

const SEQUENZY_SEND_URL = "https://api.sequenzy.com/api/v1/transactional/send";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const sendEmail = async ({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}) => {
  const apiKey = process.env.SEQUENZY_API_KEY;
  if (!apiKey) {
    console.warn("SEQUENZY_API_KEY is not set");
    return;
  }

  const body = html || (text ? `<pre>${escapeHtml(text)}</pre>` : "");

  const response = await fetch(SEQUENZY_SEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: mailConfig.fromAdmin,
      to,
      subject,
      body,
    }),
  });

  const data = (await response.json().catch(() => null)) as {
    success?: boolean;
    error?: string;
    emailSendId?: string;
  } | null;

  if (!response.ok || data?.success === false) {
    const detail = data?.error || response.statusText || "Unknown error";
    throw new Error(`Sequenzy email send failed (${response.status}): ${detail}`);
  }

  return data;
};
