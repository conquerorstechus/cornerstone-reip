export const INTERESTS = ["sfh", "condo", "townhouse", "land"] as const;

export type Interest = (typeof INTERESTS)[number];

export type SavedRef = {
  id: string;
  kind: "property" | "land";
};

export type PublicViewer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "investor" | "admin";
  saved: SavedRef[];
  budget?: number;
  minCashFlow?: number;
  interests: Interest[];
};

export function isInterest(value: string): value is Interest {
  return (INTERESTS as readonly string[]).includes(value);
}

/** Only same-site paths. Blocks protocol-relative and backslash tricks. */
export function safeNext(value: string | undefined | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  if (value.includes("://")) return null;
  return value;
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

export function validPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function validPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 200;
}
