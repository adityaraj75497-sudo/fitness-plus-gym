"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Users,
  UserPlus,
  Wallet,
  ShieldCheck,
  QrCode,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/", label: "Members", icon: Users },
  { href: "/enquiries", label: "Enquiries", icon: UserPlus },
  { href: "/expenses", label: "Profit", icon: Wallet },
  { href: "/staff", label: "Staff", icon: ShieldCheck },
];

export default function ProNav({ children }) {
  const [pathname, setPathname] = useState("");

  useEffect(() => {
    setPathname(window.location.pathname || "/");
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-slate-900/95 border-r border-slate-800 p-4 z-40">
        <div className="flex items-center gap-3 pb-5 mb-5 border-b border-slate-800">
          <img
            src="/icon.png"
            alt="Fitness Plus Gym"
            className="w-11 h-11 rounded-full border-2 border-amber-400 object-cover"
          />
          <div>
            <p className="font-extrabold text-amber-400 tracking-wide text-sm">
              FITNESS PLUS
            </p>
            <p className="text-[11px] text-slate-400">Pro Gym Command</p>
          </div>
        </div>

        <nav className="space-y-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-800 space-y-2">
          <Link
            href="/qr"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-amber-300 bg-slate-800/80 hover:bg-slate-800 transition"
          >
            <QrCode className="w-4 h-4" /> Gate QR Posters
          </Link>
          <p className="text-[11px] text-slate-500 px-2">
            Owner: Dev Nagar • 3 Branches
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-20 md:pb-8">{children}</main>

      {/* Mobile Bottom App Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 z-50 px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition ${
                  active ? "text-amber-400 bg-slate-800" : "text-slate-400"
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