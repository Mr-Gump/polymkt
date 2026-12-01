import { readJson, writeJson } from "./db";

export type CopyFollow = {
  id: string;
  address: string;
  label?: string;
  scale: number;
  enabled: boolean;
  createdAt: string;
  lastSyncedAt?: string;
  lastTradeTs?: number;
  mirroredCount: number;
};

type CopyState = {
  follows: CopyFollow[];
};

const FILE = "copy.json";

function load(): CopyState {
  return readJson<CopyState>(FILE, { follows: [] });
}

function save(state: CopyState) {
  writeJson(FILE, state);
}

export function listFollows(): CopyFollow[] {
  return load().follows;
}

export function addFollow(input: { address: string; label?: string; scale?: number }): CopyFollow {
  const state = load();
  const address = input.address.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}$/.test(address)) {
    throw new Error("Invalid wallet address");
  }
  const existing = state.follows.find((f) => f.address === address);
  if (existing) {
    existing.enabled = true;
    existing.label = input.label ?? existing.label;
    if (input.scale !== undefined) existing.scale = input.scale;
    save(state);
    return existing;
  }
  const follow: CopyFollow = {
    id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    address,
    label: input.label,
    scale: input.scale && input.scale > 0 ? input.scale : 0.1,
    enabled: true,
    createdAt: new Date().toISOString(),
    mirroredCount: 0,
  };
  state.follows.unshift(follow);
  save(state);
  return follow;
}

export function removeFollow(id: string): void {
  const state = load();
  state.follows = state.follows.filter((f) => f.id !== id);
  save(state);
}

export function updateFollow(id: string, patch: Partial<Pick<CopyFollow, "enabled" | "scale" | "label" | "lastSyncedAt" | "lastTradeTs" | "mirroredCount">>): CopyFollow {
  const state = load();
  const follow = state.follows.find((f) => f.id === id);
  if (!follow) throw new Error("Follow not found");
  Object.assign(follow, patch);
  save(state);
  return follow;
}
