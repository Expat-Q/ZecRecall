import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ZecRecall — Privacy-Preserving Zcash Wallet Restoration Diagnostics",
  description:
    "Diagnose missing Zcash balances after wallet restoration using multi-era consensus checkpoints (150s/75s/25s) and live chain data — without ever exposing seed phrases or viewing keys.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
