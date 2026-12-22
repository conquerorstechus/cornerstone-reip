import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const chains = new Map<string, Promise<unknown>>();

const STORE_URL =
  process.env.REIP_STORE_URL?.trim() ||
  "https://n8n.srv1393511.hstgr.cloud/webhook/reip-store-52b7757f043edc28544536461172436a";
const STORE_KEY =
  process.env.REIP_STORE_KEY?.trim() || "jCrDY69B0qYAxBHtCP3120d-d-IX_X7nmxBnCYTAjUU";

function remoteEnabled() {
  return Boolean(process.env.VERCEL) || process.env.REIP_REMOTE_STORE === "1";
}

function storeName(file: string) {
  return path.basename(file);
}

async function remoteCall<T>(body: unknown): Promise<T> {
  const res = await fetch(STORE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Reip-Store-Key": STORE_KEY,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Store request failed: ${res.status}`);
  }
  return data;
}

export async function readJsonFile<T>(file: string, fallback: T): Promise<T> {
  if (remoteEnabled()) {
    const data = await remoteCall<{ value?: T }>({ op: "get", key: storeName(file) });
    return (data.value ?? fallback) as T;
  }
  try {
    const raw = await readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** Serialize read-modify-write so two requests cannot clobber the same file. */
export async function updateJsonFile<T>(
  file: string,
  fallback: T,
  mutate: (current: T) => T | Promise<T>,
): Promise<T> {
  const prev = chains.get(file) ?? Promise.resolve();
  const run = prev.then(async () => {
    const current = await readJsonFile(file, fallback);
    const next = await mutate(current);
    if (remoteEnabled()) {
      await remoteCall({ op: "put", key: storeName(file), value: next });
      return next;
    }
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(next, null, 2));
    return next;
  });
  chains.set(
    file,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}
