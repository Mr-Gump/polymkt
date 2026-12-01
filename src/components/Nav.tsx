"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/markets", label: "Markets" },
  { href: "/traders", label: "Traders" },
  { href: "/paper", label: "Paper" },
  { href: "/backtest", label: "Backtest" },
  { href: "/copy", label: "Copy" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__name">Polymkt</span>
          <span className="brand__tag">Lab</span>
        </Link>
        <nav className="nav-links" aria-label="Primary">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link key={link.href} href={link.href} className={active ? "nav-link is-active" : "nav-link"}>
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
