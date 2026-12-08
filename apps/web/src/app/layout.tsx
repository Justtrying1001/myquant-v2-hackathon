import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyQuant — Discover. Collect. Compete. Copy.",
  description:
    "A playable, simulated discovery experience for on-chain perp trading.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
