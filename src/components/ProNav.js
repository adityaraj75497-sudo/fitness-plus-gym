"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Users,
  UserPlus,
  CalendarCheck,
  Receipt,
  Wallet,
  ShieldCheck,
  QrCode,
  Home,
} from "lucide-react";

const SIDEBAR_ITEMS = [
  { href: "/analytics", label: "Overview", icon: BarChart3 },
  { href: "/members", label: "Members", icon: Users },
  { href: "/enquiries", label: "Enquiries & Leads", icon: UserPlus },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/billing", label: "Billing & Dues", icon: Receipt },
  { href: "/expenses", label: "Profit & Expenses", icon: Wallet },
  { href: "/staff", label: "Trainers & Staff", icon: ShieldCheck },
];

const MOBILE_ITEMS = [
  { href: "/analytics", label: "Overview", icon: BarChart3 },
  { href: "/members", label: "Members", icon: Users },
  { href: "/attendance", label: "Check-in", icon: CalendarCheck },
  { href: "/billing", label: "Billing", icon: Receipt },
  { href: "/expenses", label: "Profit", icon: Wallet },
];

export default function ProNav({ children }) {
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname || "/");
  }, []);

  return (
    <div className="min-h-screen text-white flex flex-col md:flex-row relative">
      {/* Luxury Frosted Glass Desktop Sidebar */}
      <aside className="hidden md:flex md:w-68 md:flex-col md:fixed md:inset-y-0 bg-slate-950/75 backdrop-blur-2xl border-r border-amber-500/15 p-5 z-40 shadow-[4px_0_32px_rgba(0,0,0,0.6)]">
        {/* Brand Header */}
        <div className="flex items-center gap-3.5 pb-5 mb-5 border-b border-white/10">
          <div className="relative">
            <div className="absolute -inset-0.5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 blur-[3px] opacity-75" />
            <img
              src="/icon.png"
              alt="Fitness Plus Gym"
              className="relative w-12 h-12 rounded-full border-2 border-amber-300 object-cover bg-slate-950"
            />
          </div>
          <div>
            <p className="font-black tracking-wider text-sm bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500 bg-clip-text text-transparent">
              FITNESS PLUS
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-[11px] text-slate-400 font-medium">
                3 Branches Live
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5 flex-1 overflow-y-auto pr-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300 text-slate-950 font-extrabold shadow-[0_6px_24px_-4px_rgba(245,158,11,0.55)]"
                    : "text-slate-300 hover:bg-white/5 hover:text-amber-300 border border-transparent hover:border-white/10"
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                    active ? "text-slate-950" : "text-slate-400 group-hover:text-amber-400"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="pt-4 mt-4 border-t border-white/10 space-y-2">
          <Link
            href="/qr"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 transition"
          >
            <QrCode className="w-4 h-4" /> Gate QR Posters
          </Link>
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 hover:bg-white/10 transition"
          >
            <Home className="w-4 h-4" /> Classic / Add Member
          </Link>
          <p className="text-[10px] text-slate-500 text-center pt-1 tracking-wide">
            OWNER: DEV NAGAR • +91 9205297568
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-68 pb-24 md:pb-10">{children}</main>

      {/* Floating iOS-Style Glass Mobile Bottom Dock */}
      <nav className="md:hidden fixed bottom-3 inset-x-3 bg-slate-900/85 backdrop-blur-2xl border border-amber-500/25 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.85)] z-50 px-1.5 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-2 rounded-xl text-[10px] font-bold transition-all ${
                  active
                    ? "bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}