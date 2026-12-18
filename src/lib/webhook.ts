export async function postWebhook(url: string, payload: unknown): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Webhook rejected submission", res.status, detail.slice(0, 500));
      return false;
    }
    return true;
  } catch (err) {
    console.error("Webhook request failed", err);
    return false;
  }
}

export function leadWebhookUrl(): string {
  return (
    process.env.LEAD_WEBHOOK_URL?.trim() ||
    "https://n8n.srv1393511.hstgr.cloud/webhook/form-submission"
  );
}

export function subscribeWebhookUrl(): string {
  return process.env.SUBSCRIBE_WEBHOOK_URL?.trim() || leadWebhookUrl();
}
