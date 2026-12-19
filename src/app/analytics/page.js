"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Clock,
  MessageCircle,
  Building2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

function OwnerGuard({ children }) { const [ok, setOk] = useState(null); useEffect(() => { setOk(localStorage.getItem("fp_role") === "owner"); }, []); if (ok === null) return null; if (!ok) return (<div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center"><h1 className="text-2xl font-extrabold text-amber-400">🔒 Owner Only</h1><p className="text-slate-400 text-sm mt-2">Earnings & Profit sirf Super Owner login pe accessible hain.</p><a href="/" className="mt-5 px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm">Back to Dashboard</a></div>); return children; }
/* OWNER_LOCK_CHECK */
export default function AnalyticsPage() {
  const [branches, setBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [search, setSearch] = useState("");
  const [todayStr, setTodayStr] = useState("");
  const [sixMonths, setSixMonths] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    setTodayStr(`${yyyy}-${mm}-${dd}`);

    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-IN", { month: "short" });
      months.push({ key, label });
    }
    setSixMonths(months);

    async function load() {
      const [bRes, mRes, iRes, eRes] = await Promise.all([
        supabase.from("branches").select("*").order("created_at", { ascending: true }),
        supabase.from("members").select("*"),
        supabase.from("invoices").select("*"),
        supabase.from("expenses").select("*"),
      ]);
      setBranches(bRes.data || []);
      setMembers(mRes.data || []);
      setInvoices(iRes.data || []);
      setExpenses(eRes.data || []);
      setLoading(false);
    }
    load();
  }, []);

  const currentMonth = todayStr ? todayStr.slice(0, 7) : "";

  const memberBranchMap = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      map[m.id] = m.branch_id;
    });
    return map;
  }, [members]);

  const filteredMembers = useMemo(() => {
    return members.filter(
      (m) =>
        selectedBranch === "all" ||
        String(m.branch_id) === String(selectedBranch)
    );
  }, [members, selectedBranch]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const bId = inv.branch_id || memberBranchMap[inv.member_id];
      return selectedBranch === "all" || String(bId) === String(selectedBranch);
    });
  }, [invoices, memberBranchMap, selectedBranch]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(
      (e) =>
        selectedBranch === "all" ||
        String(e.branch_id) === String(selectedBranch)
    );
  }, [expenses, selectedBranch]);

  const stats = useMemo(() => {
    if (!todayStr) {
      return {
        active: 0,
        expired: 0,
        expiringSoon: [],
        dueMembers: [],
        totalDue: 0,
        monthRev: 0,
        monthExp: 0,
      };
    }

    const todayMs = new Date(todayStr).getTime();
    let active = 0;
    let expired = 0;
    const expiringSoon = [];
    const dueMembers = [];
    let totalDue = 0;

    filteredMembers.forEach((m) => {
      const endMs = m.end_date ? new Date(m.end_date).getTime() : 0;
      const diffDays = Math.ceil((endMs - todayMs) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0) {
        active++;
        if (diffDays <= 7) expiringSoon.push({ ...m, diffDays });
      } else {
        expired++;
      }

      const due = Math.max(
        0,
        Number(m.plan_amount || 0) - Number(m.amount_paid || 0)
      );
      if (due > 0) {
        totalDue += due;
        dueMembers.push({ ...m, due });
      }
    });

    const monthRev = filteredInvoices
      .filter((i) => String(i.issued_date || "").startsWith(currentMonth))
      .reduce((s, i) => s + Number(i.paid || 0), 0);

    const monthExp = filteredExpenses
      .filter((e) => String(e.expense_date || "").startsWith(currentMonth))
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    expiringSoon.sort((a, b) => a.diffDays - b.diffDays);
    dueMembers.sort((a, b) => b.due - a.due);

    return {
      active,
      expired,
      expiringSoon,
      dueMembers,
      totalDue,
      monthRev,
      monthExp,
    };
  }, [filteredMembers, filteredInvoices, filteredExpenses, todayStr, currentMonth]);

  const chartData = useMemo(() => {
    const rows = sixMonths.map((m) => {
      const rev = filteredInvoices
        .filter((i) => String(i.issued_date || "").startsWith(m.key))
        .reduce((s, i) => s + Number(i.paid || 0), 0);
      const exp = filteredExpenses
        .filter((e) => String(e.expense_date || "").startsWith(m.key))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      return { ...m, rev, exp };
    });
    const maxVal = Math.max(1000, ...rows.flatMap((r) => [r.rev, r.exp]));
    return { rows, maxVal };
  }, [sixMonths, filteredInvoices, filteredExpenses]);

  const branchCards = useMemo(() => {
    return branches.map((b) => {
      const bMembers = members.filter((m) => String(m.branch_id) === String(b.id));
      const rev = invoices
        .filter((i) => {
          const bId = i.branch_id || memberBranchMap[i.member_id];
          return (
            String(bId) === String(b.id) &&
            String(i.issued_date || "").startsWith(currentMonth)
          );
        })
        .reduce((s, i) => s + Number(i.paid || 0), 0);
      const exp = expenses
        .filter(
          (e) =>
            String(e.branch_id) === String(b.id) &&
            String(e.expense_date || "").startsWith(currentMonth)
        )
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      return {
        id: b.id,
        name: b.branch_name.replace("Fitness Plus Gym - ", ""),
        membersCount: bMembers.length,
        rev,
        exp,
        profit: rev - exp,
      };
    });
  }, [branches, members, invoices, expenses, memberBranchMap, currentMonth]);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter(
        (m) =>
          String(m.full_name || "").toLowerCase().includes(q) ||
          String(m.phone || "").includes(q)
      )
      .slice(0, 6);
  }, [search, members]);

  function openWhatsApp(phone, msg) {
    const digits = String(phone || "").replace(/\D/g, "");
    const clean = digits.length === 10 ? `91${digits}` : digits;
    window.open(
      `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  return (
    <OwnerGuard><ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        {/* Header + Global Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
              Command Center
            </h1>
            <p className="text-xs text-slate-400">
              Fitness Plus Gym • Live Analytics, Charts & Daily Action Center
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Quick search member name or phone..."
              className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white outline-none"
            />
            {searchResults.length > 0 && (
              <div className="absolute top-12 inset-x-0 bg-slate-900 border border-amber-500/40 rounded-xl shadow-2xl z-30 divide-y divide-slate-800 overflow-hidden">
                {searchResults.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 flex items-center justify-between hover:bg-slate-800/70"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{m.full_name}</p>
                      <p className="text-xs text-slate-400">
                        {m.phone} • Valid till {m.end_date || "-"}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        openWhatsApp(
                          m.phone,
                          `Hi ${m.full_name}, greetings from Fitness Plus Gym! Your ${m.plan_name} membership is valid till ${m.end_date}.`
                        )
                      }
                      className="p-2 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Branch Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <Building2 className="w-4 h-4 text-amber-400" />
          <button
            onClick={() => setSelectedBranch("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              selectedBranch === "all"
                ? "bg-amber-500 text-slate-950"
                : "bg-slate-900 border border-slate-800 text-slate-300"
            }`}
          >
            All 3 Branches
          </button>
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(String(b.id))}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                String(selectedBranch) === String(b.id)
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300"
              }`}
            >
              {b.branch_name.replace("Fitness Plus Gym - ", "")}
            </button>
          ))}
        </div>

        {/* 4 Pro KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <div className="flex justify-between text-xs text-slate-400 font-semibold">
              <span>Active Members</span>
              <Users className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-white mt-2">
              {stats.active}
            </p>
            <p className="text-xs text-rose-400 mt-1">{stats.expired} expired</p>
          </div>

          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4">
            <div className="flex justify-between text-xs text-emerald-400 font-semibold">
              <span>This Month Collection</span>
              <TrendingUp className="w-4 h-4" />
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-white mt-2">
              ₹{stats.monthRev.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">Month: {currentMonth || "-"}</p>
          </div>

          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-4">
            <div className="flex justify-between text-xs text-amber-400 font-semibold">
              <span>This Month Profit</span>
              <Wallet className="w-4 h-4" />
            </div>
            <p
              className={`text-2xl md:text-3xl font-extrabold mt-2 ${
                stats.monthRev - stats.monthExp >= 0
                  ? "text-emerald-400"
                  : "text-rose-400"
              }`}
            >
              ₹{(stats.monthRev - stats.monthExp).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Exp: ₹{stats.monthExp.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4">
            <div className="flex justify-between text-xs text-rose-400 font-semibold">
              <span>Pending Dues</span>
              <AlertTriangle className="w-4 h-4" />
            </div>
            <p className="text-2xl md:text-3xl font-extrabold text-white mt-2">
              ₹{stats.totalDue.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {stats.dueMembers.length} members pending
            </p>
          </div>
        </div>

        {/* 6-Month Revenue vs Expense Chart + Branch Performance */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider">
                6-Month Revenue vs Expenses
              </h2>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Collection
                </span>
                <span className="flex items-center gap-1.5 text-rose-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Expenses
                </span>
              </div>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 py-10 text-center">Loading chart...</p>
            ) : (
              <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
                {chartData.rows.map((r) => {
                  const revH = Math.max(4, Math.round((r.rev / chartData.maxVal) * 100));
                  const expH = Math.max(4, Math.round((r.exp / chartData.maxVal) * 100));
                  return (
                    <div key={r.key} className="flex flex-col items-center h-full justify-end">
                      <div className="flex items-end gap-1.5 w-full justify-center h-40">
                        <div
                          title={`Revenue: ₹${r.rev.toLocaleString("en-IN")}`}
                          className="w-5 md:w-7 bg-emerald-500 rounded-t-md transition-all"
                          style={{ height: `${revH}%` }}
                        />
                        <div
                          title={`Expense: ₹${r.exp.toLocaleString("en-IN")}`}
                          className="w-5 md:w-7 bg-rose-500 rounded-t-md transition-all"
                          style={{ height: `${expH}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 font-semibold mt-2">
                        {r.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Branch Performance Cards */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider">
              Branch Performance (This Month)
            </h2>
            {branchCards.map((b) => (
              <div
                key={b.id}
                className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1.5"
              >
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white text-sm">{b.name}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-semibold">
                    {b.membersCount} members
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Rev: ₹{b.rev.toLocaleString("en-IN")}</span>
                  <span>Exp: ₹{b.exp.toLocaleString("en-IN")}</span>
                </div>
                <p
                  className={`text-xs font-extrabold ${
                    b.profit >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  Net Profit: ₹{b.profit.toLocaleString("en-IN")}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Today's Action Center: 7-Day Expiry + Pending Dues */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4" /> Expiring in 7 Days ({stats.expiringSoon.length})
              </h2>
            </div>
            {stats.expiringSoon.length === 0 ? (
              <p className="text-xs text-slate-500">Agle 7 din me koi plan expire nahi ho raha.</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {stats.expiringSoon.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{m.full_name}</p>
                      <p className="text-xs text-amber-300">
                        {m.diffDays === 0
                          ? "Expires TODAY"
                          : `Expires in ${m.diffDays} day(s)`}{" "}
                        • {m.end_date}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        openWhatsApp(
                          m.phone,
                          `Hi ${m.full_name} 💪, aapka Fitness Plus Gym ka ${m.plan_name} plan ${m.end_date} ko expire ho raha hai. Please time par renew karwa lein! - Dev Nagar (+91 9205297568)`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Remind
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-rose-400 text-sm uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" /> Pending Dues ({stats.dueMembers.length})
              </h2>
            </div>
            {stats.dueMembers.length === 0 ? (
              <p className="text-xs text-slate-500">Koi pending balance nahi hai!</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {stats.dueMembers.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{m.full_name}</p>
                      <p className="text-xs text-rose-400 font-semibold">
                        Due: ₹{m.due.toLocaleString("en-IN")} • {m.phone}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        openWhatsApp(
                          m.phone,
                          `Hi ${m.full_name}, Fitness Plus Gym se friendly reminder: aapka ₹${m.due.toLocaleString("en-IN")} balance due hai. Please clear kar dein. Thank you! - Dev Nagar (+91 9205297568)`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Ask Due
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProNav></OwnerGuard>
  );
}