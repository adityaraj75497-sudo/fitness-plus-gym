"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
import InvoiceReceiptModal from "../../../components/InvoiceModal";

export default function PublicReceiptPage() {
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [member, setMember] = useState(null);
  const [branch, setBranch] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadReceipt() {
      const pathPart = window.location.pathname.split("/receipt/")[1] || "";
      const decoded = decodeURIComponent(pathPart.replace(/\/$/, ""));
      setInvoiceNo(decoded);

      if (!decoded) {
        setLoading(false);
        return;
      }

      const { data: inv } = await supabase
        .from("invoices")
        .select("*")
        .eq("invoice_no", decoded)
        .maybeSingle();

      if (inv) {
        setInvoice(inv);
        if (inv.member_id) {
          const { data: mem } = await supabase
            .from("members")
            .select("*")
            .eq("id", inv.member_id)
            .maybeSingle();
          setMember(mem || null);

          const bId = inv.branch_id || mem?.branch_id;
          if (bId) {
            const { data: br } = await supabase
              .from("branches")
              .select("*")
              .eq("id", bId)
              .maybeSingle();
            setBranch(br || null);
          }
        }
      }
      setLoading(false);
    }
    loadReceipt();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-amber-400 flex items-center justify-center font-semibold">
        Loading Fitness Plus Gym Receipt...
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-amber-400">Receipt Not Found</h1>
        <p className="text-slate-400 mt-2 text-sm">
          Invoice <span className="text-white font-mono">{invoiceNo}</span> nahi mila.
        </p>
      </div>
    );
  }

  return (
    <InvoiceReceiptModal
      invoice={invoice}
      member={member}
      branch={branch}
      isStandalone={true}
    />
  );
}
