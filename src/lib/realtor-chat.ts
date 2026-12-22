import { getLand, getProperties } from "./data";
import { monthly, usd } from "./format";

export type ChatTurn = { role: "user" | "assistant"; text: string };

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_RE = /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/;

export function extractContact(text: string) {
  const email = text.match(EMAIL_RE)?.[0]?.toLowerCase() ?? "";
  const phone = text.match(PHONE_RE)?.[0] ?? "";
  return { email, phone };
}

function wantsHuman(text: string) {
  return /\b(call|showing|tour|speak|talk to|realtor|agent|sam|human|person|callback|call back)\b/i.test(text);
}

export async function realtorReply(opts: {
  message: string;
  signedIn: boolean;
  hasContact: boolean;
}): Promise<string> {
  const text = opts.message.trim();
  const lower = text.toLowerCase();

  if (wantsHuman(text) && !opts.hasContact) {
    return "I can have Sam call you. Send your name, email, and phone in one message and I’ll put the chat in his BOS inbox.";
  }
  if (wantsHuman(text) && opts.hasContact) {
    return "Got it. I sent this chat to Sam in BOS, and he’ll follow up by email or phone. If you want a showing, tell me the city or the deal number from the list.";
  }

  if (/\b(address|street)\b/i.test(text)) {
    return opts.signedIn
      ? "You’re signed in, so street addresses are already on each deal. Open a row if you want Sam to know you’re looking at that property."
      : "Street addresses stay off the public list. Create a free account and they show on every deal, or tap Address on a row and we’ll send that one to you.";
  }

  if (/\b(cash flow|yield|mortgage|down payment|rent)\b/i.test(text)) {
    return "Cash flow here is rent minus tax, HOA, and insurance. Yield is that yearly cash flow divided by the price. The mortgage is left out of both, because the payment depends on the down payment. The mortgage line is shown separately, modeled at 7%, 30 years, and 50% down. Rank follows net yield for homes and price per acre for land. Those figures are estimates, not a promise of return.";
  }

  if (/\b(condos?|townhomes?|townhouses?|single[- ]family|houses?|land|lots?|deals?|lists?|ranks?|ranked)\b/i.test(lower)) {
    try {
      const [homes, land] = await Promise.all([getProperties(false), getLand(false)]);
      const condos = homes.filter((d) => d.homeKind === "condo");
      const towns = homes.filter((d) => d.homeKind === "townhouse");
      const sfh = homes.filter((d) => (d.homeKind ?? "sfh") === "sfh");
      const top = [...homes].sort((a, b) => (b.netYieldPct ?? 0) - (a.netYieldPct ?? 0))[0];
      const kindLabel =
        top?.homeKind === "condo" ? "condo" : top?.homeKind === "townhouse" ? "townhome" : "single-family home";
      const topLine = top
        ? ` One of the stronger home yields right now is a ${kindLabel} in ${top.city} at ${usd(top.offer || top.ask)}, about ${monthly(top.cashFlow)} cash flow.`
        : "";
      return `This week’s book has ${sfh.length} single-family homes, ${towns.length} townhomes, ${condos.length} condos, and ${land.length} lots, all ranked.${topLine} Tell me a city, budget, or property type and I’ll narrow it down.`;
    } catch {
      return "The ranked book is on the Deals page. Tell me a city, budget, or property type and I’ll help you narrow it.";
    }
  }

  if (/\b(account|sign in|log in|save|download)\b/i.test(text)) {
    return opts.signedIn
      ? "You’re signed in. You can save deals, download the book, and see street addresses on the list."
      : "Create an account to save deals, download the spreadsheet, and see street addresses without asking for each one.";
  }

  if (!opts.hasContact) {
    return "I can help with the ranked Tampa deals, cash flow, or a showing. If you want Sam to follow up, send your name, email, and phone.";
  }

  return "Thanks. I saved that with your chat for Sam. Ask about a city, cash flow, or a showing and I’ll keep going.";
}
