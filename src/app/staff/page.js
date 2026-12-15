"use client";
import { useEffect, useMemo, useState } from "react";
import {
  ShieldCheck,
  Plus,
  Trash2,
  Wallet,
  Building2,
  Phone,
  Clock,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

export default function StaffPage() {
  const [branches, setBranches] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formBranchId, setFormBranchId] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("Trainer");
  const [monthlySalary, setMonthlySalary] = useState("");
  const [shift, setShift] = useState("Morning + Evening");

  async function loadData() {
    setLoading(true);
    const [bRes, sRes] = await Promise.all([
      supabase.from("branches").select("*").order("created_at", { ascending: true }),
      supabase.from("staff").select("*").order("created_at", { ascending: false }),
    ]);
    const bList = bRes.data || [];
    setBranches(bList);
    setStaff(sRes.data || []);
    if (bList.length > 0) setFormBranchId((prev) => prev || String(bList[0].id));
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const branchNameMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => {
      map[b.id] = b.branch_name.replace("Fitness Plus Gym - ", "");
    });
    return map;
  }, [branches]);

  const filtered = useMemo(() => {
    return staff.filter(
      (s) =>
        selectedBranch === "all" ||
        String(s.branch_id) === String(selectedBranch)
    );
  }, [staff, selectedBranch]);

  const totalPayroll = useMemo(
    () =>
      filtered
        .filter((s) => s.status === "Active")
        .reduce((sum, s) => sum + Number(s.monthly_salary || 0), 0),
    [filtered]
  );

  async function handleAdd(e) {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("staff").insert([
      {
        branch_id: formBranchId || null,
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        role,
        monthly_salary: Number(monthlySalary || 0),
        shift,
        status: "Active",
      },
    ]);
    setSaving(false);
    if (error) {
      alert("Error: " + error.message);
      return;
    }
    setFullName("");
    setPhone("");
    setMonthlySalary("");
    loadData();
  }

  async function handlePaySalary(person) {
    const sal = Number(person.monthly_salary || 0);
    if (sal <= 0) {
      alert("Salary amount 0 hai.");
      return;
    }
    if (
      !confirm(
        `${person.full_name} ki ₹${sal.toLocaleString("en-IN")} salary Expenses me record karni hai?`
      )
    )
      return;

    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("expenses").insert([
      {
        branch_id: person.branch_id || null,
        title: `Salary - ${person.full_name} (${person.role})`,
        category: "Trainer Salary",
        amount: sal,
        payment_mode: "Cash",
        expense_date: today,
        notes: `Shift: ${person.shift || "-"}`,
      },
    ]);
    if (error) {
      alert("Error recording salary: " + error.message);
      return;
    }
    alert(`✅ ₹${sal.toLocaleString("en-IN")} salary Profit & Expenses me add ho gayi!`);
  }

  async function handleDelete(id) {
    if (!confirm("Ye staff record delete karna hai?")) return;
    await supabase.from("staff").delete().eq("id", id);
    loadData();
  }

  return (
    <ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
              Trainers & Staff
            </h1>
            <p className="text-xs text-slate-400">
              Manage branch staff, shifts & 1-click salary payout to Expenses
            </p>
          </div>
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl px-5 py-3 text-right">
            <p className="text-[11px] text-slate-400 uppercase font-semibold">
              Monthly Staff Payroll
            </p>
            <p className="text-xl font-extrabold text-amber-400">
              ₹{totalPayroll.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Branch Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <Building2 className="w-4 h-4 text-amber-400" />
          <button
            onClick={() => setSelectedBranch("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              selectedBranch === "all"
                ? "bg-amber-500 text-slate-950"
                : "bg-slate-900 border border-slate-800 text-slate-300"
            }`}
          >
            All Branches
          </button>
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBranch(String(b.id))}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
                String(selectedBranch) === String(b.id)
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300"
              }`}
            >
              {b.branch_name.replace("Fitness Plus Gym - ", "")}
            </button>
          ))}
        </div>

        {/* Add Staff Form */}
        <form
          onSubmit={handleAdd}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Trainer / Staff Member
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <select
              value={formBranchId}
              onChange={(e) => setFormBranchId(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.branch_name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Staff Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="tel"
              placeholder="Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              <option value="Trainer">Trainer</option>
              <option value="Head Trainer">Head Trainer</option>
              <option value="Receptionist">Receptionist</option>
              <option value="Branch Manager">Branch Manager</option>
              <option value="Housekeeping">Housekeeping</option>
            </select>
            <input
              type="number"
              required
              min="0"
              placeholder="Monthly Salary (₹)"
              value={monthlySalary}
              onChange={(e) => setMonthlySalary(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              placeholder="Shift (e.g. 6AM-11AM & 5PM-10PM)"
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-6 py-2.5 rounded-xl text-sm transition"
          >
            {saving ? "Saving..." : "Add Staff"}
          </button>
        </form>

        {/* Staff List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            <p className="text-slate-500 text-sm">Loading staff...</p>
          ) : filtered.length === 0 ? (
            <div className="md:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-sm">
              Abhi koi staff member add nahi kiya gaya hai.
            </div>
          ) : (
            filtered.map((p) => (
              <div
                key={p.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      <h3 className="font-bold text-white text-base">{p.full_name}</h3>
                    </div>
                    <p className="text-xs text-amber-300 font-semibold mt-0.5">
                      {p.role} • {branchNameMap[p.branch_id] || "All Branches"}
                    </p>
                    <div className="mt-2 space-y-1 text-xs text-slate-400">
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" /> {p.phone || "-"}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> {p.shift || "-"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Salary</p>
                    <p className="text-lg font-extrabold text-emerald-400">
                      ₹{Number(p.monthly_salary || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <button
                    onClick={() => handlePaySalary(p)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Wallet className="w-3.5 h-3.5" /> Pay Salary (Auto Expense)
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ProNav>
  );
}