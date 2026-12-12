import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function formatPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

function getISTDateString(addDays = 0) {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000 + addDays * 86400000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("secret") !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY
  );

  const today = getISTDateString(0);
  const in2Days = getISTDateString(2);

  const { data: members, error } = await supabase
    .from("members")
    .select("full_name, phone, plan_name, end_date, plan_amount, amount_paid")
    .gte("end_date", today)
    .lte("end_date", in2Days);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  for (const m of members || []) {
    if (!m.phone) continue;
    const dueAmt = Math.max(0, Number(m.plan_amount || 0) - Number(m.amount_paid || 0));
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: formatPhone(m.phone),
          type: "template",
          template: {
            name: "gym_due_reminder",
            language: { code: "en" },
            components: [
              {
                type: "body",
                parameters: [
                  { type: "text", text: m.full_name },
                  { type: "text", text: m.plan_name },
                  { type: "text", text: m.end_date },
                  { type: "text", text: dueAmt > 0 ? `Rs.${dueAmt}` : "Renewal Due" },
                ],
              },
            ],
          },
        }),
      }
    );
    if (res.ok) sent++;
  }

  return NextResponse.json({ ok: true, checkedWindow: `${today} to ${in2Days}`, matched: members?.length || 0, sent });
}