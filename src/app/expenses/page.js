"use client";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  TrendingUp,
  TrendingDown,
  Wallet,
  Plus,
  Trash2,
  Download,
  Building2,
  Calendar,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

const CATEGORIES = [
  "Rent",
  "Electricity",
  "Trainer Salary",
  "Equipment",
  "Maintenance",
  "Marketing",
  "Other",
];

function OwnerGuard({ children }) { const [ok, setOk] = useState(null); useEffect(() => { setOk(localStorage.getItem("fp_role") === "owner"); }, []); if (ok === null) return null; if (!ok) return (<div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center"><h1 className="text-2xl font-extrabold text-amber-400">🔒 Owner Only</h1><p className="text-slate-400 text-sm mt-2">Earnings & Profit sirf Super Owner login pe accessible hain.</p><a href="/" className="mt-5 px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm">Back to Dashboard</a></div>); return children; }
/* OWNER_LOCK_CHECK */
export default function ExpensesProfitPage() {
  const [branches, setBranches] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [members, setMembers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedBranch, setSelectedBranch] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [showAllTime, setShowAllTime] = useState(false);

  // Add Expense Form State
  const [formBranchId, setFormBranchId] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Rent");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [expenseDate, setExpenseDate] = useState("");
  const [notes, setNotes] = useState("");

  async function loadAllData() {
    setLoading(true);
    const [bRes, iRes, mRes, eRes] = await Promise.all([
      supabase.from("branches").select("*").order("id", { ascending: true }),
      supabase.from("invoices").select("*"),
      supabase.from("members").select("id, branch_id"),
      supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
    ]);

    const bList = bRes.data || [];
    setBranches(bList);
    setInvoices(iRes.data || []);
    setMembers(mRes.data || []);
    setExpenses(eRes.data || []);
    if (bList.length > 0) {
      setFormBranchId((prev) => prev || String(bList[0].id));
    }
    setLoading(false);
  }

  useEffect(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    setSelectedMonth(`${yyyy}-${mm}`);
    setExpenseDate(`${yyyy}-${mm}-${dd}`);
    loadAllData();
  }, []);

  const memberBranchMap = useMemo(() => {
    const map = {};
    members.forEach((m) => {
      map[m.id] = m.branch_id;
    });
    return map;
  }, [members]);

  const branchNameMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => {
      map[b.id] = b.branch_name;
    });
    return map;
  }, [branches]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const bId = inv.branch_id || memberBranchMap[inv.member_id];
      const matchBranch =
        selectedBranch === "all" || String(bId) === String(selectedBranch);
      const matchMonth =
        showAllTime ||
        !selectedMonth ||
        String(inv.issued_date || "").startsWith(selectedMonth);
      return matchBranch && matchMonth;
    });
  }, [invoices, memberBranchMap, selectedBranch, selectedMonth, showAllTime]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      const matchBranch =
        selectedBranch === "all" ||
        String(exp.branch_id) === String(selectedBranch);
      const matchMonth =
        showAllTime ||
        !selectedMonth ||
        String(exp.expense_date || "").startsWith(selectedMonth);
      return matchBranch && matchMonth;
    });
  }, [expenses, selectedBranch, selectedMonth, showAllTime]);

  const totalRevenue = useMemo(
    () => filteredInvoices.reduce((sum, i) => sum + Number(i.paid || 0), 0),
    [filteredInvoices]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [filteredExpenses]
  );

  const netProfit = totalRevenue - totalExpenses;
  const profitMargin =
    totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  const branchSummary = useMemo(() => {
    return branches.map((b) => {
      const rev = invoices
        .filter((inv) => {
          const bId = inv.branch_id || memberBranchMap[inv.member_id];
          const matchMonth =
            showAllTime ||
            !selectedMonth ||
            String(inv.issued_date || "").startsWith(selectedMonth);
          return String(bId) === String(b.id) && matchMonth;
        })
        .reduce((s, i) => s + Number(i.paid || 0), 0);

      const exp = expenses
        .filter((e) => {
          const matchMonth =
            showAllTime ||
            !selectedMonth ||
            String(e.expense_date || "").startsWith(selectedMonth);
          return String(e.branch_id) === String(b.id) && matchMonth;
        })
        .reduce((s, e) => s + Number(e.amount || 0), 0);

      return {
        id: b.id,
        name: b.branch_name,
        revenue: rev,
        expenses: exp,
        profit: rev - exp,
      };
    });
  }, [branches, invoices, expenses, memberBranchMap, selectedMonth, showAllTime]);

  const categoryTotals = useMemo(() => {
    const map = {};
    filteredExpenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredExpenses]);

  async function handleAddExpense(e) {
    e.preventDefault();
    if (!title.trim() || !amount || Number(amount) <= 0) return;
    setSaving(true);
    const { error } = await supabase.from("expenses").insert([
      {
        branch_id: formBranchId || null,
        title: title.trim(),
        category,
        amount: Number(amount),
        payment_mode: paymentMode,
        expense_date: expenseDate,
        notes: notes.trim() || null,
      },
    ]);
    setSaving(false);
    if (error) {
      alert("Error saving expense: " + error.message);
      return;
    }
    setTitle("");
    setAmount("");
    setNotes("");
    loadAllData();
  }

  async function handleDeleteExpense(id) {
    if (!confirm("Ye expense delete karna hai?")) return;
    await supabase.from("expenses").delete().eq("id", id);
    loadAllData();
  }

  function handleExportCSV() {
    const header = ["Date", "Branch", "Title", "Category", "Mode", "Amount", "Notes"];
    const rows = filteredExpenses.map((e) => [
      e.expense_date || "",
      branchNameMap[e.branch_id] || "All",
      `"${String(e.title || "").replace(/"/g, '""')}"`,
      e.category || "",
      e.payment_mode || "",
      e.amount || 0,
      `"${String(e.notes || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fitness-plus-expenses-${showAllTime ? "all" : selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <OwnerGuard><ProNav>
    <div className="p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-400 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-2xl font-extrabold text-amber-400">
                Profit & Expense Tracker
              </h1>
              <p className="text-xs text-slate-400">
                Fitness Plus Gym • Branch-wise Revenue, Expenses & Net Profit
              </p>
            </div>
          </div>

          <button
            onClick={handleExportCSV}
            className="bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-sm font-semibold px-4 py-2 rounded-xl flex items-center gap-2 transition"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>

        {/* Filters: Branch + Month */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400 mr-1" />
            <button
              onClick={() => setSelectedBranch("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedBranch === "all"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              All Branches
            </button>
            {branches.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBranch(String(b.id))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  String(selectedBranch) === String(b.id)
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {b.branch_name.replace("Fitness Plus Gym - ", "")}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-400" />
            <input
              type="month"
              value={selectedMonth}
              disabled={showAllTime}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white disabled:opacity-40"
            />
            <button
              onClick={() => setShowAllTime((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                showAllTime
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-5">
            <div className="flex items-center justify-between text-emerald-400 text-xs font-bold uppercase">
              <span>Total Fee Collection</span>
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">
              ₹{totalRevenue.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {filteredInvoices.length} paid invoices
            </p>
          </div>

          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-5">
            <div className="flex items-center justify-between text-rose-400 text-xs font-bold uppercase">
              <span>Total Expenses</span>
              <TrendingDown className="w-5 h-5" />
            </div>
            <p className="text-3xl font-extrabold text-white mt-2">
              ₹{totalExpenses.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {filteredExpenses.length} expense entries
            </p>
          </div>

          <div
            className={`bg-slate-900 border rounded-2xl p-5 ${
              netProfit >= 0 ? "border-amber-500/50" : "border-rose-500/60"
            }`}
          >
            <div className="flex items-center justify-between text-amber-400 text-xs font-bold uppercase">
              <span>Net Profit / Loss</span>
              <Wallet className="w-5 h-5" />
            </div>
            <p
              className={`text-3xl font-extrabold mt-2 ${
                netProfit >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {netProfit >= 0 ? "+" : "-"}₹{Math.abs(netProfit).toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Profit Margin: <strong className="text-white">{profitMargin}%</strong>
            </p>
          </div>
        </div>

        {/* Branch-wise Comparison Table */}
        {selectedBranch === "all" && branchSummary.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800">
              <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider">
                Branch-wise Profit Summary
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="text-left py-3 px-4">Branch</th>
                    <th className="text-right py-3 px-4">Collection</th>
                    <th className="text-right py-3 px-4">Expenses</th>
                    <th className="text-right py-3 px-4">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {branchSummary.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-white">{b.name}</td>
                      <td className="py-3 px-4 text-right text-emerald-400 font-semibold">
                        ₹{b.revenue.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-right text-rose-400 font-semibold">
                        ₹{b.expenses.toLocaleString("en-IN")}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-extrabold ${
                          b.profit >= 0 ? "text-amber-400" : "text-rose-500"
                        }`}
                      >
                        ₹{b.profit.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Add Expense Form + Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleAddExpense}
            className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add New Expense
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Branch</label>
                <select
                  value={formBranchId}
                  onChange={(e) => setFormBranchId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.branch_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Expense Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Electricity Bill / Trainer Salary"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 15000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Notes (Optional)</label>
              <input
                type="text"
                placeholder="Any extra detail..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold py-2.5 rounded-xl transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Expense"}
            </button>
          </form>

          {/* Category Breakdown */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider">
              Category Breakdown
            </h2>
            {categoryTotals.length === 0 ? (
              <p className="text-xs text-slate-500">Is period me koi expense entry nahi hai.</p>
            ) : (
              <div className="space-y-3">
                {categoryTotals.map(([cat, val]) => {
                  const pct =
                    totalExpenses > 0 ? Math.round((val / totalExpenses) * 100) : 0;
                  return (
                    <div key={cat}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-200">{cat}</span>
                        <span className="text-amber-400 font-bold">
                          ₹{val.toLocaleString("en-IN")} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-500 h-full rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Expense History Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center">
            <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider">
              Expense History ({filteredExpenses.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-6 text-center text-slate-400 text-sm">Loading data...</div>
          ) : filteredExpenses.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">
              Abhi koi expense add nahi kiya gaya hai.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="text-left py-3 px-4">Date</th>
                    <th className="text-left py-3 px-4">Title</th>
                    <th className="text-left py-3 px-4">Branch</th>
                    <th className="text-left py-3 px-4">Category</th>
                    <th className="text-right py-3 px-4">Amount</th>
                    <th className="text-center py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {filteredExpenses.map((e) => (
                    <tr key={e.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-slate-400 text-xs">{e.expense_date}</td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-white">{e.title}</p>
                        {e.notes && <p className="text-xs text-slate-400">{e.notes}</p>}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300">
                        {(branchNameMap[e.branch_id] || "-").replace("Fitness Plus Gym - ", "")}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-slate-800 text-amber-300 text-xs font-semibold">
                          {e.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-rose-400">
                        ₹{Number(e.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleDeleteExpense(e.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
    </ProNav></OwnerGuard>
  );;
}