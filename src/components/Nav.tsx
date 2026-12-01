"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/markets", label: "市场" },
  { href: "/traders", label: "交易者" },
  { href: "/paper", label: "模拟盘" },
  { href: "/backtest", label: "回测" },
  { href: "/copy", label: "跟单" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__name">Polymkt</span>
          <span className="brand__tag">实验室</span>
        </Link>
        <nav className="nav-links" aria-label="主导航">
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
