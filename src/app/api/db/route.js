import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabaseAdmin";
import { getSession } from "../../../lib/session";

const OWNER_ONLY_TABLES = ["expenses", "staff"];
const ALLOWED_TABLES = ["branches", "members", "invoices", "attendance", "progress_logs", "plan_prices", "expenses", "enquiries", "staff"];

export async function POST(req) {
  try {
    const session = await getSession();
    const { table, action, data, filters = [], orders = [], singleMode = null } = await req.json();

    if (!ALLOWED_TABLES.includes(table)) {
      return NextResponse.json({ error: { message: "Invalid table" }, data: null }, { status: 400 });
    }

    // Allow only non-sensitive branch info for /qr public page
    const isPublicBranchRead = action === "select" && table === "branches" && !session;
    if (!session && !isPublicBranchRead) {
      return NextResponse.json({ error: { message: "Unauthorized" }, data: null }, { status: 401 });
    }

    if (session && session.role !== "owner" && OWNER_ONLY_TABLES.includes(table)) {
      return NextResponse.json({ error: { message: "Owner only" }, data: null }, { status: 403 });
    }

    const db = getSupabaseAdmin();
    let q;

    if (action === "select") {
      const cols = table === "branches" && (!session || session.role !== "owner")
        ? "id, branch_name, phone, address, created_at"
        : "*";
      q = db.from(table).select(cols);

      if (session?.role === "branch_admin" && session.branch_id && table !== "branches" && table !== "progress_logs") {
        q = q.eq("branch_id", session.branch_id);
      }
      if (session?.role === "member") {
        if (table === "members") q = q.eq("id", session.member_id);
        else if (["invoices", "attendance", "progress_logs"].includes(table)) q = q.eq("member_id", session.member_id);
        else if (table !== "branches" && table !== "plan_prices") {
          return NextResponse.json({ data: singleMode ? null : [], error: null });
        }
      }
      for (const f of filters) {
        if (f.op === "eq") q = q.eq(f.col, f.val);
        else if (f.op === "neq") q = q.neq(f.col, f.val);
      }
      for (const o of orders) {
        q = q.order(o.col, { ascending: o.ascending });
      }
      if (singleMode === "single") q = q.single();
      else if (singleMode === "maybeSingle") q = q.maybeSingle();

      const { data: rows, error } = await q;
      if (error) return NextResponse.json({ data: null, error: { message: error.message } }, { status: 500 });
      const strip = (r) => {
        if (!r || typeof r !== "object") return r;
        if (!session || session.role !== "owner") {
          const { password, admin_password, ...rest } = r;
          return rest;
        }
        return r;
      };
      return NextResponse.json({
        data: Array.isArray(rows) ? rows.map(strip) : strip(rows),
        error: null,
      });
    }

    if (!session || session.role === "member") {
      return NextResponse.json({ data: null, error: { message: "Forbidden" } }, { status: 403 });
    }

    if (action === "insert") {
      q = db.from(table).insert(data).select();
      if (singleMode === "single") q = q.single();
      else if (singleMode === "maybeSingle") q = q.maybeSingle();
      const { data: rows, error } = await q;
      return NextResponse.json({ data: rows, error: error ? { message: error.message } : null }, { status: error ? 500 : 200 });
    }
    if (action === "upsert") {
      q = db.from(table).upsert(data).select();
      const { data: rows, error } = await q;
      return NextResponse.json({ data: rows, error: error ? { message: error.message } : null }, { status: error ? 500 : 200 });
    }
    if (action === "update") {
      q = db.from(table).update(data);
      for (const f of filters) {
        if (f.op === "eq") q = q.eq(f.col, f.val);
      }
      q = q.select();
      if (singleMode === "single") q = q.single();
      const { data: rows, error } = await q;
      return NextResponse.json({ data: rows, error: error ? { message: error.message } : null }, { status: error ? 500 : 200 });
    }
    if (action === "delete") {
      q = db.from(table).delete();
      for (const f of filters) {
        if (f.op === "eq") q = q.eq(f.col, f.val);
      }
      const { error } = await q;
      return NextResponse.json({ data: null, error: error ? { message: error.message } : null }, { status: error ? 500 : 200 });
    }

    return NextResponse.json({ data: null, error: { message: "Invalid action" } }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ data: null, error: { message: err.message } }, { status: 500 });
  }
}
