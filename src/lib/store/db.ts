import { mkdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import os from "os";
import path from "path";

/**
 * Durable-enough store for research desk state.
 * Published hosts may have a read-only app root: never throw on FS failure.
 * Prefer memory, then /tmp, then ./.data when writable.
 */

const memory = new Map<string, string>();

function candidateDirs(): string[] {
  return [
    path.join(os.tmpdir(), "polymkt-data"),
    path.join(process.cwd(), ".data"),
  ];
}

function resolveWritableDir(): string | null {
  for (const dir of candidateDirs()) {
    try {
      if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, ".write-probe");
      writeFileSync(probe, "ok", "utf8");
      return dir;
    } catch {
      // try next
    }
  }
  return null;
}

let cachedDir: string | null | undefined;

function dataDir(): string | null {
  if (cachedDir !== undefined) return cachedDir;
  cachedDir = resolveWritableDir();
  return cachedDir;
}

export function readJson<T>(name: string, fallback: T): T {
  if (memory.has(name)) {
    try {
      return JSON.parse(memory.get(name) as string) as T;
    } catch {
      // fall through
    }
  }

  const dir = dataDir();
  if (dir) {
    const file = path.join(dir, name);
    try {
      if (existsSync(file)) {
        const raw = readFileSync(file, "utf8");
        memory.set(name, raw);
        return JSON.parse(raw) as T;
      }
    } catch {
      // ignore and use fallback
    }
  }

  return structuredClone(fallback);
}

export function writeJson<T>(name: string, value: T): void {
  const raw = JSON.stringify(value, null, 2);
  memory.set(name, raw);

  const dir = dataDir();
  if (!dir) return;
  try {
    writeFileSync(path.join(dir, name), raw, "utf8");
  } catch {
    // Memory still holds the latest value for this instance.
  }
}
