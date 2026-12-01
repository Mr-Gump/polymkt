import { mkdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), ".data");

function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readJson<T>(name: string, fallback: T): T {
  ensureDir();
  const file = path.join(DATA_DIR, name);
  if (!existsSync(file)) return structuredClone(fallback);
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch {
    return structuredClone(fallback);
  }
}

export function writeJson<T>(name: string, value: T): void {
  ensureDir();
  const file = path.join(DATA_DIR, name);
  writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}
