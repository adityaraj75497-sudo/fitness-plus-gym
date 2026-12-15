"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Receipt,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Eye,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";
import InvoiceReceiptModal from "../../components/InvoiceModal";

export default function BillingProPage() {
  const [branches, setBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [tab, setTab] = useState("invoices");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    setLoading(true);
    const [bRes, mRes, iRes] = await Promise.all([
      supabase.from("branches").select("*"),
      supabase.from("members").select("*"),
      supabase.from("invoices").select("*").order("id", { ascending: false }),
    ]);
    setBranches(bRes.data || []);
    setMembers(mRes.data || []);
    setInvoices(iRes.data || []);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const memberMap = useMemo(() => {
    const map = {};
    members.forEach((m) => (map[m.id] = m));
    return map;
  }, [members]);

  const branchMap = useMemo(() => {
    const map = {};
    branches.forEach((b) => (map[b.id] = b));
    return map;
  }, [branches]);

  const dueMembers = useMemo(() => {
    return members
      .map((m) => ({
        ...m,
        due: Math.max(0, Number(m.plan_amount || 0) - Number(m.amount_paid || 0)),
      }))
      .filter((m) => m.due > 0)
      .sort((a, b) => b.due - a.due);
  }, [members]);

  async function handleClearDue(m) {
    if (
      !confirm(
        `${m.full_name} ka ₹${m.due.toLocaleString("en-IN")} balance collect karke receipt banani hai?`
      )
    )
      return;

    const today = new Date().toISOString().slice(0, 10);
    await supabase
      .from("members")
      .update({ amount_paid: Number(m.plan_amount || 0) })
      .eq("id", m.id);

    const invNo = `FPG-${Date.now().toString().slice(-6)}`;
    await supabase.from("invoices").insert([
      {
        invoice_no: invNo,
        member_id: m.id,
        branch_id: m.branch_id || null,
        plan_name: `${m.plan_name || "Membership"} (Balance Cleared)`,
        amount: m.due,
        paid: m.due,
        payment_mode: "Cash",
        issued_date: today,
      },
    ]);

    alert(`✅ Balance cleared & Invoice ${invNo} generated!`);
    loadData();
  }

  function askDueWhatsApp(m) {
    const digits = String(m.phone || "").replace(/\D/g, "");
    const clean = digits.length === 10 ? `91${digits}` : digits;
    const msg = `Hi ${m.full_name}, Fitness Plus Gym se reminder: aapka ₹${m.due.toLocaleString("en-IN")} balance due hai. Please clear kar dein. Thank you! - Dev Nagar (+91 9205297568)`;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, "_blank");
  }

  return (
    <ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
              Billing & Dues
            </h1>
            <p className="text-xs text-slate-400">
              Luxury PDF Invoices & 1-Click Pending Balance Recovery
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setTab("invoices")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                tab === "invoices"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-900 border border-slate-800 text-slate-300"
              }`}
            >
              <Receipt className="w-4 h-4" /> All Invoices ({invoices.length})
            </button>
            <button
              onClick={() => setTab("dues")}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 ${
                tab === "dues"
                  ? "bg-rose-600 text-white"
                  : "bg-slate-900 border border-slate-800 text-slate-300"
              }`}
            >
              <AlertTriangle className="w-4 h-4" /> Pending Dues ({dueMembers.length})
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-center text-slate-500 text-sm py-8">Loading billing...</p>
        ) : tab === "invoices" ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-950 text-slate-400 text-xs uppercase">
                  <tr>
                    <th className="text-left py-3 px-4">Invoice No</th>
                    <th className="text-left py-3 px-4">Member</th>
                    <th className="text-left py-3 px-4">Plan</th>
                    <th className="text-right py-3 px-4">Paid</th>
                    <th className="text-left py-3 px-4">Date</th>
                    <th className="text-center py-3 px-4">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {invoices.map((inv) => {
                    const mem = memberMap[inv.member_id];
                    return (
                      <tr key={inv.id} className="hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-xs text-amber-300 font-bold">
                          {inv.invoice_no || `INV-${inv.id}`}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          {mem?.full_name || "Member"}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-300">
                          {inv.plan_name || "-"}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-400">
                          ₹{Number(inv.paid || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400">
                          {inv.issued_date || "-"}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : dueMembers.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-emerald-400 font-semibold text-sm">
            Sab clear hai! Koi pending balance nahi bacha.
          </div>
        ) : (
          <div className="space-y-3">
            {dueMembers.map((m) => (
              <div
                key={m.id}
                className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-white">{m.full_name}</p>
                  <p className="text-xs text-slate-400">
                    {m.phone} • Plan: ₹{Number(m.plan_amount || 0).toLocaleString("en-IN")} | Paid: ₹
                    {Number(m.amount_paid || 0).toLocaleString("en-IN")}
                  </p>
                  <p className="text-sm font-extrabold text-rose-400 mt-0.5">
                    Pending Due: ₹{m.due.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => askDueWhatsApp(m)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Remind
                  </button>
                  <button
                    onClick={() => handleClearDue(m)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Collect & Clear
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceReceiptModal
          invoice={selectedInvoice}
          member={memberMap[selectedInvoice.member_id]}
          branch={
            branchMap[
              selectedInvoice.branch_id ||
                memberMap[selectedInvoice.member_id]?.branch_id
            ]
          }
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </ProNav>
  );
}