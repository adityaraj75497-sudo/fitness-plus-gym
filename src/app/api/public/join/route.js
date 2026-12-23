import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";

export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("branches")
      .select("id, branch_name, phone, address")
      .order("created_at", { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ branches: data || [] });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const fullName = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();
    if (!fullName || !phone) {
      return NextResponse.json({ error: "Name and phone required" }, { status: 400 });
    }
    const db = getSupabaseAdmin();
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await db.from("enquiries").insert([
      {
        branch_id: body.branch_id || null,
        full_name: fullName,
        phone,
        interested_plan: String(body.interested_plan || "Monthly"),
        source: "Website / Instagram",
        status: "New",
        follow_up_date: today,
        notes: String(body.notes || "Booked Free Trial from /join page").trim(),
      },
    ]);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}