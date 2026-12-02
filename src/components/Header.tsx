"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { CATEGORIES } from "@/lib/polymarket/gamma";

function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4.5 6.5 12 3l7.5 3.5v7.2L12 21l-7.5-7.3V6.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path d="M8.2 10.2 12 8.4l3.8 1.8v3.4L12 15.8l-3.8-2.2v-3.4Z" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CategoryRail() {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("cat") ?? "";

  return (
    <nav className="category-rail" aria-label="Categories">
      {CATEGORIES.map((cat) => {
        const href = cat.slug ? `/?cat=${cat.slug}` : "/";
        const active = activeCategory === cat.slug || (!activeCategory && !cat.slug);
        return (
          <Link key={cat.label} href={href} className={`cat-link${active ? " active" : ""}`}>
            {cat.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Header({ addressLabel }: { addressLabel?: string | null }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (!query) {
      router.push("/");
      return;
    }
    router.push(`/?q=${encodeURIComponent(query)}`);
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="logo" aria-label="Polymarket">
          <LogoMark />
          <span>Polymarket</span>
        </Link>

        <form className="search" onSubmit={onSearch} role="search">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search polymarket"
            aria-label="Search markets"
          />
        </form>

        <div className="top-actions">
          <Link href="/portfolio" className="btn btn-ghost">
            Portfolio
          </Link>
          <span className="btn btn-brand" title={addressLabel ?? "Connected via secrets"}>
            {addressLabel ? addressLabel : "Account"}
          </span>
        </div>
      </div>

      <Suspense fallback={<div className="category-rail" />}>
        <CategoryRail />
      </Suspense>
    </header>
  );
}
