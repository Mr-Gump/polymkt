"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { shortAddress } from "@/lib/format";

type Follow = {
  id: string;
  address: string;
  label?: string;
  scale: number;
  enabled: boolean;
  mirroredCount: number;
  lastSyncedAt?: string;
};

export default function CopyPage() {
  const [follows, setFollows] = useState<Follow[]>([]);
  const [address, setAddress] = useState("");
  const [scale, setScale] = useState("0.1");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = () => {
    startTransition(async () => {
      const res = await fetch("/api/copy/follows");
      const data = await res.json();
      setFollows(data.follows ?? []);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const add = () => {
    startTransition(async () => {
      setError(null);
      setMessage(null);
      try {
        const res = await fetch("/api/copy/follows", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address, scale: Number(scale) }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed");
        setAddress("");
        setFollows((await (await fetch("/api/copy/follows")).json()).follows ?? []);
        setMessage("Wallet added to watchlist");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed");
      }
    });
  };

  const remove = (id: string) => {
    startTransition(async () => {
      await fetch("/api/copy/follows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", id }),
      });
      load();
    });
  };

  const sync = () => {
    startTransition(async () => {
      setError(null);
      setMessage(null);
      try {
        const res = await fetch("/api/copy/sync", { method: "POST" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Sync failed");
        setFollows(data.follows ?? []);
        setMessage(`Mirrored ${data.mirrored?.length ?? 0} trade(s)${data.errors?.length ? ` · ${data.errors.length} skip(s)` : ""}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Sync failed");
      }
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>Copy desk</h1>
          <p>Follow wallets and mirror recent fills into the paper book at a configurable scale.</p>
        </div>
        <div className="toolbar">
          <Link href="/traders" className="btn btn-ghost">
            Find traders
          </Link>
          <button className="btn btn-accent" type="button" onClick={sync} disabled={pending}>
            {pending ? "Working…" : "Sync now"}
          </button>
        </div>
      </div>

      <section className="panel panel-pad" style={{ marginBottom: "1rem" }}>
        <div className="toolbar">
          <input
            className="input"
            style={{ flex: 1, minWidth: 260 }}
            placeholder="0x wallet to follow"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <input
            className="input"
            style={{ width: 110 }}
            value={scale}
            onChange={(e) => setScale(e.target.value)}
            title="Scale"
          />
          <button className="btn btn-primary" type="button" onClick={add} disabled={pending}>
            Follow
          </button>
        </div>
        <p className="muted" style={{ margin: "0.7rem 0 0" }}>
          Scale 0.1 means paper size = 10% of the observed trade size. Sync is manual in v0.
        </p>
      </section>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}
      {message ? <div className="muted" style={{ marginBottom: "1rem" }}>{message}</div> : null}

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Wallet</th>
              <th>Scale</th>
              <th>Mirrored</th>
              <th>Last sync</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {follows.map((f) => (
              <tr key={f.id}>
                <td>
                  <Link href={`/traders/${f.address}`}>{f.label || shortAddress(f.address)}</Link>
                  <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>
                    {shortAddress(f.address)}
                  </div>
                </td>
                <td>{f.scale}</td>
                <td>{f.mirroredCount}</td>
                <td>
                  {f.lastSyncedAt
                    ? new Date(f.lastSyncedAt).toLocaleString("en-SG", { timeZone: "Asia/Singapore" })
                    : "—"}
                </td>
                <td>
                  <button className="btn btn-ghost" type="button" style={{ padding: "0.35rem 0.7rem" }} onClick={() => remove(f.id)}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!follows.length ? <div className="empty">No follows yet. Add a wallet or follow from trader research.</div> : null}
      </div>
    </main>
  );
}
