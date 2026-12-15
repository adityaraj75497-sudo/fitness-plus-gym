"use client";
import { useEffect, useMemo, useState } from "react";
import {
  UserPlus,
  MessageCircle,
  CheckCircle2,
  Trash2,
  Building2,
  Phone,
  Calendar,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

const PLAN_DEFAULTS = {
  Monthly: { months: 1, amount: 1200 },
  Quarterly: { months: 3, amount: 3200 },
  "Half-Yearly": { months: 6, amount: 5800 },
  Yearly: { months: 12, amount: 10500 },
};

export default function EnquiriesPage() {
  const [branches, setBranches] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formBranchId, setFormBranchId] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [interestedPlan, setInterestedPlan] = useState("Monthly");
  const [source, setSource] = useState("Walk-in");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notes, setNotes] = useState("");

  async function loadData() {
    setLoading(true);
    const [bRes, eRes] = await Promise.all([
      supabase.from("branches").select("*").order("created_at", { ascending: true }),
      supabase.from("enquiries").select("*").order("created_at", { ascending: false }),
    ]);
    const bList = bRes.data || [];
    setBranches(bList);
    setEnquiries(eRes.data || []);
    if (bList.length > 0) setFormBranchId((prev) => prev || String(bList[0].id));
    setLoading(false);
  }

  useEffect(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    setFollowUpDate(`${yyyy}-${mm}-${dd}`);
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
    return enquiries.filter((item) => {
      const bMatch =
        selectedBranch === "all" ||
        String(item.branch_id) === String(selectedBranch);
      const sMatch = statusFilter === "all" || item.status === statusFilter;
      return bMatch && sMatch;
    });
  }, [enquiries, selectedBranch, statusFilter]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("enquiries").insert([
      {
        branch_id: formBranchId || null,
        full_name: fullName.trim(),
        phone: phone.trim(),
        interested_plan: interestedPlan,
        source,
        status: "New",
        follow_up_date: followUpDate || null,
        notes: notes.trim() || null,
      },
    ]);
    setSaving(false);
    if (error) {
      alert("Error: " + error.message);
      return;
    }
    setFullName("");
    setPhone("");
    setNotes("");
    loadData();
  }

  async function handleStatusChange(id, newStatus) {
    await supabase.from("enquiries").update({ status: newStatus }).eq("id", id);
    loadData();
  }

  async function handleConvertToMember(lead) {
    if (!confirm(`${lead.full_name} ko active Member me convert karna hai?`)) return;

    const now = new Date();
    const startDate = now.toISOString().slice(0, 10);
    const planInfo = PLAN_DEFAULTS[lead.interested_plan] || PLAN_DEFAULTS.Monthly;
    const end = new Date(now);
    end.setMonth(end.getMonth() + planInfo.months);
    const endDate = end.toISOString().slice(0, 10);

    const cleanPhone = String(lead.phone || "").replace(/\D/g, "");
    const firstWord = String(lead.full_name || "member")
      .trim()
      .toLowerCase()
      .split(/\s+/)[0]
      .replace(/[^a-z0-9]/g, "");
    const username = `${firstWord}${cleanPhone.slice(-4) || "123"}`;
    const password = cleanPhone.slice(-6) || "123456";

    const { error } = await supabase.from("members").insert([
      {
        full_name: lead.full_name,
        phone: lead.phone,
        username,
        password,
        plan_name: lead.interested_plan || "Monthly",
        plan_amount: planInfo.amount,
        amount_paid: 0,
        start_date: startDate,
        end_date: endDate,
        branch_id: lead.branch_id || null,
      },
    ]);

    if (error) {
      alert("Convert error: " + error.message);
      return;
    }

    await supabase
      .from("enquiries")
      .update({ status: "Converted" })
      .eq("id", lead.id);

    alert(
      `✅ ${lead.full_name} Member ban gaya!\nUsername: ${username}\nPassword: ${password}\nAb Members tab se payment collect karke invoice generate kar sakte ho.`
    );
    loadData();
  }

  async function handleDelete(id) {
    if (!confirm("Ye enquiry delete karni hai?")) return;
    await supabase.from("enquiries").delete().eq("id", id);
    loadData();
  }

  function openWhatsApp(lead) {
    const digits = String(lead.phone || "").replace(/\D/g, "");
    const clean = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hi ${lead.full_name} 💪, thanks for visiting Fitness Plus Gym! Aapne ${lead.interested_plan} plan ke baare me enquiry ki thi. Kab se start karna chahenge? - Dev Nagar (+91 9205297568)`;
    window.open(
      `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  return (
    <ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
            Enquiries & Walk-in Leads
          </h1>
          <p className="text-xs text-slate-400">
            Track visitors, follow up on WhatsApp & convert to Member in 1 click
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400" />
            <button
              onClick={() => setSelectedBranch("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                selectedBranch === "all"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              All Branches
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

          <div className="flex flex-wrap gap-1.5">
            {["all", "New", "Follow-up", "Converted", "Lost"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                  statusFilter === st
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                {st === "all" ? "All Status" : st}
              </button>
            ))}
          </div>
        </div>

        {/* Add New Enquiry Form */}
        <form
          onSubmit={handleAdd}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-4 h-4" /> Add Walk-in / Phone Enquiry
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
              placeholder="Visitor Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <input
              type="tel"
              required
              placeholder="Mobile Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <select
              value={interestedPlan}
              onChange={(e) => setInterestedPlan(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              {Object.keys(PLAN_DEFAULTS).map((p) => (
                <option key={p} value={p}>
                  {p} Plan
                </option>
              ))}
            </select>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            >
              <option value="Walk-in">Walk-in</option>
              <option value="Phone Call">Phone Call</option>
              <option value="Instagram">Instagram</option>
              <option value="Referral">Friend Referral</option>
            </select>
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Notes (e.g. Will join on 1st, asked for discount...)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold px-6 py-2 rounded-xl text-sm transition"
            >
              {saving ? "Saving..." : "Save Lead"}
            </button>
          </div>
        </form>

        {/* Leads List */}
        <div className="space-y-3">
          {loading ? (
            <p className="text-center text-slate-500 text-sm py-8">Loading leads...</p>
          ) : filtered.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-500 text-sm">
              Abhi koi enquiry record nahi hai.
            </div>
          ) : (
            filtered.map((lead) => (
              <div
                key={lead.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-white text-base">{lead.full_name}</h3>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 font-semibold">
                      {branchNameMap[lead.branch_id] || "General"}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {lead.source} • {lead.interested_plan}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-amber-400" /> {lead.phone}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" /> Follow-up:{" "}
                      {lead.follow_up_date || "-"}
                    </span>
                  </div>
                  {lead.notes && <p className="text-xs text-slate-400">{lead.notes}</p>}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={lead.status}
                    onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                    className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    <option value="New">New</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Converted">Converted</option>
                    <option value="Lost">Lost</option>
                  </select>

                  <button
                    onClick={() => openWhatsApp(lead)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </button>

                  {lead.status !== "Converted" && (
                    <button
                      onClick={() => handleConvertToMember(lead)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Convert
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(lead.id)}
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