"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileBarChart2,
  LayoutDashboard,
  Plus,
  ReceiptText,
  Store,
} from "lucide-react";
import { cn } from "cn";
import { SignOutButton } from "@/components/sign-out-button";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transaksi", label: "Transaksi", icon: ReceiptText },
  { href: "/laporan", label: "Laporan", icon: FileBarChart2 },
] as const;

export function AppSidebar({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const initial = (name || "R").trim().charAt(0).toUpperCase();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#101828] px-4 py-6 text-white lg:flex">
        <Link href="/dashboard" className="flex items-center gap-3 px-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#4f46e5] to-[#3f37c9]">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-base font-bold tracking-tight">Raf Store</span>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">
              Sales Dashboard
            </span>
          </span>
        </Link>

        <nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-0.5">
          <span className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/40">
            Menu
          </span>
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300",
                  active
                    ? "bg-white/10 font-semibold text-white"
                    : "font-medium text-white/65 hover:bg-white/10 hover:text-white",
                )}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {pathname !== "/transaksi" && (
          <Link
            href="/transaksi?baru=1"
            className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-[#4f46e5] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#3f37c9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300"
          >
            <Plus className="size-4" aria-hidden="true" />
            Catat Penjualan
          </Link>
        )}

        <div className="mt-auto pt-6">
          <div className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dfe3fc] text-sm font-bold text-[#3f37c9]">
              {initial}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold">{name}</span>
              <span className="truncate text-[11px] text-white/50">{email}</span>
            </span>
          </div>
          <div className="mt-3 [&_button]:w-full [&_button]:border-white/15 [&_button]:bg-white/10 [&_button]:text-white [&_button:hover]:bg-white/10">
            <SignOutButton />
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Store className="size-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold">Raf Store</span>
          </Link>
          <div className="[&_button]:h-8 [&_button]:px-3 [&_button]:text-xs">
            <SignOutButton />
          </div>
        </div>
        <nav aria-label="Navigasi utama" className="flex gap-1 overflow-x-auto px-3 pb-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
