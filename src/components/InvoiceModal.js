"use client";
import React from "react";
import { X, Printer, Share2, CheckCircle2, AlertCircle, Phone, MapPin, User } from "lucide-react";

export default function InvoiceReceiptModal({
  invoice,
  member,
  branch,
  onClose,
  isStandalone = false,
}) {
  if (!invoice) return null;

  const gymName = branch?.branch_name || "FITNESS PLUS GYM";
  const gymAddress = branch?.address || "Kashna, Greater Noida, Uttar Pradesh";
  const ownerName = "Dev Nagar";
  const ownerPhone = branch?.phone || "9205297568";

  const planAmount = Number(invoice.amount ?? member?.plan_amount ?? 0);
  const paidAmount = Number(invoice.paid ?? member?.amount_paid ?? 0);
  const dueAmount = Math.max(0, planAmount - paidAmount);
  const isPaid = dueAmount <= 0;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    const rawPhone = String(member?.phone || "").replace(/\D/g, "");
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const receiptUrl = `${window.location.origin}/receipt/${encodeURIComponent(
      invoice.invoice_no || invoice.id
    )}`;

    const msg =
      `🏋️ *FITNESS PLUS GYM* — Official Payment Receipt\n\n` +
      `Hi *${member?.full_name || "Member"}*,\n` +
      `Thank you for your payment!\n\n` +
      `📄 *Invoice No:* ${invoice.invoice_no || "-"}\n` +
      `🏢 *Branch:* ${gymName}\n` +
      `💪 *Plan:* ${invoice.plan_name || member?.plan_name || "-"}\n` +
      `💰 *Total Amount:* ₹${planAmount.toLocaleString("en-IN")}\n` +
      `✅ *Amount Paid:* ₹${paidAmount.toLocaleString("en-IN")}\n` +
      `${dueAmount > 0 ? `⚠️ *Balance Due:* ₹${dueAmount.toLocaleString("en-IN")}\n` : ""}` +
      `📅 *Valid Till:* ${member?.end_date || "-"}\n\n` +
      `📥 *Download / View PDF Receipt:*\n${receiptUrl}\n\n` +
      `👤 *Owner:* ${ownerName} | 📞 +91 ${ownerPhone}\n` +
      `🙏 _Thanks for visiting Fitness Plus Gym!_`;

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const wrapperClass = isStandalone
    ? "min-h-screen bg-slate-950 py-6 px-3 flex items-center justify-center print:bg-white print:p-0"
    : "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto print:static print:bg-white print:p-0";

  return (
    <div className={wrapperClass}>
      <style>{"@media print{@page{size:A4 portrait;margin:10mm}html,body{height:auto!important;max-height:100vh!important;overflow:hidden!important;background:#fff!important;margin:0!important;padding:0!important;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}body *{visibility:hidden!important}#printable-invoice,#printable-invoice *{visibility:visible!important}#printable-invoice{position:fixed!important;top:0!important;left:0!important;width:100%!important;max-width:100%!important;margin:0!important;box-shadow:none!important;border-radius:0!important}#printable-invoice .no-print,#printable-invoice .no-print *{display:none!important;visibility:hidden!important}}"}</style><div id="printable-invoice" className="w-full max-w-xl bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden border-2 border-amber-500/70 print:shadow-none print:rounded-none print:border print:border-slate-300">
        {/* Luxury Dark Navy & Gold Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white p-6 border-b-4 border-amber-500 relative">
          {!isStandalone && onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-300 no-print"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-4">
            <img
              src="/icon.png"
              alt="Fitness Plus Gym Logo"
              className="w-16 h-16 rounded-full border-2 border-amber-400 object-cover bg-slate-900 shrink-0"
            />
            <div>
              <h2 className="text-2xl font-extrabold tracking-wide text-amber-400">
                FITNESS PLUS GYM
              </h2>
              <p className="text-xs uppercase tracking-widest text-amber-200/90 font-semibold">
                {gymName}
              </p>
              <div className="mt-2 space-y-0.5 text-xs text-slate-300">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{gymAddress}</span>
                </p>
                <p className="flex items-center gap-3 flex-wrap">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-amber-400" />
                    Owner: <strong className="text-white">{ownerName}</strong>
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    <strong className="text-white">+91 {ownerPhone}</strong>
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Invoice Meta & Status Badge */}
        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                Official Payment Receipt
              </p>
              <p className="text-lg font-bold text-slate-900">
                {invoice.invoice_no || `INV-${invoice.id}`}
              </p>
              <p className="text-xs text-slate-500">
                Date: <span className="font-medium text-slate-700">{invoice.issued_date || "-"}</span>
              </p>
            </div>

            <div
              className={`px-3.5 py-1.5 rounded-full border-2 text-xs font-extrabold tracking-wider flex items-center gap-1.5 ${
                isPaid
                  ? "border-emerald-600 text-emerald-700 bg-emerald-50"
                  : "border-rose-600 text-rose-700 bg-rose-50"
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> PAID IN FULL
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4" /> BALANCE DUE
                </>
              )}
            </div>
          </div>

          {/* Member Details */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-sm">
            <div>
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Billed To</p>
              <p className="font-bold text-slate-900 text-base">
                {member?.full_name || "Gym Member"}
              </p>
              <p className="text-xs text-slate-600">Mobile: {member?.phone || "-"}</p>
            </div>
            <div className="text-right">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Membership Validity</p>
              <p className="font-semibold text-slate-800">
                {member?.start_date || "-"} → {member?.end_date || "-"}
              </p>
              <p className="text-xs text-slate-600">
                Payment Mode: <span className="font-semibold">{invoice.payment_mode || "Cash"}</span>
              </p>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 text-amber-400 text-xs uppercase">
                <tr>
                  <th className="text-left py-2.5 px-4">Description</th>
                  <th className="text-right py-2.5 px-4">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-4 font-medium text-slate-800">
                    {invoice.plan_name || member?.plan_name || "Gym Membership"} Plan
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                    ₹{planAmount.toLocaleString("en-IN")}
                  </td>
                </tr>
                <tr className="bg-emerald-50/70">
                  <td className="py-2.5 px-4 font-semibold text-emerald-800">Amount Paid</td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-700">
                    ₹{paidAmount.toLocaleString("en-IN")}
                  </td>
                </tr>
                <tr className={dueAmount > 0 ? "bg-rose-50/70" : "bg-slate-50"}>
                  <td className="py-2.5 px-4 font-semibold text-slate-700">Balance Due</td>
                  <td
                    className={`py-2.5 px-4 text-right font-bold ${
                      dueAmount > 0 ? "text-rose-700" : "text-slate-700"
                    }`}
                  >
                    ₹{dueAmount.toLocaleString("en-IN")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Thank You Footer */}
          <div className="text-center pt-3 border-t border-dashed border-slate-300">
            <p className="text-sm font-bold text-slate-900">
              🙏 Thank You for Visiting Fitness Plus Gym!
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Stay Strong, Stay Fit • Computer-generated receipt, no signature required.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-2 no-print">
            <button
              onClick={handlePrint}
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Printer className="w-4 h-4" /> Print / Save PDF
            </button>
            <button
              onClick={handleWhatsApp}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Share2 className="w-4 h-4" /> WhatsApp PDF Link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
