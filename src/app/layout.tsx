import type { Metadata } from "next";
import { Syne, Manrope, IBM_Plex_Mono, Noto_Sans_SC } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const noto = Noto_Sans_SC({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const ibm = IBM_Plex_Mono({
  variable: "--font-ibm",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Polymkt 实验室",
  description: "Polymarket 研究台：市场发现、交易者研究、策略回测、跟单与模拟交易。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className={`${syne.variable} ${manrope.variable} ${noto.variable} ${ibm.variable} antialiased`}>
        <div className="shell">
          <Nav />
          {children}
        </div>
      </body>
    </html>
  );
}
