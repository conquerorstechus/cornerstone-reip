import path from "path";
import { cookies } from "next/headers";
import { readJsonFile, updateJsonFile } from "./file-store";
import {
  createSessionToken,
  hashPassword,
  readSessionToken,
  SESSION_COOKIE,
  verifyPassword,
} from "./auth";
import {
  isInterest,
  type Interest,
  type PublicViewer,
  type SavedRef,
} from "./viewer";

export function isAdminEmail(email: string): boolean {
  const list = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  saved: (SavedRef & { savedAt: string })[];
  budget?: number;
  minCashFlow?: number;
  interests: Interest[];
  createdAt: string;
};

const FILE = path.join(process.cwd(), ".data", "users.json");

function toPublic(user: User): PublicViewer {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: isAdminEmail(user.email) ? "admin" : "investor",
    saved: user.saved.map((s) => ({ id: s.id, kind: s.kind })),
    budget: user.budget,
    minCashFlow: user.minCashFlow,
    interests: user.interests ?? [],
  };
}

export async function getViewer(): Promise<PublicViewer | null> {
  const jar = await cookies();
  const session = readSessionToken(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const users = await readJsonFile<User[]>(FILE, []);
  const user = users.find((u) => u.id === session.uid);
  return user ? toPublic(user) : null;
}

export async function createUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  budget?: number;
  minCashFlow?: number;
  interests: Interest[];
}): Promise<{ ok: true; user: PublicViewer; token: string } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const outcome: { user: User | null; duplicate: boolean } = { user: null, duplicate: false };

  await updateJsonFile<User[]>(FILE, [], async (users) => {
    if (users.some((u) => u.email === email)) {
      outcome.duplicate = true;
      return users;
    }
    const user: User = {
      id: `u-${crypto.randomUUID()}`,
      name: input.name.trim(),
      email,
      phone: input.phone.trim(),
      passwordHash: await hashPassword(input.password),
      saved: [],
      budget: input.budget,
      minCashFlow: input.minCashFlow,
      interests: input.interests.filter(isInterest),
      createdAt: new Date().toISOString(),
    };
    outcome.user = user;
    return [user, ...users];
  });

  if (outcome.duplicate || !outcome.user) {
    return { ok: false, error: "An account with that email already exists." };
  }
  return { ok: true, user: toPublic(outcome.user), token: createSessionToken(outcome.user.id) };
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ ok: true; user: PublicViewer; token: string } | { ok: false; error: string }> {
  const users = await readJsonFile<User[]>(FILE, []);
  const user = users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { ok: false, error: "Email or password is wrong." };
  }
  return { ok: true, user: toPublic(user), token: createSessionToken(user.id) };
}

export async function toggleSaved(
  userId: string,
  deal: SavedRef,
): Promise<{ ok: true; saved: boolean } | { ok: false }> {
  let found = false;
  let saved = false;

  await updateJsonFile<User[]>(FILE, [], (users) => {
    const user = users.find((u) => u.id === userId);
    if (!user) return users;
    found = true;
    const index = user.saved.findIndex((s) => s.id === deal.id);
    if (index >= 0) {
      user.saved.splice(index, 1);
      saved = false;
    } else {
      user.saved.unshift({ ...deal, savedAt: new Date().toISOString() });
      user.saved = user.saved.slice(0, 100);
      saved = true;
    }
    return users;
  });

  return found ? { ok: true, saved } : { ok: false };
}
