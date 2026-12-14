"use client";
import { useState, useEffect } from "react";
import { Printer, Phone, MapPin, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "../../../lib/supabase";

export default function PublicReceiptPage() {
  const [invoice, setInvoice] = useState(null);
  const [member, setMember] = useState(null);
  const [branch, setBranch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const invNo = decodeURIComponent(window.location.pathname.split("/").filter(Boolean).pop() || "");
    if (!invNo) { setLoading(false); return; }

    async function load() {
      const { data: inv } = await supabase.from("invoices").select("*").eq("invoice_no", invNo).maybeSingle();
      if (inv) {
        setInvoice(inv);
        const [mRes, bRes] = await Promise.all([
          inv.member_id ? supabase.from("members").select("*").eq("id", inv.member_id).maybeSingle() : Promise.resolve({ data: null }),
          inv.branch_id ? supabase.from("branches").select("*").eq("id", inv.branch_id).maybeSingle() : Promise.resolve({ data: null }),
        ]);
        setMember(mRes.data || null);
        setBranch(bRes.data || null);
      }
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm font-bold">Loading Official Receipt...</div>;
  }

  if (!invoice) {
    return <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center text-sm font-bold">Invoice not found.</div>;
  }

  const branchName = branch?.branch_name || "Fitness Plus Gym";
  const branchAddress = branch?.address || branchName;
  const total = Number(invoice.amount || 0);
  const paid = Number(invoice.paid || 0);
  const bal = Math.max(0, total - paid);

  return (
    <div className="min-h-screen gym-bg-dark flex flex-col items-center justify-center p-4 print:bg-white print:p-0">
      <div className="max-w-lg w-full mb-3 flex justify-end print:hidden">
        <button onClick={() => window.print()} className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg">
          <Printer className="w-4 h-4" /> Download / Print PDF
        </button>
      </div>

      <div id="printable-invoice" className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 text-slate-900 print:shadow-none print:border-0 print:rounded-none print:max-w-full">
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-5 border-b-4 border-amber-400">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/icon.png" alt="Fitness Plus Gym" className="w-14 h-14 rounded-full object-cover border-2 border-amber-400 shadow-lg bg-white shrink-0" />
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-wide text-amber-400 uppercase leading-tight">Fitness Plus Gym</h2>
                <p className="text-xs font-semibold text-slate-200">{branchName}</p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5"><MapPin className="w-3 h-3 text-amber-400 shrink-0" /> {branchAddress}</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-block px-2.5 py-0.5 bg-amber-400 text-slate-950 text-[10px] font-black uppercase rounded-full tracking-wider">Official Receipt</span>
              <div className="font-mono font-bold text-xs mt-1.5 text-white">{invoice.invoice_no}</div>
              <div className="text-[11px] text-slate-300">{invoice.issued_date}</div>
            </div>
          </div>
        </div>

        <div className="bg-amber-50 border-b border-amber-200 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-800">
          <div><span className="text-slate-500">Owner:</span> <b className="text-slate-900">Dev Nagar</b></div>
          <div className="flex items-center gap-1 font-bold text-slate-900"><Phone className="w-3.5 h-3.5 text-amber-600" /> +91 9205297568</div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400">Received From</div>
              <div className="font-extrabold text-sm text-slate-900">{member?.full_name || "Gym Member"}</div>
              <div className="text-xs text-slate-500">{member?.phone || ""}</div>
            </div>
            <div className="text-right">
              {bal === 0 ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-full text-[11px] font-extrabold"><CheckCircle2 className="w-3.5 h-3.5" /> PAID IN FULL</span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-100 text-rose-700 border border-rose-300 rounded-full text-[11px] font-extrabold"><AlertCircle className="w-3.5 h-3.5" /> DUE ₹{bal}</span>
              )}
              <div className="text-[11px] text-slate-500 mt-1">Mode: <b>{invoice.payment_mode}</b></div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-900 text-white">
                <tr>
                  <th className="text-left p-2.5 font-bold">Membership / Plan</th>
                  <th className="text-left p-2.5 font-bold">Valid Till</th>
                  <th className="text-right p-2.5 font-bold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-3 font-bold text-slate-900">{invoice.plan_name}</td>
                  <td className="p-3 text-slate-600">{member?.end_date || "-"}</td>
                  <td className="p-3 text-right font-bold text-slate-900">₹{total}</td>
                </tr>
              </tbody>
            </table>
            <div className="bg-slate-50 p-3.5 space-y-1.5 text-xs border-t border-slate-200">
              <div className="flex justify-between text-slate-600"><span>Total Plan Fee</span><span className="font-bold text-slate-900">₹{total}</span></div>
              <div className="flex justify-between text-emerald-700 font-bold"><span>Amount Paid</span><span>₹{paid}</span></div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 text-sm font-extrabold"><span>Balance Due</span><span className={bal > 0 ? "text-rose-600" : "text-emerald-700"}>₹{bal}</span></div>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 pt-2 border-t border-dashed border-slate-300">
            <div>
              <p className="text-xs font-extrabold text-indigo-700">Thank you for visiting Fitness Plus Gym! 💪</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Stay Fit, Stay Strong • Fees once paid are non-refundable.</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs font-extrabold text-slate-900">Dev Nagar</div>
              <div className="text-[10px] text-slate-500 border-t border-slate-300 pt-0.5 mt-1">Authorized Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
