import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { getSession } from "../../../lib/session";

const OWNER_ONLY_TABLES = ["expenses", "staff"];
const ALLOWED_TABLES = ["branches", "members", "invoices", "attendance", "progress_logs", "plan_prices", "expenses", "enquiries", "staff"];

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { table, action, data, match, orderBy, ascending = false } = await req.json();
    if (!ALLOWED_TABLES.includes(table)) {
      return NextResponse.json({ error: "Invalid table" }, { status: 400 });
    }
    if (session.role !== "owner" && OWNER_ONLY_TABLES.includes(table)) {
      return NextResponse.json({ error: "Owner only" }, { status: 403 });
    }

    const db = getSupabaseAdmin();
    let q;

    if (action === "select") {
      const cols = table === "branches" && session.role !== "owner"
        ? "id, branch_name, phone, address, created_at"
        : "*";
      q = db.from(table).select(cols);
      if (session.role === "branch_admin" && session.branch_id && table !== "branches") {
        q = q.eq("branch_id", session.branch_id);
      }
      if (session.role === "member") {
        if (table === "members") q = q.eq("id", session.member_id);
        else if (["invoices", "attendance", "progress_logs"].includes(table)) q = q.eq("member_id", session.member_id);
        else if (table !== "branches" && table !== "plan_prices") return NextResponse.json({ data: [] });
      }
      if (match) Object.entries(match).forEach(([k, v]) => { q = q.eq(k, v); });
      if (orderBy) q = q.order(orderBy, { ascending });
      const { data: rows, error } = await q;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      const safeRows = (rows || []).map((r) => {
        if (session.role !== "owner") { const { password, admin_password, ...rest } = r; return rest; }
        return r;
      });
      return NextResponse.json({ data: safeRows });
    }

    if (session.role === "member") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "insert") {
      const { data: rows, error } = await db.from(table).insert(data).select();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data: rows });
    }
    if (action === "update" && match) {
      q = db.from(table).update(data);
      Object.entries(match).forEach(([k, v]) => { q = q.eq(k, v); });
      const { data: rows, error } = await q.select();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data: rows });
    }
    if (action === "delete" && match) {
      q = db.from(table).delete();
      Object.entries(match).forEach(([k, v]) => { q = q.eq(k, v); });
      const { error } = await q;
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
