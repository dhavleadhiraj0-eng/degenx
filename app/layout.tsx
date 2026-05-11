import "./globals.css";
import type { Metadata } from "next";
import AppWalletProvider from "../components/WalletProvider";
import Link from "next/link";

export const metadata = {
  title: "DegenX",
  description:
    "A Solana launchpad for bonded creators, fair launches, holder missions, and graduated markets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
  <AppWalletProvider>
    <div className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-50 border-b border-zinc-800 bg-black/80 backdrop-blur">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-xl font-black tracking-tight">
            DegenX
          </Link>

          <div className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/" className="text-zinc-300 hover:text-white">
              Home
            </Link>

            <Link href="/launch" className="text-zinc-300 hover:text-white">
              Launch
            </Link>

            <Link href="/trending" className="text-zinc-300 hover:text-white">
              Trending
            </Link>

            <Link href="/portfolio" className="text-zinc-300 hover:text-white">
              Portfolio
            </Link>

            <Link href="/my-launches" className="text-zinc-300 hover:text-white">
              My Launches
            </Link>
          </div>
        </nav>
      </header>

      {children}
    </div>
  </AppWalletProvider>
</body>
    </html>
  );
}