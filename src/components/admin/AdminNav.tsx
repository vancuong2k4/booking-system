"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Scissors,
  Users,
  BarChart3,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Lịch biểu (Grid)", icon: CalendarDays, exact: true },
  { href: "/admin/services", label: "Dịch vụ", icon: Scissors, exact: false },
  { href: "/admin/staff", label: "Nhân sự & Ca", icon: Users, exact: false },
  { href: "/admin/stats", label: "Thống kê", icon: BarChart3, exact: false },
];

export function AdminNavDesktop() {
  const pathname = usePathname();

  return (
    <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-slate-200">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
              isActive
                ? "font-bold text-indigo-700 bg-indigo-50/90"
                : "font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
            }`}
          >
            <Icon
              className={`w-4 h-4 ${
                isActive ? "text-indigo-600" : "text-slate-500"
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminNavMobile() {
  const pathname = usePathname();

  return (
    <nav className="flex md:hidden items-center gap-1 overflow-x-auto pb-2.5 pt-1 border-t border-slate-100 no-scrollbar">
      {NAV_ITEMS.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition-colors ${
              isActive
                ? "font-bold text-indigo-700 bg-indigo-50 border border-indigo-100"
                : "font-semibold text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Icon
              className={`w-3.5 h-3.5 ${
                isActive ? "text-indigo-600" : "text-slate-500"
              }`}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
