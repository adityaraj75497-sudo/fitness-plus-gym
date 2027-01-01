import { NextResponse } from "next/server";

function formatPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export async function POST(req) {
  try {
    const { full_name, phone, plan_name, end_date, username, password, invoice_no } = await req.json();
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!token || !phoneId || !phone) {
      return NextResponse.json({ ok: false, error: "WhatsApp keys missing" }, { status: 400 });
    }

    const res = await fetch(`https://graph.facebook.com/v25.0/${phoneId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: formatPhone(phone),
        type: "template",
        template: {
          name: "gym_we",
          language: { code: "en" },
          components: [
            {
              type: "body",
              parameters: [
                { type: "text", text: String(full_name || "Member") },
                { type: "text", text: String(plan_name || "Monthly") },
                { type: "text", text: String(end_date || "-") },
                { type: "text", text: String(username || "FP") },
                { type: "text", text: String(invoice_no || password || username || "INV") },
              ],
            },
            {
              type: "button",
              sub_type: "url",
              index: "0",
              parameters: [{ type: "text", text: String(invoice_no || password || username || "INV") }],
            },
          ],
        },
      }),
    });

    const data = await res.json();
    return NextResponse.json({ ok: res.ok, data });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
