"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Building2,
  MessageCircle,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

export default function MembersProPage() {
  const [branches, setBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [todayStr, setTodayStr] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadData() {
    setLoading(true);
    const [bRes, mRes] = await Promise.all([
      supabase.from("branches").select("*").order("created_at", { ascending: true }),
      supabase.from("members").select("*").order("created_at", { ascending: false }),
    ]);
    setBranches(bRes.data || []);
    setMembers(mRes.data || []);
    setLoading(false);
  }

  useEffect(() => {
    setTodayStr(new Date().toISOString().slice(0, 10));
    loadData();
  }, []);

  const branchMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => {
      map[b.id] = b.branch_name.replace("Fitness Plus Gym - ", "");
    });
    return map;
  }, [branches]);

  const enriched = useMemo(() => {
    const todayMs = todayStr ? new Date(todayStr).getTime() : 0;
    return members.map((m) => {
      const endMs = m.end_date ? new Date(m.end_date).getTime() : 0;
      const diffDays = todayMs
        ? Math.ceil((endMs - todayMs) / (1000 * 60 * 60 * 24))
        : 0;
      const due = Math.max(
        0,
        Number(m.plan_amount || 0) - Number(m.amount_paid || 0)
      );
      const status =
        diffDays < 0 ? "expired" : diffDays <= 7 ? "expiring" : "active";
      return { ...m, diffDays, due, status };
    });
  }, [members, todayStr]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((m) => {
      const bMatch =
        selectedBranch === "all" ||
        String(m.branch_id) === String(selectedBranch);
      const sMatch =
        !q ||
        String(m.full_name || "").toLowerCase().includes(q) ||
        String(m.phone || "").includes(q);
      const fMatch =
        filter === "all"
          ? true
          : filter === "active"
          ? m.status === "active" || m.status === "expiring"
          : filter === "expiring"
          ? m.status === "expiring"
          : filter === "expired"
          ? m.status === "expired"
          : filter === "due"
          ? m.due > 0
          : true;
      return bMatch && sMatch && fMatch;
    });
  }, [enriched, selectedBranch, search, filter]);

  async function handleQuickRenew(m) {
    if (!confirm(`${m.full_name} ka plan 1 Month (₹1,200) se renew karna hai?`)) return;
    const now = new Date();
    const base = m.end_date && new Date(m.end_date) > now ? new Date(m.end_date) : now;
    const newEnd = new Date(base);
    newEnd.setMonth(newEnd.getMonth() + 1);
    const startStr = now.toISOString().slice(0, 10);
    const endStr = newEnd.toISOString().slice(0, 10);

    await supabase
      .from("members")
      .update({
        plan_name: "Monthly",
        plan_amount: 1200,
        amount_paid: 1200,
        start_date: startStr,
        end_date: endStr,
      })
      .eq("id", m.id);

    const invNo = `FPG-${Date.now().toString().slice(-6)}`;
    await supabase.from("invoices").insert([
      {
        invoice_no: invNo,
        member_id: m.id,
        branch_id: m.branch_id || null,
        plan_name: "Monthly Renewal",
        amount: 1200,
        paid: 1200,
        payment_mode: "Cash",
        issued_date: startStr,
      },
    ]);

    alert(`✅ Renewed till ${endStr}! Invoice ${invNo} Billing me ban gaya.`);
    loadData();
  }

  function openWhatsApp(m) {
    const digits = String(m.phone || "").replace(/\D/g, "");
    const clean = digits.length === 10 ? `91${digits}` : digits;
    const msg =
      m.due > 0
        ? `Hi ${m.full_name}, Fitness Plus Gym reminder: aapka ₹${m.due.toLocaleString("en-IN")} balance pending hai. Please clear kar dein! - Dev Nagar (+91 9205297568)`
        : `Hi ${m.full_name} 💪, aapka Fitness Plus Gym ka ${m.plan_name} plan ${m.end_date} tak valid hai. Stay fit! - Dev Nagar (+91 9205297568)`;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
              Members Directory
            </h1>
            <p className="text-xs text-slate-400">
              Smart Filters: Active, Expiring in 7 Days, Expired & Pending Dues
            </p>
          </div>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" /> + Add Member / Photo
          </Link>
        </div>

        {/* Search + Branch Filter */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-3">
          <div className="flex flex-col md:flex-row gap-3 justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by member name or phone..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Building2 className="w-4 h-4 text-amber-400 mr-1" />
              <button
                onClick={() => setSelectedBranch("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  selectedBranch === "all"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                All
              </button>
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBranch(String(b.id))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    String(selectedBranch) === String(b.id)
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {b.branch_name.replace("Fitness Plus Gym - ", "")}
                </button>
              ))}
            </div>
          </div>

          {/* Smart Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `All (${enriched.length})` },
              { id: "active", label: "Active" },
              { id: "expiring", label: "Expiring (7 Days)" },
              { id: "expired", label: "Expired" },
              { id: "due", label: "Pending Due" },
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setFilter(chip.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                  filter === chip.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* Members Cards */}
        {loading ? (
          <p className="text-center text-slate-500 text-sm py-8">Loading members...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-sm">
            Is filter me koi member nahi mila.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((m) => (
              <div
                key={m.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {m.photo_url ? (
                    <img
                      src={m.photo_url}
                      alt={m.full_name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-amber-400/60 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-slate-800 border border-amber-400/40 flex items-center justify-center text-amber-400 font-extrabold shrink-0">
                      {String(m.full_name || "M")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-white truncate">{m.full_name}</p>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          m.status === "expired"
                            ? "bg-rose-500/20 text-rose-400"
                            : m.status === "expiring"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-400"
                        }`}
                      >
                        {m.status === "expired"
                          ? "Expired"
                          : m.status === "expiring"
                          ? `${m.diffDays}d left`
                          : "Active"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      {m.phone} • {branchMap[m.branch_id] || "Kashna"} • {m.plan_name}
                    </p>
                    <p className="text-xs text-slate-400">
                      Valid till <strong className="text-slate-200">{m.end_date || "-"}</strong>
                      {m.due > 0 && (
                        <span className="text-rose-400 font-bold ml-2">
                          Due: ₹{m.due.toLocaleString("en-IN")}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    onClick={() => openWhatsApp(m)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </button>
                  <button
                    onClick={() => handleQuickRenew(m)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-xs font-bold flex items-center gap-1 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Renew
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProNav>
  );
}
