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
        if (!res.ok) throw new Error(data.error || "添加失败");
        setAddress("");
        setFollows((await (await fetch("/api/copy/follows")).json()).follows ?? []);
        setMessage("已加入观察列表");
      } catch (err) {
        setError(err instanceof Error ? err.message : "添加失败");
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
        if (!res.ok) throw new Error(data.error || "同步失败");
        setFollows(data.follows ?? []);
        setMessage(`已镜像 ${data.mirrored?.length ?? 0} 笔成交${data.errors?.length ? ` · 跳过 ${data.errors.length} 笔` : ""}`);
      } catch (err) {
        setError(err instanceof Error ? err.message : "同步失败");
      }
    });
  };

  return (
    <main className="page">
      <div className="section-head">
        <div>
          <h1>跟单</h1>
          <p>关注钱包，并按设定比例把他们的近期成交镜像到模拟盘。</p>
        </div>
        <div className="toolbar">
          <Link href="/traders" className="btn btn-ghost">
            找交易者
          </Link>
          <button className="btn btn-accent" type="button" onClick={sync} disabled={pending}>
            {pending ? "处理中…" : "立即同步"}
          </button>
        </div>
      </div>

      <section className="panel panel-pad" style={{ marginBottom: "1rem" }}>
        <div className="toolbar">
          <input
            className="input"
            style={{ flex: 1, minWidth: 260 }}
            placeholder="要关注的 0x 钱包"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <input
            className="input"
            style={{ width: 110 }}
            value={scale}
            onChange={(e) => setScale(e.target.value)}
            title="跟单比例"
          />
          <button className="btn btn-primary" type="button" onClick={add} disabled={pending}>
            关注
          </button>
        </div>
        <p className="muted" style={{ margin: "0.7rem 0 0" }}>
          比例 0.1 表示模拟仓位 = 观察到成交量的 10%。当前版本需手动点击同步。
        </p>
      </section>

      {error ? <div className="error" style={{ marginBottom: "1rem" }}>{error}</div> : null}
      {message ? <div className="muted" style={{ marginBottom: "1rem" }}>{message}</div> : null}

      <div className="panel table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>钱包</th>
              <th>比例</th>
              <th>已镜像</th>
              <th>上次同步</th>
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
                    ? new Date(f.lastSyncedAt).toLocaleString("zh-CN", { timeZone: "Asia/Singapore" })
                    : "—"}
                </td>
                <td>
                  <button className="btn btn-ghost" type="button" style={{ padding: "0.35rem 0.7rem" }} onClick={() => remove(f.id)}>
                    移除
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!follows.length ? <div className="empty">还没有关注。添加钱包，或从「交易者」页一键关注。</div> : null}
      </div>
    </main>
  );
}
