import path from "path";
import { updateJsonFile, readJsonFile } from "./file-store";

export type LeadKind =
  | "address"
  | "mortgage"
  | "subscribe"
  | "account"
  | "saved"
  | "download"
  | "watch"
  | "review"
  | "chat";

export type Lead = {
  id: string;
  kind: LeadKind;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  source: string;
  delivered: boolean;
  userId?: string;
  dealId?: string;
  dealType?: string;
  rank?: number;
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  ask?: number;
  cashFlow?: number;
  note?: string;
};

const FILE = path.join(process.cwd(), ".data", "leads.json");
const MAX_LEADS = 2000;

export async function listLeads(): Promise<Lead[]> {
  const leads = await readJsonFile<Lead[]>(FILE, []);
  return leads.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addLead(input: Omit<Lead, "id" | "createdAt">): Promise<Lead> {
  const lead: Lead = {
    ...input,
    id: `lead-${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  await updateJsonFile<Lead[]>(FILE, [], (leads) => [lead, ...leads].slice(0, MAX_LEADS));
  return lead;
}
