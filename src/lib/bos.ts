type ChatContact = {
  name: string;
  email: string;
  phone: string;
};

function crmBase() {
  return (process.env.CRM_BASE_URL?.trim() || "https://crm.csdigitaltech.com/api/v1").replace(/\/+$/, "");
}

function crmKey() {
  return process.env.CRM_API_KEY?.trim() || "";
}

async function crmWrite(resource: "contacts" | "activities", records: unknown[]) {
  const key = crmKey();
  if (!key) return false;
  const res = await fetch(`${crmBase()}/${resource}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ records }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("BOS write failed", resource, res.status, detail.slice(0, 400));
    return false;
  }
  return true;
}

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || "Website",
    last_name: parts.slice(1).join(" ") || undefined,
  };
}

/** Create or update the BOS contact and store the chat transcript on that person. */
export async function syncChatToBos(opts: {
  sessionId: string;
  contact: ChatContact;
  transcript: string;
  page?: string;
}): Promise<boolean> {
  if (!crmKey()) return false;
  const email = opts.contact.email.trim().toLowerCase();
  const phone = opts.contact.phone.trim();
  if (!email && !phone) return false;

  const externalId = `reip-chat-${opts.sessionId}`;
  const names = splitName(opts.contact.name);
  const contactOk = await crmWrite("contacts", [
    {
      external_id: externalId,
      ...names,
      email: email || undefined,
      phone: phone || undefined,
      lifecycle_stage: "lead",
      source: "REIP chat",
      tags: ["reip", "chat"],
    },
  ]);
  if (!contactOk) return false;

  const body = [
    "REIP website chat with Sam Kasimalla.",
    opts.page ? `Page: ${opts.page}` : null,
    "",
    opts.transcript.slice(0, 8000),
  ]
    .filter((line) => line != null)
    .join("\n");

  return crmWrite("activities", [
    {
      external_id: `${externalId}-transcript`,
      type: "note",
      body,
      contact_external_id: externalId,
    },
  ]);
}
