import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";

const chains = new Map<string, Promise<unknown>>();

export async function readJsonFile<T>(file: string, fallback: T): Promise<T> {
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
