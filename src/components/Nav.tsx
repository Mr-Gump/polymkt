"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/guide", label: "路径" },
  { href: "/observe", label: "观察台" },
  { href: "/edge", label: "优势扫描" },
  { href: "/journal", label: "信号账本" },
  { href: "/paper", label: "纸上执行" },
  { href: "/validate", label: "验证" },
  { href: "/signals", label: "观察信号" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__name">Polymkt</span>
          <span className="brand__tag">研究台</span>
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
