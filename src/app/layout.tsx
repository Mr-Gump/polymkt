import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import { getTradingStatus } from "@/lib/polymarket/trading";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Polymarket",
  description: "The world’s largest prediction market.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const status = getTradingStatus();
  return (
    <html lang="en">
      <body className={`${inter.variable} ${geistMono.variable} antialiased`}>
        <div className="shell">
          <Header addressLabel={status.address} />
          {children}
        </div>
      </body>
    </html>
  );
}
