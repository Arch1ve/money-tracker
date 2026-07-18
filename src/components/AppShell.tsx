"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Upload,
  ListOrdered,
  Tags,
  Store,
  WandSparkles,
} from "lucide-react";
import clsx from "clsx";

const NAV = [
  { href: "/", label: "Обзор", icon: LayoutDashboard },
  { href: "/upload", label: "Импорт", icon: Upload },
  { href: "/transactions", label: "Операции", icon: ListOrdered },
  { href: "/merchants", label: "Магазины", icon: Store },
  { href: "/categories", label: "Категории", icon: Tags },
  { href: "/rules", label: "Правила", icon: WandSparkles },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">С</span>
          <span className="brand-text">
            <strong>Срез</strong>
            <small>учёт трат из Т-Банка</small>
          </span>
        </Link>

        <nav className="nav">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx("nav-link", active && "active")}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <p className="sidebar-note">
          Загружайте CSV из Т-Банка каждый день — история и правила сохранятся
          локально.
        </p>
      </aside>

      <main className="main">{children}</main>
    </div>
  );
}
