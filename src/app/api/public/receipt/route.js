import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const invoiceNo = String(searchParams.get("invoiceNo") || "").trim();
    if (!invoiceNo) {
      return NextResponse.json({ error: "Missing invoiceNo" }, { status: 400 });
    }
    const db = getSupabaseAdmin();
    const { data: inv } = await db
      .from("invoices")
      .select("id, invoice_no, member_id, branch_id, plan_name, amount, paid, payment_mode, issued_date")
      .eq("invoice_no", invoiceNo)
      .maybeSingle();

    if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let member = null;
    let branch = null;
    if (inv.member_id) {
      const { data: mem } = await db
        .from("members")
        .select("id, full_name, phone, plan_name, plan_amount, amount_paid, start_date, end_date, branch_id")
        .eq("id", inv.member_id)
        .maybeSingle();
      member = mem || null;
    }
    const bId = inv.branch_id || member?.branch_id;
    if (bId) {
      const { data: br } = await db
        .from("branches")
        .select("id, branch_name, phone, address")
        .eq("id", bId)
        .maybeSingle();
      branch = br || null;
    }
    return NextResponse.json({ invoice: inv, member, branch });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
