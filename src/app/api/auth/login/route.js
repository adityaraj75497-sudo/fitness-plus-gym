import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabaseAdmin";
import { createSessionToken, sessionCookieOptions } from "../../../../lib/session";

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    const u = String(username || "").trim().toLowerCase();
    const p = String(password || "");
    if (!u || !p) {
      return NextResponse.json({ error: "Username & password required" }, { status: 400 });
    }

    const db = getSupabaseAdmin();

    // 1. Super Owner check
    const ownerUser = process.env.OWNER_USERNAME || "admin";
    const ownerPass = process.env.OWNER_PASSWORD || "admin123";
    if (u === ownerUser && p === ownerPass) {
      const token = createSessionToken({ role: "owner", username: u, branch_id: null });
      const res = NextResponse.json({ role: "owner", username: u, branch_id: null });
      res.cookies.set({ ...sessionCookieOptions(), value: token });
      return res;
    }

    // 2. Branch Admin check
    const { data: branch } = await db
      .from("branches")
      .select("id, branch_name, admin_username, admin_password, phone, address")
      .eq("admin_username", u)
      .maybeSingle();

    if (branch && branch.admin_password === p) {
      const safeBranch = {
        id: branch.id,
        branch_name: branch.branch_name,
        phone: branch.phone,
        address: branch.address,
      };
      const token = createSessionToken({
        role: "branch_admin",
        username: u,
        branch_id: branch.id,
      });
      const res = NextResponse.json({
        role: "branch_admin",
        username: u,
        branch_id: branch.id,
        branch: safeBranch,
      });
      res.cookies.set({ ...sessionCookieOptions(), value: token });
      return res;
    }

    // 3. Member check
    const { data: member } = await db
      .from("members")
      .select("*")
      .eq("username", u)
      .maybeSingle();

    if (member && member.password === p) {
      const { password: _pw, ...safeMember } = member;
      const token = createSessionToken({
        role: "member",
        username: u,
        member_id: member.id,
        branch_id: member.branch_id,
      });
      const res = NextResponse.json({
        role: "member",
        username: u,
        member_id: member.id,
        branch_id: member.branch_id,
        member: safeMember,
      });
      res.cookies.set({ ...sessionCookieOptions(), value: token });
      return res;
    }

    return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Login failed" }, { status: 500 });
  }
}