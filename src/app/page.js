"use client";
import { useState, useEffect } from "react";
import {
  Dumbbell, LogIn, LogOut, Users, CalendarCheck,
  FileText, BellRing, UserPlus, Printer, Send,
  TrendingUp, CheckCircle2, Pencil, Trash2, RefreshCw,
  Wallet, Camera, ImagePlus, Settings
} from "lucide-react";
import { supabase } from "../lib/supabase";

const DEFAULT_PLANS = [
  { plan_name: "Monthly", months: 1, amount: 1200 },
  { plan_name: "Quarterly", months: 3, amount: 3200 },
  { plan_name: "Half-Yearly", months: 6, amount: 5800 },
  { plan_name: "Yearly", months: 12, amount: 10500 },
];

function addMonths(dateStr, months) {
  const d = new Date(dateStr + "T00:00:00");
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function getDaysLeft(endDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(endDate + "T00:00:00");
  return Math.round((end - today) / (1000 * 60 * 60 * 24));
}

function calcBMI(weight, heightCm) {
  if (!weight || !heightCm) return 0;
  const h = Number(heightCm) / 100;
  return +(Number(weight) / (h * h)).toFixed(1);
}

function compressPhoto(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 240;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function MemberAvatar({ name, photoUrl, size = "w-11 h-11" }) {
  if (photoUrl) {
    return <img src={photoUrl} alt={name} className={`${size} rounded-full object-cover border-2 border-indigo-200 shrink-0`} />;
  }
  return (
    <div className={`${size} rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-sm`}>
      {(name || "M").charAt(0).toUpperCase()}
    </div>
  );
}

function WeightChart({ logs }) {
  if (!logs || logs.length < 2) {
    return (
      <div className="h-44 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed">
        Kam se kam 2 progress entries add karein graph dekhne ke liye.
      </div>
    );
  }
  const weights = logs.map((l) => Number(l.weight_kg));
  const minW = Math.min(...weights) - 2;
  const maxW = Math.max(...weights) + 2;
  const span = Math.max(1, maxW - minW);

  const pts = logs.map((l, i) => {
    const x = 35 + (i / (logs.length - 1)) * 430;
    const y = 145 - ((Number(l.weight_kg) - minW) / span) * 115;
    return { x, y, w: l.weight_kg, d: l.log_date };
  });
  const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox="0 0 500 175" className="w-full h-48 bg-slate-50 rounded-xl border">
        <polyline fill="none" stroke="#4f46e5" strokeWidth="3" points={poly} />
        {pts.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="5" fill="#4f46e5" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e293b">{p.w}kg</text>
            <text x={p.x} y={166} textAnchor="middle" fontSize="10" fill="#64748b">{p.d.slice(5)}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function HomePage() {
  const [todayStr, setTodayStr] = useState("2026-12-11");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [role, setRole] = useState(null);
  const [memberData, setMemberData] = useState(null);
  const [memberTab, setMemberTab] = useState("sub");
  const [memberInvoices, setMemberInvoices] = useState([]);
  const [memberAttendance, setMemberAttendance] = useState([]);

  const [adminTab, setAdminTab] = useState("members");
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [allMembers, setAllMembers] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
  const [todayCheckins, setTodayCheckins] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");

  const [editingMember, setEditingMember] = useState(null);
  const [renewMember, setRenewMember] = useState(null);
  const [renewForm, setRenewForm] = useState({ plan_name: "Monthly", plan_amount: 1200, amount_paid: 1200, payment_mode: "UPI" });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [progressLogs, setProgressLogs] = useState([]);
  const [progForm, setProgForm] = useState({
    log_date: "2026-12-11", weight_kg: "", chest_in: "", waist_in: "", arms_in: "", notes: ""
  });

  const [form, setForm] = useState({
    full_name: "", phone: "", username: "", password: "",
    plan_name: "Monthly", plan_amount: 1200, amount_paid: 1200, payment_mode: "UPI",
    start_date: "2026-12-11", height_cm: 170, weight_kg: 70, photo_url: ""
  });

  useEffect(() => {
    const d = new Date().toISOString().slice(0, 10);
    setTodayStr(d);
    setForm((f) => ({ ...f, start_date: d }));
    setProgForm((p) => ({ ...p, log_date: d }));
  }, []);

  async function loadProgress(memberId) {
    if (!memberId) return;
    setSelectedMemberId(memberId);
    const { data } = await supabase
      .from("progress_logs")
      .select("*")
      .eq("member_id", memberId)
      .order("log_date", { ascending: true });
    setProgressLogs(data || []);
  }

  async function loadAdminData() {
    const [mRes, iRes, aRes, pRes] = await Promise.all([
      supabase.from("members").select("*").order("created_at", { ascending: false }),
      supabase.from("invoices").select("*, members(full_name, phone)").order("issued_date", { ascending: false }),
      supabase.from("attendance").select("member_id").eq("check_in_date", todayStr),
      supabase.from("plan_prices").select("*").order("months", { ascending: true }),
    ]);
    const mList = mRes.data || [];
    setAllMembers(mList);
    setAllInvoices(iRes.data || []);
    setTodayCheckins((aRes.data || []).map((x) => x.member_id));
    if (pRes.data && pRes.data.length > 0) {
      setPlans(pRes.data);
      const firstPlan = pRes.data[0];
      setForm((f) => ({ ...f, plan_name: firstPlan.plan_name, plan_amount: firstPlan.amount, amount_paid: firstPlan.amount }));
    }
    if (mList.length > 0 && !selectedMemberId) {
      await loadProgress(mList[0].id);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const u = username.trim().toLowerCase();
    const p = password.trim();

    if (u === "admin" && p === "admin123") {
      await loadAdminData();
      setLoading(false);
      setRole("admin");
      return;
    }

    const { data, error: dbErr } = await supabase
      .from("members")
      .select("*")
      .eq("username", u)
      .eq("password", p)
      .maybeSingle();

    if (dbErr || !data) {
      setLoading(false);
      setError(dbErr ? dbErr.message : "wrong Username or Password!");
      return;
    }

    const [invRes, attRes] = await Promise.all([
      supabase.from("invoices").select("*").eq("member_id", data.id).order("issued_date", { ascending: false }),
      supabase.from("attendance").select("*").eq("member_id", data.id).order("check_in_time", { ascending: false }).limit(10),
    ]);

    setMemberData(data);
    setMemberInvoices(invRes.data || []);
    setMemberAttendance(attRes.data || []);
    await loadProgress(data.id);
    setLoading(false);
    setRole("member");
  }

  async function handlePhotoPick(e, target) {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressPhoto(file);
    if (target === "new") setForm((f) => ({ ...f, photo_url: dataUrl }));
    else if (target === "edit") setEditingMember((m) => ({ ...m, photo_url: dataUrl }));
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setStatusMsg("Saving...");
    const planObj = plans.find((p) => p.plan_name === form.plan_name) || plans[0];
    const finalFee = Number(form.plan_amount) || planObj.amount;
    const endDate = addMonths(form.start_date, planObj.months);

    const { data: newMember, error: mErr } = await supabase
      .from("members")
      .insert([{
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password.trim(),
        plan_name: planObj.plan_name,
        plan_amount: finalFee,
        amount_paid: Number(form.amount_paid) || 0,
        start_date: form.start_date,
        end_date: endDate,
        height_cm: Number(form.height_cm) || 170,
        photo_url: form.photo_url || null,
      }])
      .select()
      .single();

    if (mErr) {
      setStatusMsg("Error: " + mErr.message);
      return;
    }

    const invNo = "FPG-" + Date.now().toString().slice(-5);
    const { data: newInv } = await supabase
      .from("invoices")
      .insert([{
        invoice_no: invNo,
        member_id: newMember.id,
        plan_name: planObj.plan_name + " Plan",
        amount: finalFee,
        paid: Number(form.amount_paid) || 0,
        payment_mode: form.payment_mode,
        issued_date: form.start_date,
      }])
      .select("*, members(full_name, phone)")
      .single();

    if (form.weight_kg) {
      await supabase.from("progress_logs").insert([{
        member_id: newMember.id,
        log_date: form.start_date,
        weight_kg: Number(form.weight_kg),
        notes: "Starting weight",
      }]);
    }

    const defaultPlan = plans[0] || DEFAULT_PLANS[0];
    setForm({
      full_name: "", phone: "", username: "", password: "",
      plan_name: defaultPlan.plan_name, plan_amount: defaultPlan.amount, amount_paid: defaultPlan.amount,
      payment_mode: "UPI", start_date: todayStr, height_cm: 170, weight_kg: 70, photo_url: ""
    });
    setStatusMsg(`${newMember.full_name} added! Invoice ${invNo} ready.`);
    fetch("/api/whatsapp-welcome", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: newMember.full_name,
        phone: newMember.phone,
        plan_name: newMember.plan_name,
        end_date: newMember.end_date,
        username: newMember.username,
        password: newMember.password,
      }),
    }).catch(() => {});
    await loadAdminData();
    if (newInv) setSelectedInvoice(newInv);
  }

  async function handleSavePlanPrices(e) {
    e.preventDefault();
    setStatusMsg("Updating fees...");
    for (const p of plans) {
      await supabase
        .from("plan_prices")
        .upsert({ plan_name: p.plan_name, months: Number(p.months), amount: Number(p.amount) || 0 });
    }
    setStatusMsg("Plan fees updated successfully!");
    await loadAdminData();
  }

  async function handleClearBalance(member) {
    await supabase.from("members").update({ amount_paid: member.plan_amount }).eq("id", member.id);
    const latestInv = allInvoices.find((i) => i.member_id === member.id && i.paid < i.amount);
    if (latestInv) {
      await supabase.from("invoices").update({ paid: latestInv.amount }).eq("id", latestInv.id);
    }
    setStatusMsg(`${member.full_name} ka pending balance clear ho gaya!`);
    await loadAdminData();
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (!editingMember) return;
    const { error: uErr } = await supabase
      .from("members")
      .update({
        full_name: editingMember.full_name.trim(),
        phone: editingMember.phone.trim(),
        username: editingMember.username.trim().toLowerCase(),
        password: editingMember.password.trim(),
        plan_name: editingMember.plan_name,
        plan_amount: Number(editingMember.plan_amount) || 0,
        amount_paid: Number(editingMember.amount_paid) || 0,
        end_date: editingMember.end_date,
        height_cm: Number(editingMember.height_cm) || 170,
        photo_url: editingMember.photo_url || null,
      })
      .eq("id", editingMember.id);

    if (uErr) {
      setStatusMsg("Edit Error: " + uErr.message);
      return;
    }
    setEditingMember(null);
    setStatusMsg("Member details & photo updated!");
    await loadAdminData();
  }

  async function handleRenewSubmit(e) {
    e.preventDefault();
    if (!renewMember) return;
    const planObj = plans.find((p) => p.plan_name === renewForm.plan_name) || plans[0];
    const finalFee = Number(renewForm.plan_amount) || planObj.amount;
    const baseDate = getDaysLeft(renewMember.end_date) > 0 ? renewMember.end_date : todayStr;
    const newEnd = addMonths(baseDate, planObj.months);

    await supabase.from("members").update({
      plan_name: planObj.plan_name,
      plan_amount: finalFee,
      amount_paid: Number(renewForm.amount_paid) || 0,
      start_date: todayStr,
      end_date: newEnd,
    }).eq("id", renewMember.id);

    const invNo = "FPG-" + Date.now().toString().slice(-5);
    const { data: newInv } = await supabase
      .from("invoices")
      .insert([{
        invoice_no: invNo,
        member_id: renewMember.id,
        plan_name: planObj.plan_name + " Plan (Renewal)",
        amount: finalFee,
        paid: Number(renewForm.amount_paid) || 0,
        payment_mode: renewForm.payment_mode,
        issued_date: todayStr,
      }])
      .select("*, members(full_name, phone)")
      .single();

    setRenewMember(null);
    setStatusMsg(`${renewMember.full_name} renewed till ${newEnd}!`);
    await loadAdminData();
    if (newInv) setSelectedInvoice(newInv);
  }

  async function handleDeleteMember(id) {
    await supabase.from("members").delete().eq("id", id);
    setConfirmDeleteId(null);
    setStatusMsg("Member deleted.");
    await loadAdminData();
  }

  async function handleCheckIn(memberId) {
    if (todayCheckins.includes(memberId)) return;
    await supabase.from("attendance").insert([{ member_id: memberId, check_in_date: todayStr }]);
    if (role === "admin") {
      setTodayCheckins([...todayCheckins, memberId]);
    } else if (memberData) {
      const { data } = await supabase
        .from("attendance")
        .select("*")
        .eq("member_id", memberData.id)
        .order("check_in_time", { ascending: false })
        .limit(10);
      setMemberAttendance(data || []);
    }
  }

  async function handleAddProgress(e) {
    e.preventDefault();
    const targetId = role === "member" ? memberData.id : selectedMemberId;
    if (!targetId || !progForm.weight_kg) return;
    await supabase.from("progress_logs").insert([{
      member_id: targetId,
      log_date: progForm.log_date,
      weight_kg: Number(progForm.weight_kg),
      chest_in: progForm.chest_in ? Number(progForm.chest_in) : null,
      waist_in: progForm.waist_in ? Number(progForm.waist_in) : null,
      arms_in: progForm.arms_in ? Number(progForm.arms_in) : null,
      notes: progForm.notes.trim() || "Progress log",
    }]);
    setProgForm({ log_date: todayStr, weight_kg: "", chest_in: "", waist_in: "", arms_in: "", notes: "" });
    await loadProgress(targetId);
  }

  function sendWhatsApp(phone, text) {
    const clean = (phone || "").replace(/\D/g, "");
    const num = clean.length === 10 ? "91" + clean : clean;
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, "_blank");
  }

  function handleLogout() {
    setRole(null);
    setMemberData(null);
    setSelectedInvoice(null);
    setEditingMember(null);
    setRenewMember(null);
    setUsername("");
    setPassword("");
    setError("");
  }

  function renderProgressSection(activeMember) {
    const latest = progressLogs[progressLogs.length - 1];
    const bmi = latest ? calcBMI(latest.weight_kg, activeMember?.height_cm || 170) : 0;
    const bmiTag = !bmi ? "—" : bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : "Overweight";

    return (
      <div className="space-y-5">
        {role === "admin" && (
          <div className="bg-white p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-700">Select Member:</span>
            <select value={selectedMemberId} onChange={(e) => loadProgress(e.target.value)} className="px-3 py-2 border rounded-xl text-sm font-semibold bg-white min-w-[220px]">
              {allMembers.map((m) => <option key={m.id} value={m.id}>{m.full_name} (@{m.username})</option>)}
            </select>
          </div>
        )}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white p-4 rounded-2xl border text-slate-900">
            <div className="text-xs text-slate-500">Current Weight</div>
            <div className="text-xl font-extrabold">{latest ? `${latest.weight_kg} kg` : "—"}</div>
          </div>
          <div className="bg-white p-4 rounded-2xl border text-slate-900">
            <div className="text-xs text-slate-500">BMI ({activeMember?.height_cm || 170} cm)</div>
            <div className="text-xl font-extrabold text-indigo-700">{bmi || "—"} <span className="text-xs font-semibold">{bmiTag}</span></div>
          </div>
          <div className="bg-white p-4 rounded-2xl border text-slate-900">
            <div className="text-xs text-slate-500">Total Logs</div>
            <div className="text-xl font-extrabold">{progressLogs.length}</div>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border text-slate-900">
          <h3 className="font-bold text-sm mb-3">Weight Progress Graph</h3>
          <WeightChart logs={progressLogs} />
        </div>
        <form onSubmit={handleAddProgress} className="bg-white p-5 rounded-2xl border text-slate-900 space-y-3">
          <div className="font-bold text-sm text-indigo-700">+ Log New Progress</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
            <input type="date" required value={progForm.log_date} onChange={(e) => setProgForm({ ...progForm, log_date: e.target.value })} className="px-3 py-2 border rounded-xl" />
            <input type="number" step="0.1" required placeholder="Weight (kg) *" value={progForm.weight_kg} onChange={(e) => setProgForm({ ...progForm, weight_kg: e.target.value })} className="px-3 py-2 border rounded-xl" />
            <input type="number" step="0.1" placeholder="Chest (in)" value={progForm.chest_in} onChange={(e) => setProgForm({ ...progForm, chest_in: e.target.value })} className="px-3 py-2 border rounded-xl" />
            <input type="number" step="0.1" placeholder="Waist (in)" value={progForm.waist_in} onChange={(e) => setProgForm({ ...progForm, waist_in: e.target.value })} className="px-3 py-2 border rounded-xl" />
            <input type="number" step="0.1" placeholder="Arms (in)" value={progForm.arms_in} onChange={(e) => setProgForm({ ...progForm, arms_in: e.target.value })} className="px-3 py-2 border rounded-xl" />
            <input placeholder="Notes" value={progForm.notes} onChange={(e) => setProgForm({ ...progForm, notes: e.target.value })} className="px-3 py-2 border rounded-xl" />
          </div>
          <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">Save Progress Entry</button>
        </form>
      </div>
    );
  }

  const InvoiceModal = selectedInvoice ? (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-900">
        <div className="flex justify-between items-start border-b pb-4 mb-4">
          <div>
            <h2 className="text-lg font-extrabold text-indigo-700">Fitness Plus Gym</h2>
            <p className="text-xs text-slate-500">Official Payment Receipt</p>
          </div>
          <div className="text-right text-xs">
            <div className="font-mono font-bold">{selectedInvoice.invoice_no}</div>
            <div className="text-slate-500">{selectedInvoice.issued_date}</div>
          </div>
        </div>
        <div className="space-y-2 text-sm mb-5">
          <div className="flex justify-between"><span className="text-slate-500">Member:</span><strong>{selectedInvoice.members?.full_name || memberData?.full_name}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Plan:</span><strong>{selectedInvoice.plan_name}</strong></div>
          <div className="flex justify-between"><span className="text-slate-500">Mode:</span><strong>{selectedInvoice.payment_mode}</strong></div>
          <div className="flex justify-between border-t pt-2"><span className="text-slate-500">Total Fee:</span><strong>₹{selectedInvoice.amount}</strong></div>
          <div className="flex justify-between text-emerald-700"><span>Paid:</span><strong>₹{selectedInvoice.paid}</strong></div>
          <div className="flex justify-between text-rose-600"><span>Balance Due:</span><strong>₹{Math.max(0, selectedInvoice.amount - selectedInvoice.paid)}</strong></div>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          <button onClick={() => window.print()} className="px-3 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"><Printer className="w-3.5 h-3.5" /> Print / PDF</button>
          <button
            onClick={() => sendWhatsApp(
              selectedInvoice.members?.phone || memberData?.phone || "",
              `Fitness Plus Gym Receipt (${selectedInvoice.invoice_no})\nMember: ${selectedInvoice.members?.full_name || memberData?.full_name}\nPlan: ${selectedInvoice.plan_name}\nPaid: ₹${selectedInvoice.paid} | Due: ₹${Math.max(0, selectedInvoice.amount - selectedInvoice.paid)}`
            )}
            className="px-3 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" /> WhatsApp
          </button>
          <button onClick={() => setSelectedInvoice(null)} className="px-3 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold">Close</button>
        </div>
      </div>
    </div>
  ) : null;

  const EditModal = editingMember ? (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <form onSubmit={handleSaveEdit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-900 space-y-3 my-8">
        <h2 className="text-base font-bold text-indigo-700">Edit Member Details & Photo</h2>
        <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl border">
          <MemberAvatar name={editingMember.full_name} photoUrl={editingMember.photo_url} size="w-14 h-14" />
          <div className="flex flex-wrap gap-2">
            <label className="cursor-pointer px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" /> Camera
              <input type="file" accept="image/*" capture="user" onChange={(e) => handlePhotoPick(e, "edit")} className="hidden" />
            </label>
            <label className="cursor-pointer px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
              <ImagePlus className="w-3.5 h-3.5" /> Gallery
              <input type="file" accept="image/*" onChange={(e) => handlePhotoPick(e, "edit")} className="hidden" />
            </label>
          </div>
        </div>
        <input required value={editingMember.full_name} onChange={(e) => setEditingMember({ ...editingMember, full_name: e.target.value })} placeholder="Full Name" className="w-full px-3 py-2 border rounded-xl text-sm" />
        <input required value={editingMember.phone} onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 border rounded-xl text-sm" />
        <div className="grid grid-cols-2 gap-2">
          <input required value={editingMember.username} onChange={(e) => setEditingMember({ ...editingMember, username: e.target.value })} placeholder="Login ID" className="px-3 py-2 border rounded-xl text-sm" />
          <input required value={editingMember.password} onChange={(e) => setEditingMember({ ...editingMember, password: e.target.value })} placeholder="Password" className="px-3 py-2 border rounded-xl text-sm" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] text-slate-500">Plan</label>
            <select value={editingMember.plan_name} onChange={(e) => setEditingMember({ ...editingMember, plan_name: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-xs bg-white">
              {plans.map((p) => <option key={p.plan_name} value={p.plan_name}>{p.plan_name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Total Fee (₹)</label>
            <input type="number" value={editingMember.plan_amount} onChange={(e) => setEditingMember({ ...editingMember, plan_amount: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-xs" />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Paid (₹)</label>
            <input type="number" value={editingMember.amount_paid} onChange={(e) => setEditingMember({ ...editingMember, amount_paid: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-xs" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] text-slate-500">Expiry Date</label>
            <input type="date" required value={editingMember.end_date} onChange={(e) => setEditingMember({ ...editingMember, end_date: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Height (cm)</label>
            <input type="number" value={editingMember.height_cm || 170} onChange={(e) => setEditingMember({ ...editingMember, height_cm: e.target.value })} className="w-full px-3 py-2 border rounded-xl text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setEditingMember(null)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-semibold">Cancel</button>
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold">Save Changes</button>
        </div>
      </form>
    </div>
  ) : null;

  const RenewModal = renewMember ? (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
      <form onSubmit={handleRenewSubmit} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-900 space-y-3">
        <h2 className="text-base font-bold text-emerald-700">Renew Subscription — {renewMember.full_name}</h2>
        <p className="text-xs text-slate-500">Current Expiry: {renewMember.end_date}</p>
        <select
          value={renewForm.plan_name}
          onChange={(e) => {
            const p = plans.find((x) => x.plan_name === e.target.value);
            setRenewForm({ ...renewForm, plan_name: e.target.value, plan_amount: p ? p.amount : 1200, amount_paid: p ? p.amount : 1200 });
          }}
          className="w-full px-3 py-2 border rounded-xl text-sm bg-white"
        >
          {plans.map((p) => <option key={p.plan_name} value={p.plan_name}>{p.plan_name} — ₹{p.amount}</option>)}
        </select>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[11px] text-slate-500">Total Fee (₹)</label>
            <input type="number" required value={renewForm.plan_amount} onChange={(e) => setRenewForm({ ...renewForm, plan_amount: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Paid (₹)</label>
            <input type="number" required value={renewForm.amount_paid} onChange={(e) => setRenewForm({ ...renewForm, amount_paid: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-sm" />
          </div>
          <div>
            <label className="text-[11px] text-slate-500">Mode</label>
            <select value={renewForm.payment_mode} onChange={(e) => setRenewForm({ ...renewForm, payment_mode: e.target.value })} className="w-full px-2 py-2 border rounded-xl text-sm bg-white">
              <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setRenewMember(null)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-semibold">Cancel</button>
          <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold">Renew & Generate Invoice</button>
        </div>
      </form>
    </div>
  ) : null;

  if (role === "member" && memberData) {
    const due = Math.max(0, memberData.plan_amount - memberData.amount_paid);
    const daysLeft = getDaysLeft(memberData.end_date);
    const checkedToday = memberAttendance.some((a) => a.check_in_date === todayStr);

    return (
      <div className="min-h-screen gym-bg-dark text-white p-4 sm:p-6">
        {InvoiceModal}
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MemberAvatar name={memberData.full_name} photoUrl={memberData.photo_url} size="w-12 h-12" />
              <div>
                <p className="text-xs text-indigo-400 font-semibold uppercase">Fitness Plus Gym</p>
                <h1 className="text-xl font-bold">{memberData.full_name}</h1>
                <p className="text-xs text-slate-400">@{memberData.username} • {memberData.phone}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="px-3 py-1.5 bg-rose-600 rounded-lg text-xs font-semibold flex items-center gap-1"><LogOut className="w-3.5 h-3.5" /> Logout</button>
          </div>

          <div className="flex gap-2">
            <button onClick={() => setMemberTab("sub")} className={`px-4 py-2 rounded-xl text-xs font-bold ${memberTab === "sub" ? "bg-indigo-600" : "bg-slate-800 text-slate-300"}`}>Subscription & Check-in</button>
            <button onClick={() => setMemberTab("invoices")} className={`px-4 py-2 rounded-xl text-xs font-bold ${memberTab === "invoices" ? "bg-indigo-600" : "bg-slate-800 text-slate-300"}`}>My Invoices</button>
            <button onClick={() => setMemberTab("progress")} className={`px-4 py-2 rounded-xl text-xs font-bold ${memberTab === "progress" ? "bg-indigo-600" : "bg-slate-800 text-slate-300"}`}>My Progress</button>
          </div>

          {memberTab === "sub" && (
            <div className="space-y-4">
              <div className="bg-indigo-600/20 border border-indigo-500/40 rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-indigo-300 font-semibold text-sm"><CalendarCheck className="w-4 h-4" /> Active Subscription</span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${daysLeft >= 0 ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"}`}>
                    {daysLeft >= 0 ? `${daysLeft} Days Left` : "Expired"}
                  </span>
                </div>
                <p className="text-2xl font-bold">{memberData.plan_name} Plan</p>
                <div className="grid grid-cols-2 gap-3 text-xs pt-2 text-slate-300">
                  <div>Start: <strong className="text-white">{memberData.start_date}</strong></div>
                  <div>Expiry: <strong className="text-white">{memberData.end_date}</strong></div>
                  <div>Paid: <strong className="text-emerald-400">₹{memberData.amount_paid}</strong></div>
                  <div>Due: <strong className={due > 0 ? "text-rose-400" : "text-emerald-400"}>₹{due}</strong></div>
                </div>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-3">
                <button
                  onClick={() => handleCheckIn(memberData.id)}
                  disabled={checkedToday}
                  className={`w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 ${checkedToday ? "bg-emerald-600/30 text-emerald-300" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {checkedToday ? "Checked In Today ✓" : "Mark Today's Gym Attendance"}
                </button>
                <div className="text-xs text-slate-400">Recent Check-ins: {memberAttendance.map((a) => a.check_in_date).join(", ") || "None yet"}</div>
              </div>
            </div>
          )}

          {memberTab === "invoices" && (
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 space-y-2">
              {memberInvoices.length === 0 ? <p className="text-xs text-slate-400">Abhi koi invoice nahi hai.</p> : memberInvoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between bg-slate-900/60 p-3 rounded-xl text-xs">
                  <div>
                    <div className="font-bold text-indigo-300">{inv.invoice_no} • {inv.plan_name}</div>
                    <div className="text-slate-400">{inv.issued_date} • Paid ₹{inv.paid} / ₹{inv.amount}</div>
                  </div>
                  <button onClick={() => setSelectedInvoice(inv)} className="px-3 py-1.5 bg-indigo-600 rounded-lg font-semibold">View</button>
                </div>
              ))}
            </div>
          )}

          {memberTab === "progress" && renderProgressSection(memberData)}
        </div>
      </div>
    );
  }

  if (role === "admin") {
    const dueMembers = allMembers.filter((m) => (m.plan_amount - m.amount_paid) > 0 || getDaysLeft(m.end_date) <= 5);
    const activeProgMember = allMembers.find((m) => m.id === selectedMemberId);

    return (
      <div className="min-h-screen gym-bg-light p-4 sm:p-6 text-slate-900">
        {InvoiceModal}
        {EditModal}
        {RenewModal}
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl shadow-sm border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white"><Dumbbell className="w-5 h-5" /></div>
              <div>
                <h1 className="text-lg font-bold">Fitness Plus Gym — Admin</h1>
                <p className="text-xs text-slate-500">{allMembers.length} Members • {todayCheckins.length} Present Today • {dueMembers.length} Dues Alert</p>
              </div>
            </div>
            <button onClick={handleLogout} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"><LogOut className="w-3.5 h-3.5" /> Logout</button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => setAdminTab("members")} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${adminTab === "members" ? "bg-indigo-600 text-white" : "bg-white border text-slate-700"}`}><Users className="w-4 h-4" /> Members</button>
            <button onClick={() => setAdminTab("invoices")} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${adminTab === "invoices" ? "bg-indigo-600 text-white" : "bg-white border text-slate-700"}`}><FileText className="w-4 h-4" /> Invoices ({allInvoices.length})</button>
            <button onClick={() => setAdminTab("dues")} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${adminTab === "dues" ? "bg-rose-600 text-white" : "bg-white border text-slate-700"}`}><BellRing className="w-4 h-4" /> Dues ({dueMembers.length})</button>
            <button onClick={() => setAdminTab("progress")} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${adminTab === "progress" ? "bg-indigo-600 text-white" : "bg-white border text-slate-700"}`}><TrendingUp className="w-4 h-4" /> Progress</button>
            <button onClick={() => setAdminTab("fees")} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${adminTab === "fees" ? "bg-indigo-600 text-white" : "bg-white border text-slate-700"}`}><Settings className="w-4 h-4" /> Plan Fees</button>
          </div>

          {adminTab === "members" && (
            <div className="space-y-5">
              <form onSubmit={handleAddMember} className="bg-white p-5 rounded-2xl shadow-sm border space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="font-bold text-sm flex items-center gap-2 text-indigo-700"><UserPlus className="w-4 h-4" /> New Customer Entry + Photo + Auto Invoice</div>
                  <div className="flex items-center gap-2">
                    <MemberAvatar name={form.full_name || "N"} photoUrl={form.photo_url} size="w-10 h-10" />
                    <label className="cursor-pointer px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" /> Camera
                      <input type="file" accept="image/*" capture="user" onChange={(e) => handlePhotoPick(e, "new")} className="hidden" />
                    </label>
                    <label className="cursor-pointer px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1">
                      <ImagePlus className="w-3.5 h-3.5" /> Gallery
                      <input type="file" accept="image/*" onChange={(e) => handlePhotoPick(e, "new")} className="hidden" />
                    </label>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
                  <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <input required placeholder="WhatsApp Phone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <input required placeholder="Member Login ID *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <input required placeholder="Password *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <select
                    value={form.plan_name}
                    onChange={(e) => {
                      const p = plans.find((x) => x.plan_name === e.target.value);
                      setForm({ ...form, plan_name: e.target.value, plan_amount: p ? p.amount : 1200, amount_paid: p ? p.amount : 1200 });
                    }}
                    className="px-3 py-2 border rounded-xl bg-white"
                  >
                    {plans.map((p) => <option key={p.plan_name} value={p.plan_name}>{p.plan_name} — ₹{p.amount}</option>)}
                  </select>
                  <input type="number" required placeholder="Plan Fee (₹)" value={form.plan_amount} onChange={(e) => setForm({ ...form, plan_amount: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <input type="number" required placeholder="Paid Now (₹)" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <select value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value })} className="px-3 py-2 border rounded-xl bg-white">
                    <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option>
                  </select>
                  <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="px-3 py-2 border rounded-xl" />
                  <input type="number" step="0.1" placeholder="Weight (kg)" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="px-3 py-2 border rounded-xl" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700">{statusMsg}</span>
                  <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">Save Member & Generate Invoice</button>
                </div>
              </form>

              <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                <div className="p-4 border-b font-bold text-sm">All Registered Members</div>
                <div className="divide-y">
                  {allMembers.map((m) => {
                    const present = todayCheckins.includes(m.id);
                    const due = Math.max(0, m.plan_amount - m.amount_paid);
                    return (
                      <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-3">
                          <MemberAvatar name={m.full_name} photoUrl={m.photo_url} size="w-11 h-11" />
                          <div>
                            <div className="font-bold">{m.full_name} <span className="text-xs font-normal text-slate-500">({m.phone})</span></div>
                            <div className="text-xs text-slate-500">
                              Login: <strong>{m.username}</strong> / <strong>{m.password}</strong> • {m.plan_name} (₹{m.plan_amount}) • Ends {m.end_date}
                              {due > 0 && <span className="ml-2 text-rose-600 font-bold">Due ₹{due}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button onClick={() => handleCheckIn(m.id)} disabled={present} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${present ? "bg-emerald-100 text-emerald-700" : "bg-slate-900 text-white"}`}>
                            {present ? "In ✓" : "Check-in"}
                          </button>
                          {due > 0 && (
                            <button onClick={() => handleClearBalance(m)} className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1">
                              <Wallet className="w-3.5 h-3.5" /> Clear ₹{due}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              const p = plans.find((x) => x.plan_name === m.plan_name) || plans[0];
                              setRenewMember(m);
                              setRenewForm({ plan_name: p.plan_name, plan_amount: p.amount, amount_paid: p.amount, payment_mode: "UPI" });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Renew
                          </button>
                          <button onClick={() => setEditingMember({ ...m })} className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-1">
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          {confirmDeleteId === m.id ? (
                            <button onClick={() => handleDeleteMember(m.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold">Confirm?</button>
                          ) : (
                            <button onClick={() => setConfirmDeleteId(m.id)} className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {adminTab === "fees" && (
            <form onSubmit={handleSavePlanPrices} className="bg-white p-6 rounded-2xl shadow-sm border space-y-4 max-w-xl">
              <div>
                <h2 className="font-bold text-base text-slate-900">Manage Gym Plan Fees</h2>
                <p className="text-xs text-slate-500">Yahan Monthly, Quarterly, Half-Yearly aur Yearly fees kabhi bhi change kar sakte hain.</p>
              </div>
              <div className="space-y-3">
                {plans.map((p, idx) => (
                  <div key={p.plan_name} className="flex items-center justify-between gap-4 bg-slate-50 p-3.5 rounded-xl border">
                    <div>
                      <div className="font-bold text-sm">{p.plan_name} Plan</div>
                      <div className="text-xs text-slate-500">{p.months} {p.months > 1 ? "Months" : "Month"}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-500">₹</span>
                      <input
                        type="number"
                        required
                        value={p.amount}
                        onChange={(e) => {
                          const updated = [...plans];
                          updated[idx] = { ...updated[idx], amount: Number(e.target.value) };
                          setPlans(updated);
                        }}
                        className="w-28 px-3 py-1.5 border rounded-lg text-sm font-bold bg-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold text-emerald-700">{statusMsg}</span>
                <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">Save Plan Fees</button>
              </div>
            </form>
          )}

          {adminTab === "invoices" && (
            <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
              <div className="p-4 border-b font-bold text-sm">Generated Gym Invoices</div>
              <div className="divide-y">
                {allInvoices.length === 0 ? <p className="p-6 text-sm text-slate-500">Abhi koi invoice nahi hai.</p> : allInvoices.map((inv) => (
                  <div key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <div className="font-mono font-bold text-indigo-700 text-xs">{inv.invoice_no}</div>
                      <div className="font-bold">{inv.members?.full_name} — {inv.plan_name}</div>
                      <div className="text-xs text-slate-500">{inv.issued_date} • {inv.payment_mode} • Paid ₹{inv.paid} / ₹{inv.amount}</div>
                    </div>
                    <button onClick={() => setSelectedInvoice(inv)} className="px-3.5 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"><Printer className="w-3.5 h-3.5" /> Preview / Print</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {adminTab === "dues" && (
            <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
              <div className="p-4 border-b font-bold text-sm">Pending Dues & Expiring Soon</div>
              <div className="divide-y">
                {dueMembers.length === 0 ? <p className="p-6 text-sm text-emerald-700">Sabhi members ke dues clear hain!</p> : dueMembers.map((m) => {
                  const due = Math.max(0, m.plan_amount - m.amount_paid);
                  const amt = due > 0 ? due : m.plan_amount;
                  return (
                    <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-3">
                        <MemberAvatar name={m.full_name} photoUrl={m.photo_url} size="w-10 h-10" />
                        <div>
                          <div className="font-bold">{m.full_name} ({m.phone})</div>
                          <div className="text-xs text-rose-600 font-semibold">Plan: {m.plan_name} • Ends: {m.end_date} • Due: ₹{amt}</div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {due > 0 && <button onClick={() => handleClearBalance(m)} className="px-3 py-2 bg-amber-100 text-amber-900 rounded-xl text-xs font-bold">Clear ₹{due}</button>}
                        <button
                          onClick={() => sendWhatsApp(m.phone, `Hi ${m.full_name}, aapka Fitness Plus Gym (${m.plan_name}) fee due/expiring hai (${m.end_date}). Amount: ₹${amt}. Kripya renew kar lein!`)}
                          className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" /> WhatsApp Reminder
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {adminTab === "progress" && renderProgressSection(activeProgMember)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gym-bg-dark flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white"><Dumbbell className="w-6 h-6" /></div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Fitness Plus Gym</h1>
            <p className="text-xs text-slate-500">Gym Management Portal</p>
          </div>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username / Member ID</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900" required />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder=" password " className="w-full px-3 py-2 border border-slate-300 rounded-xl text-slate-900" required />
          </div>
          {error && <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-lg">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl flex items-center justify-center gap-2">
            <LogIn className="w-4 h-4" /> {loading ? "Checking..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
