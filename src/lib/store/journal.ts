import { readJson, writeJson } from "./db";

export type JournalStatus = "open" | "filled" | "unfilled" | "closed" | "abandoned";

export type JournalEntry = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: JournalStatus;
  domain: string;
  // identity & rules
  marketId: string;
  question: string;
  conditionId?: string;
  tokenId?: string;
  outcome?: string;
  rulesText?: string;
  resolutionSource?: string;
  endDate?: string;
  // forecast
  decisionAt: string;
  q: number;
  qLow?: number;
  qHigh?: number;
  evidence: string;
  whyMispriced: string;
  falsifier: string;
  // market & cost
  bid?: number;
  ask?: number;
  mid?: number;
  feeRate?: number;
  plannedSize: number;
  delaySeconds: number;
  edgePerShare?: number;
  // execution
  execMode: "limit" | "taker" | "paper";
  fillPrice?: number;
  fillSize?: number;
  unfilledReason?: string;
  // outcome
  realizedPnl?: number;
  notes?: string;
  errorType?: "model" | "rules" | "execution" | "none";
};

type JournalState = { entries: JournalEntry[] };

const FILE = "journal.json";

function load(): JournalState {
  return readJson<JournalState>(FILE, { entries: [] });
}

function save(state: JournalState) {
  writeJson(FILE, state);
}

export function listJournal(): JournalEntry[] {
  return load().entries;
}

export function getJournal(id: string): JournalEntry | undefined {
  return load().entries.find((e) => e.id === id);
}

export function createJournal(input: Omit<JournalEntry, "id" | "createdAt" | "updatedAt">): JournalEntry {
  const state = load();
  const now = new Date().toISOString();
  const entry: JournalEntry = {
    ...input,
    id: `sig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };
  state.entries.unshift(entry);
  save(state);
  return entry;
}

export function updateJournal(id: string, patch: Partial<JournalEntry>): JournalEntry {
  const state = load();
  const idx = state.entries.findIndex((e) => e.id === id);
  if (idx < 0) throw new Error("未找到信号记录");
  state.entries[idx] = {
    ...state.entries[idx],
    ...patch,
    id: state.entries[idx].id,
    createdAt: state.entries[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  save(state);
  return state.entries[idx];
}

export function deleteJournal(id: string): void {
  const state = load();
  state.entries = state.entries.filter((e) => e.id !== id);
  save(state);
}
