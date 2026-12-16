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
    const logoUrl = window.location.origin + "/icon.png";
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${invoice.invoice_no || ""}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    @page { size: A4 portrait; margin: 12mm; }
    body { background: #fff; color: #0f172a; padding: 10px; }
    .card { max-width: 680px; margin: 0 auto; border: 2px solid #f59e0b; border-radius: 14px; overflow: hidden; }
    .header { background: #020617; color: #fff; padding: 24px; border-bottom: 4px solid #f59e0b; display: flex; align-items: center; gap: 16px; }
    .logo { width: 68px; height: 68px; border-radius: 50%; border: 2px solid #fbbf24; object-fit: cover; }
    .title { font-size: 24px; font-weight: 800; color: #fbbf24; letter-spacing: 0.5px; }
    .branch { font-size: 12px; color: #fde68a; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 600; margin-top: 2px; }
    .meta-info { font-size: 12px; color: #cbd5e1; margin-top: 8px; line-height: 1.6; }
    .body { padding: 24px; }
    .row-between { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 16px; }
    .label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px; }
    .inv-no { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 2px; }
    .badge { padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 800; border: 2px solid ${isPaid ? "#059669" : "#e11d48"}; color: ${isPaid ? "#047857" : "#be123c"}; background: ${isPaid ? "#ecfdf5" : "#fff1f2"}; }
    .grid { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #e2e8f0; margin-bottom: 20px; font-size: 14px; }
    thead { background: #0f172a; color: #fbbf24; font-size: 12px; text-transform: uppercase; }
    th, td { padding: 11px 16px; text-align: left; }
    th:last-child, td:last-child { text-align: right; }
    tbody tr { border-top: 1px solid #e2e8f0; }
    .paid-row { background: #ecfdf5; color: #047857; font-weight: 700; }
    .due-row { background: ${dueAmount > 0 ? "#fff1f2" : "#f8fafc"}; color: ${dueAmount > 0 ? "#be123c" : "#334155"}; font-weight: 700; }
    .footer { text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 14px; }
    .thanks { font-size: 14px; font-weight: 700; color: #0f172a; }
    .sub { font-size: 11px; color: #64748b; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <img src="${logoUrl}" class="logo" alt="Logo" />
      <div>
        <div class="title">FITNESS PLUS GYM</div>
        <div class="branch">${gymName}</div>
        <div class="meta-info">
          <div>📍 ${gymAddress}</div>
          <div>👤 Owner: <strong>${ownerName}</strong>  |  📞 <strong>+91 ${ownerPhone}</strong></div>
        </div>
      </div>
    </div>
    <div class="body">
      <div class="row-between">
        <div>
          <div class="label">Official Payment Receipt</div>
          <div class="inv-no">${invoice.invoice_no || "INV-" + invoice.id}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">Date: <strong>${invoice.issued_date || "-"}</strong></div>
        </div>
        <div class="badge">${isPaid ? "✓ PAID IN FULL" : "! BALANCE DUE"}</div>
      </div>
      <div class="grid">
        <div>
          <div class="label">Billed To</div>
          <div style="font-size:16px;font-weight:700;margin-top:2px;">${member?.full_name || "Gym Member"}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">Mobile: ${member?.phone || "-"}</div>
        </div>
        <div style="text-align:right;">
          <div class="label">Membership Validity</div>
          <div style="font-weight:600;margin-top:2px;">${member?.start_date || "-"} → ${member?.end_date || "-"}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">Payment Mode: <strong>${invoice.payment_mode || "Cash"}</strong></div>
        </div>
      </div>
      <table>
        <thead>
          <tr><th>Description</th><th>Amount</th></tr>
        </thead>
        <tbody>
          <tr><td>${invoice.plan_name || member?.plan_name || "Gym Membership"} Plan</td><td><strong>₹${planAmount.toLocaleString("en-IN")}</strong></td></tr>
          <tr class="paid-row"><td>Amount Paid</td><td>₹${paidAmount.toLocaleString("en-IN")}</td></tr>
          <tr class="due-row"><td>Balance Due</td><td>₹${dueAmount.toLocaleString("en-IN")}</td></tr>
        </tbody>
      </table>
      <div class="footer">
        <div class="thanks">🙏 Thank You for Visiting Fitness Plus Gym!</div>
        <div class="sub">Stay Strong, Stay Fit • Computer-generated receipt, no signature required.</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1000);
    }, 400);
  };

  const handleWhatsApp = () => {
    const rawPhone = String(member?.phone || "").replace(/\D/g, "");
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const origin = window.location.origin;
    const receiptUrl = `${origin}/receipt/${encodeURIComponent(
      invoice.invoice_no || invoice.id
    )}`;

    const msg =
      `*FITNESS PLUS GYM* - Official Payment Receipt\n\n` +
      `Hi *${member?.full_name || "Member"}*,\n` +
      `Thank you for joining Fitness Plus Gym!\n\n` +
      `*Invoice No:* ${invoice.invoice_no || "-"}\n` +
      `*Branch:* ${gymName}\n` +
      `*Plan:* ${invoice.plan_name || member?.plan_name || "-"}\n` +
      `*Total Amount:* Rs.${planAmount.toLocaleString("en-IN")}\n` +
      `*Amount Paid:* Rs.${paidAmount.toLocaleString("en-IN")}\n` +
      `${dueAmount > 0 ? `*Balance Due:* Rs.${dueAmount.toLocaleString("en-IN")}\n` : ""}` +
      `*Valid Till:* ${member?.end_date || "-"}\n\n` +
      `*Download / View PDF Receipt:*\n${receiptUrl}\n\n` +
      `*Track your membership:*\n${origin}\n` +
      `*Login ID:* ${member?.username || "-"}\n` +
      `*Password:* ${member?.password || "123"}\n\n` +
      `*Owner:* ${ownerName} | +91 ${ownerPhone}\n` +
      `_Thanks for visiting Fitness Plus Gym!_`;

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  };

  const wrapperClass = isStandalone
    ? "min-h-screen bg-slate-950 py-6 px-3 flex items-center justify-center"
    : "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto";

  return (
    <div className={wrapperClass}>
      <div className="w-full max-w-xl bg-white text-slate-900 rounded-2xl shadow-2xl overflow-hidden border-2 border-amber-500/70">
        {/* Luxury Dark Navy & Gold Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white p-6 border-b-4 border-amber-500 relative">
          {!isStandalone && onClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-amber-300"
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
          <div className="flex flex-wrap gap-3 pt-2">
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