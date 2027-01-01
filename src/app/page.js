"use client";
import InvoiceReceiptModal from "../components/InvoiceModal";
import { useState, useEffect } from "react";
import {
  Dumbbell, LogIn, LogOut, Users, CalendarCheck,
  FileText, BellRing, UserPlus, Printer, Send,
  TrendingUp, CheckCircle2, Pencil, Trash2, RefreshCw,
  Wallet, Camera, Upload, Settings, Building2, Plus
} from "lucide-react";
import { supabase } from "../lib/supabase";

const DEFAULT_PLANS = [
  { plan_name: "Monthly", months: 1, amount: 1200 },
  { plan_name: "Quarterly", months: 3, amount: 3200 },
  { plan_name: "Half-Yearly", months: 6, amount: 5800 },
  { plan_name: "Yearly", months: 12, amount: 10500 },
];

function addMonths(dateStr, months) {
  const d = new Date((dateStr || "2026-12-13") + "T00:00:00");
  d.setMonth(d.getMonth() + Number(months || 1));
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromStr, toStr) {
  const a = new Date((fromStr || "2026-12-13") + "T00:00:00");
  const b = new Date((toStr || "2026-12-13") + "T00:00:00");
  return Math.ceil((b - a) / 86400000);
}

function calcBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return "-";
  const h = Number(heightCm) / 100;
  return (Number(weightKg) / (h * h)).toFixed(1);
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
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
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function MemberAvatar({ name, photo, size = "w-10 h-10" }) {
  if (photo) {
    return (
      <img
        src={photo}
        alt={name || "Member"}
        className={`${size} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }
  return (
    <div className={`${size} rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0`}>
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
    <svg viewBox="0 0 500 175" className="w-full h-48 bg-slate-50 rounded-xl border p-2">
      <polyline fill="none" stroke="#4f46e5" strokeWidth="3" points={poly} />
      {pts.map((p, idx) => (
        <g key={idx}>
          <circle cx={p.x} cy={p.y} r="5" fill="#4f46e5" />
          <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fill="#1e293b" fontWeight="bold">
            {p.w}kg
          </text>
          <text x={p.x} y="166" textAnchor="middle" fontSize="10" fill="#64748b">
            {String(p.d || "").slice(5)}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function HomePage() {
  const [todayStr, setTodayStr] = useState("2026-12-13");
  const [role, setRole] = useState(null); // "owner" | "branch_admin" | "member"
  const [currentBranch, setCurrentBranch] = useState(null);
  const [activeBranchId, setActiveBranchId] = useState("ALL");
  const [branches, setBranches] = useState([]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [tab, setTab] = useState("members");
  const [members, setMembers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [progressLogs, setProgressLogs] = useState([]);
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [allBranchPlans, setAllBranchPlans] = useState([]);
  const [feeBranchId, setFeeBranchId] = useState("");

  const [memberProfile, setMemberProfile] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedProgressMemberId, setSelectedProgressMemberId] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const [editingMember, setEditingMember] = useState(null);
  const [renewMember, setRenewMember] = useState(null);
  const [renewForm, setRenewForm] = useState({
    plan_name: "Monthly", plan_amount: 1200, amount_paid: 1200, payment_mode: "UPI"
  });

  const [form, setForm] = useState({
    full_name: "", phone: "", username: "", password: "",
    plan_name: "Monthly", plan_amount: 1200, amount_paid: 1200,
    payment_mode: "UPI", start_date: "2026-12-13", height_cm: 170, weight_kg: 70,
    photo_url: "", branch_id: ""
  });

  const [progForm, setProgForm] = useState({
    weight_kg: "", chest_in: "", waist_in: "", arms_in: "", notes: ""
  });

  const [newBranch, setNewBranch] = useState({
    branch_name: "", admin_username: "", admin_password: "", phone: ""
  });

  useEffect(() => {
    const now = new Date();
    const d = now.toISOString().slice(0, 10);
    setTodayStr(d);
    setForm((prev) => ({ ...prev, start_date: d }));
  }, []);

  async function loadAdminData(branchFilterId = null) {
    const [bRes, mRes, iRes, aRes, pRes, plRes] = await Promise.all([
      supabase.from("branches").select("*").order("created_at", { ascending: true }),
      supabase.from("members").select("*").order("created_at", { ascending: false }),
      supabase.from("invoices").select("*").order("issued_date", { ascending: false }),
      supabase.from("attendance").select("*").order("check_in_date", { ascending: false }),
      supabase.from("progress_logs").select("*").order("log_date", { ascending: true }),
      supabase.from("plan_prices").select("*").order("months", { ascending: true }),
    ]);

    const bList = bRes.data || [];
    setBranches(bList);
    const mList = branchFilterId && branchFilterId !== "ALL"
      ? (mRes.data || []).filter((m) => m.branch_id === branchFilterId)
      : (mRes.data || []);
    setMembers(mList);
    setInvoices(
      branchFilterId && branchFilterId !== "ALL"
        ? (iRes.data || []).filter((i) => i.branch_id === branchFilterId)
        : (iRes.data || [])
    );
    setAttendance(
      branchFilterId && branchFilterId !== "ALL"
        ? (aRes.data || []).filter((a) => a.branch_id === branchFilterId)
        : (aRes.data || [])
    );
    setProgressLogs(pRes.data || []);

    if (plRes.data && plRes.data.length > 0) {
      setAllBranchPlans(plRes.data);
        const firstBId = plRes.data.find((x) => x.branch_id)?.branch_id || "";
        const activeBid = (branchFilterId && branchFilterId !== "ALL") ? branchFilterId : (feeBranchId || firstBId);
        setFeeBranchId((prev) => (branchFilterId && branchFilterId !== "ALL") ? branchFilterId : (prev || firstBId));
        const bPlans = plRes.data.filter((x) => !activeBid || String(x.branch_id) === String(activeBid));
        const activePlans = bPlans.length ? bPlans : DEFAULT_PLANS;
        setPlans(activePlans);
      setForm((prev) => ({
        ...prev,
        plan_name: activePlans[0].plan_name,
        plan_amount: activePlans[0].amount,
        amount_paid: activePlans[0].amount,
        branch_id: prev.branch_id || bList[0]?.id || ""
      }));
    } else if (bList[0]?.id) {
      setForm((prev) => ({ ...prev, branch_id: prev.branch_id || bList[0].id }));
    }

    if (mList.length > 0 && !selectedProgressMemberId) {
      setSelectedProgressMemberId(mList[0].id);
    }
  }

  async function loadMemberData(member) {
    const [bRes, iRes, aRes, pRes] = await Promise.all([
      member.branch_id
        ? supabase.from("branches").select("*").eq("id", member.branch_id).maybeSingle()
        : Promise.resolve({ data: null }),
      supabase.from("invoices").select("*").eq("member_id", member.id).order("issued_date", { ascending: false }),
      supabase.from("attendance").select("*").eq("member_id", member.id).order("check_in_date", { ascending: false }),
      supabase.from("progress_logs").select("*").eq("member_id", member.id).order("log_date", { ascending: true }),
    ]);
    setCurrentBranch(bRes.data || null);
    setInvoices(iRes.data || []);
    setAttendance(aRes.data || []);
    setProgressLogs(pRes.data || []);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const u = username.trim().toLowerCase();
    const p = password.trim();
    const authRes = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username: u, password: p }),
    });
    const authJson = await authRes.json().catch(() => ({}));
    if (authRes.ok && authJson.role === "owner") {
      setRole("owner"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "owner");
      setCurrentBranch(null);
      setActiveBranchId("ALL");
      await loadAdminData("ALL");
      setLoading(false);
      return;
    }
    if (authRes.ok && authJson.role === "branch_admin" && authJson.branch) {
      setRole("branch_admin"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "branch_admin");
      setCurrentBranch(authJson.branch);
      setActiveBranchId(authJson.branch.id);
      await loadAdminData(authJson.branch.id);
      setLoading(false);
      return;
    }
    if (authRes.ok && authJson.role === "member" && authJson.member) {
      setRole("member"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "member");
      setMemberProfile(authJson.member);
      if (typeof loadMemberData === "function") await loadMemberData(authJson.member.id);
      setLoading(false);
      return;
    }

    if (u === "admin" && p === "admin123") {
      setRole("owner"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "owner");
      setCurrentBranch(null);
      setActiveBranchId("ALL");
      await loadAdminData("ALL");
      setLoading(false);
      return;
    }

    const { data: branchData } = await supabase
      .from("branches")
      .select("*")
      .eq("admin_username", u)
      .eq("admin_password", p)
      .maybeSingle();

    if (branchData) {
      setRole("branch_admin"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "branch_admin");
      setCurrentBranch(branchData);
      setActiveBranchId(branchData.id);
      await loadAdminData(branchData.id);
      setLoading(false);
      return;
    }

    const { data: memberData, error: dbErr } = await supabase
      .from("members")
      .select("*")
      .eq("username", u)
      .eq("password", p)
      .maybeSingle();

    setLoading(false);
    if (dbErr || !memberData) {
      setError("Wrong Username or Password!");
      return;
    }
    setMemberProfile(memberData);
    setRole("member"); if (typeof window !== "undefined") localStorage.setItem("fp_role", "member");
    await loadMemberData(memberData);
  }

  function handleLogout() {
    setRole(null); if (typeof window !== "undefined") localStorage.removeItem("fp_role"); fetch("/api/auth/logout", { method: "POST" });
    setCurrentBranch(null);
    setActiveBranchId("ALL");
    setMemberProfile(null);
    setUsername("");
    setPassword("");
    setTab("members");
    setStatusMsg("");
  }

  function getBranchName(branchId) {
    const b = branches.find((x) => x.id === branchId);
    return b ? b.branch_name : (currentBranch?.branch_name || "Fitness Plus Gym");
  }

  async function handlePhotoUpload(file, target) {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      if (target === "new") setForm((prev) => ({ ...prev, photo_url: dataUrl }));
      else setEditingMember((prev) => ({ ...prev, photo_url: dataUrl }));
    } catch {
      setStatusMsg("Photo upload me error aaya.");
    }
  }

  
  const [memberSearch, setMemberSearch] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState(null);

  function makeUniqueUsername(name, phone) {
    const base = (String(name || "member").trim().toLowerCase().split(/\s+/)[0] || "member").replace(/[^a-z0-9]/g, "") || "member";
    const digits = String(phone || "").replace(/\D/g, "");
    const suffix = digits.length >= 4 ? digits.slice(-4) : digits;
    let candidate = base + suffix;
    let counter = 2;
    while (members.some((m) => String(m.username || "").toLowerCase() === candidate.toLowerCase())) {
      candidate = base + suffix + counter;
      counter++;
    }
    return candidate;
  }

  async function handleAddMember(e) {
    e.preventDefault();
    const finalUsername = makeUniqueUsername(form.full_name, form.phone);
    const finalPassword = String(form.password || "").trim() || "123";
    setStatusMsg("Saving member...");
    const chosenPlan = plans.find((p) => p.plan_name === form.plan_name) || plans[0] || DEFAULT_PLANS[0];
    const endDate = addMonths(form.start_date, chosenPlan.months);
    const targetBranchId =
      role === "branch_admin"
        ? currentBranch?.id
        : activeBranchId !== "ALL"
        ? activeBranchId
        : form.branch_id || branches[0]?.id || null;

    const { data: newMember, error: mErr } = await supabase
      .from("members")
      .insert([{
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        username: finalUsername,
        password: finalPassword,
        plan_name: form.plan_name,
        plan_amount: Number(form.plan_amount),
        amount_paid: Number(form.amount_paid),
        start_date: form.start_date,
        end_date: endDate,
        height_cm: Number(form.height_cm) || 170,
        photo_url: form.photo_url || null,
        branch_id: targetBranchId,
      }])
      .select()
      .single();

    if (mErr) {
      setStatusMsg("Error: " + mErr.message);
      return;
    }

    const invNo = "FPG-" + String(Date.now()).slice(-6);
    const { data: newInv } = await supabase
      .from("invoices")
      .insert([{
        invoice_no: invNo,
        member_id: newMember.id,
        branch_id: targetBranchId,
        plan_name: form.plan_name,
        amount: Number(form.plan_amount),
        paid: Number(form.amount_paid),
        payment_mode: form.payment_mode,
        issued_date: todayStr,
      }])
      .select()
      .single();

    if (form.weight_kg) {
      await supabase.from("progress_logs").insert([{
        member_id: newMember.id,
        log_date: todayStr,
        weight_kg: Number(form.weight_kg),
        notes: "Joining weight",
      }]);
    }

    const defaultPlan = plans[0] || DEFAULT_PLANS[0];
    setForm({
      full_name: "", phone: "", username: "", password: "",
      plan_name: defaultPlan.plan_name, plan_amount: defaultPlan.amount, amount_paid: defaultPlan.amount,
      payment_mode: "UPI", start_date: todayStr, height_cm: 170, weight_kg: 70,
      photo_url: "", branch_id: targetBranchId || ""
    });
    const waDigits = String(newMember.phone || form.phone || "").replace(/\D/g, "");
    const waPhone = waDigits.length === 10 ? "91" + waDigits : waDigits;
    if (waPhone) {
      const loginUrl = window.location.origin;
      const invNoVal = invNo || "-";
      const branchObj = branches.find((b) => String(b.id) === String(newMember.branch_id));
      const branchTitle = branchObj?.branch_name || "Fitness Plus Gym";
      const totalAmt = Number(newMember.plan_amount || 0);
      const paidAmt = Number(newMember.amount_paid || 0);
      const dueAmt = Math.max(0, totalAmt - paidAmt);
      const receiptUrl = loginUrl + "/receipt/" + encodeURIComponent(invNoVal);
      const greetMsg =
        "*FITNESS PLUS GYM* - Welcome & Official Receipt\n\n" +
        "Hi *" + (newMember.full_name || "Member") + "*,\n" +
        "Thank you for joining Fitness Plus Gym!\n\n" +
        "*Invoice No:* " + invNoVal + "\n" +
        "*Branch:* " + branchTitle + "\n" +
        "*Plan:* " + (newMember.plan_name || "Gym") + "\n" +
        "*Total Amount:* Rs." + totalAmt.toLocaleString("en-IN") + "\n" +
        "*Amount Paid:* Rs." + paidAmt.toLocaleString("en-IN") + "\n" +
        (dueAmt > 0 ? "*Balance Due:* Rs." + dueAmt.toLocaleString("en-IN") + "\n" : "") +
        "*Valid Till:* " + (newMember.end_date || "-") + "\n\n" +
        "*Download / View PDF Receipt:*\n" + receiptUrl + "\n\n" +
        "*Track your membership:*\n" + loginUrl + "\n" +
        "*Login ID:* " + finalUsername + "\n" +
        "*Password:* " + finalPassword + "\n\n" +
        "*Owner:* Dev Nagar | +91 9205297568\n" +
        "_Thanks for visiting Fitness Plus Gym!_";
          // Manual wa.me popup disabled — Official API handles welcome + invoice
    }
    setStatusMsg(`${newMember.full_name} added! Invoice ${invNo} ready.`);
    fetch("/api/whatsapp-welcome", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: newMember.full_name,
        phone: newMember.phone,
            invoice_no: invNo,
        plan_name: newMember.plan_name,
        end_date: newMember.end_date,
        username: newMember.username,
        password: newMember.password,
      }),
    }).catch(() => {});
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
    if (newInv) setSelectedInvoice(newInv);
  }

  async function handleCheckIn(member) {
    const already = attendance.some((a) => a.member_id === member.id && a.check_in_date === todayStr);
    if (already) return;
    const nowTime = new Date().toTimeString().slice(0, 5);
    await supabase.from("attendance").insert([{
      member_id: member.id,
      branch_id: member.branch_id || currentBranch?.id || null,
      check_in_date: todayStr,
      check_in_time: nowTime,
    }]);
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
  }

  async function handleUpdateMember(e) {
    e.preventDefault();
    if (!editingMember) return;
    setStatusMsg("Updating member...");
    const { error: uErr } = await supabase
      .from("members")
      .update({
        full_name: editingMember.full_name,
        phone: editingMember.phone,
        username: editingMember.username.trim().toLowerCase(),
        password: editingMember.password,
        plan_name: editingMember.plan_name,
        plan_amount: Number(editingMember.plan_amount),
        amount_paid: Number(editingMember.amount_paid),
        end_date: editingMember.end_date,
        height_cm: Number(editingMember.height_cm) || 170,
        photo_url: editingMember.photo_url || null,
      })
      .eq("id", editingMember.id);

    if (uErr) {
      setStatusMsg("Error: " + uErr.message);
      return;
    }
    setEditingMember(null);
    setStatusMsg("Member details updated!");
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
  }

  async function handleDeleteMember(member) {
    if (!confirm(`Kya aap ${member.full_name} ko delete karna chahte hain?`)) return;
    await supabase.from("members").delete().eq("id", member.id);
    setStatusMsg(`${member.full_name} deleted.`);
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
  }

  async function handleClearBalance(member) {
    const due = Number(member.plan_amount) - Number(member.amount_paid);
    if (due <= 0) return;
    await supabase.from("members").update({ amount_paid: Number(member.plan_amount) }).eq("id", member.id);
    const invNo = "FPG-" + String(Date.now()).slice(-6);
    await supabase.from("invoices").insert([{
      invoice_no: invNo,
      member_id: member.id,
      branch_id: member.branch_id || currentBranch?.id || null,
      plan_name: `${member.plan_name} (Balance Clear)`,
      amount: due,
      paid: due,
      payment_mode: "UPI",
      issued_date: todayStr,
    }]);
    setStatusMsg(`${member.full_name} ka ₹${due} balance clear ho gaya!`);
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
  }

  async function handleRenewSubmit(e) {
    e.preventDefault();
    if (!renewMember) return;
    const chosen = plans.find((p) => p.plan_name === renewForm.plan_name) || plans[0] || DEFAULT_PLANS[0];
    const baseDate = renewMember.end_date > todayStr ? renewMember.end_date : todayStr;
    const newEnd = addMonths(baseDate, chosen.months);

    await supabase.from("members").update({
      plan_name: renewForm.plan_name,
      plan_amount: Number(renewForm.plan_amount),
      amount_paid: Number(renewForm.amount_paid),
      start_date: todayStr,
      end_date: newEnd,
    }).eq("id", renewMember.id);

    const invNo = "FPG-" + String(Date.now()).slice(-6);
    const { data: newInv } = await supabase.from("invoices").insert([{
      invoice_no: invNo,
      member_id: renewMember.id,
      branch_id: renewMember.branch_id || currentBranch?.id || null,
      plan_name: `${renewForm.plan_name} (Renew)`,
      amount: Number(renewForm.plan_amount),
      paid: Number(renewForm.amount_paid),
      payment_mode: renewForm.payment_mode,
      issued_date: todayStr,
    }]).select().single();

    setRenewMember(null);
    setStatusMsg(`Plan renewed till ${newEnd}!`);
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
    if (newInv) setSelectedInvoice(newInv);
  }

  async function handleSavePlanPrices(e) {
    e.preventDefault();
    setStatusMsg("Updating fees...");
    try {
      const targetBranchId = feeBranchId || branches[0]?.id || null;
      if (!targetBranchId) {
        setStatusMsg("Error: Pehle branch select karo.");
        return;
      }
      for (const item of plans) {
        const { data: ex } = await supabase
          .from("plan_prices")
          .select("id")
          .eq("branch_id", targetBranchId)
          .eq("plan_name", item.plan_name)
          .maybeSingle();
        if (ex?.id) {
          const { error: uErr } = await supabase
            .from("plan_prices")
            .update({ amount: Number(item.amount || 0), months: Number(item.months || 1) })
            .eq("id", ex.id);
          if (uErr) throw new Error(uErr.message);
        } else {
          const { error: iErr } = await supabase
            .from("plan_prices")
            .insert([{ branch_id: targetBranchId, plan_name: item.plan_name, months: Number(item.months || 1), amount: Number(item.amount || 0) }]);
          if (iErr) {
        if (String(iErr.message || "").toLowerCase().includes("duplicate")) {
          const { error: fErr } = await supabase
            .from("plan_prices")
            .update({ amount: Number(item.amount || 0), months: Number(item.months || 1) })
            .eq("branch_id", targetBranchId)
            .eq("plan_name", item.plan_name);
          if (fErr) throw new Error(fErr.message);
        } else {
          throw new Error(iErr.message);
        }
      }
        }
      }
      setStatusMsg("Plan fees updated!");
    await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
    } catch (err) { setStatusMsg("Error: " + (err?.message || "Save failed")); }
  }

  async function handleAddProgress(e, targetMemberId) {
    e.preventDefault();
    if (!targetMemberId || !progForm.weight_kg) return;
    await supabase.from("progress_logs").insert([{
      member_id: targetMemberId,
      log_date: todayStr,
      weight_kg: Number(progForm.weight_kg),
      chest_in: progForm.chest_in ? Number(progForm.chest_in) : null,
      waist_in: progForm.waist_in ? Number(progForm.waist_in) : null,
      arms_in: progForm.arms_in ? Number(progForm.arms_in) : null,
      notes: progForm.notes || "",
    }]);
    setProgForm({ weight_kg: "", chest_in: "", waist_in: "", arms_in: "", notes: "" });
    if (role === "member") await loadMemberData(memberProfile);
    else await loadAdminData(role === "branch_admin" ? currentBranch?.id : "ALL");
  }

  async function handleSaveBranch(branch) {
    setStatusMsg("Saving branch...");
    const { error: bErr } = await supabase
      .from("branches")
      .update({
        branch_name: branch.branch_name.trim(),
        admin_username: branch.admin_username.trim().toLowerCase(),
        admin_password: branch.admin_password.trim(),
        phone: branch.phone || "",
      })
      .eq("id", branch.id);
    if (bErr) setStatusMsg("Error: " + bErr.message);
    else {
      setStatusMsg(`${branch.branch_name} updated!`);
      await loadAdminData("ALL");
    }
  }

  async function handleAddBranch(e) {
    e.preventDefault();
    if (!newBranch.branch_name || !newBranch.admin_username || !newBranch.admin_password) return;
    const { error: bErr } = await supabase.from("branches").insert([{
      branch_name: newBranch.branch_name.trim(),
      admin_username: newBranch.admin_username.trim().toLowerCase(),
      admin_password: newBranch.admin_password.trim(),
      phone: newBranch.phone.trim(),
    }]);
    if (bErr) setStatusMsg("Error: " + bErr.message);
    else {
      setNewBranch({ branch_name: "", admin_username: "", admin_password: "", phone: "" });
      setStatusMsg("New branch added!");
      await loadAdminData("ALL");
    }
  }

  function openWhatsApp(phone, text) {
    const clean = String(phone || "").replace(/\D/g, "");
    const num = clean.length === 10 ? "91" + clean : clean;
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(text)}`, "_blank");
  }

  const visibleMembers =
    role === "owner" && activeBranchId !== "ALL"
      ? members.filter((m) => m.branch_id === activeBranchId)
      : members;

  const visibleInvoices =
    role === "owner" && activeBranchId !== "ALL"
      ? invoices.filter((i) => i.branch_id === activeBranchId)
      : invoices;

  const visibleAttendance =
    role === "owner" && activeBranchId !== "ALL"
      ? attendance.filter((a) => a.branch_id === activeBranchId)
      : attendance;

  const presentTodayCount = visibleAttendance.filter((a) => a.check_in_date === todayStr).length;
  const dueMembers = visibleMembers.filter((m) => {
    const left = daysBetween(todayStr, m.end_date);
    const pending = Number(m.plan_amount) - Number(m.amount_paid);
    return left <= 5 || pending > 0;
  });

  const InvoiceModal = selectedInvoice ? (
    <InvoiceReceiptModal
      invoice={selectedInvoice}
      member={members.find((x) => x.id === selectedInvoice.member_id) || memberProfile}
      branch={branches.find((b) => b.id === (selectedInvoice.branch_id || (members.find((x) => x.id === selectedInvoice.member_id) || memberProfile)?.branch_id)) || currentBranch}
      onClose={() => setSelectedInvoice(null)}
      onWhatsApp={openWhatsApp}
    />
  ) : null;

  if (role === "member" && memberProfile) {
    const daysLeft = daysBetween(todayStr, memberProfile.end_date);
    const pending = Math.max(0, Number(memberProfile.plan_amount) - Number(memberProfile.amount_paid));
    const latestW = progressLogs.length ? progressLogs[progressLogs.length - 1].weight_kg : null;

    return (
      <div className="min-h-screen gym-bg-dark text-white p-4 sm:p-6">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="bg-slate-900/80 backdrop-blur border border-white/10 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MemberAvatar name={memberProfile.full_name} photo={memberProfile.photo_url} size="w-12 h-12" />
              <div>
                <h1 className="font-bold text-lg">{memberProfile.full_name}</h1>
                <p className="text-xs text-slate-300">{currentBranch?.branch_name || "Fitness Plus Gym"} • Member Portal</p>
              </div>
            </div>
            <button onClick={handleLogout} className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-xs flex items-center gap-1">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4">
              <div className="text-xs text-slate-300">Plan</div>
              <div className="font-bold text-base mt-1">{memberProfile.plan_name}</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4">
              <div className="text-xs text-slate-300">Days Left</div>
              <div className={`font-bold text-base mt-1 ${daysLeft <= 5 ? "text-rose-400" : "text-emerald-400"}`}>
                {daysLeft > 0 ? `${daysLeft} days` : "Expired"}
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4">
              <div className="text-xs text-slate-300">Pending Due</div>
              <div className="font-bold text-base mt-1">₹{pending}</div>
            </div>
            <div className="bg-white/10 backdrop-blur rounded-2xl p-4">
              <div className="text-xs text-slate-300">BMI / Weight</div>
              <div className="font-bold text-base mt-1">{calcBMI(latestW, memberProfile.height_cm)} ({latestW || "-"}kg)</div>
            </div>
          </div>

          <div className="bg-white text-slate-900 rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-sm flex items-center gap-2"><TrendingUp className="w-4 h-4 text-indigo-600" /> My Progress Tracker</h2>
            <WeightChart logs={progressLogs} />
            <form onSubmit={(e) => handleAddProgress(e, memberProfile.id)} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <input type="number" step="0.1" required placeholder="Weight (kg)" value={progForm.weight_kg} onChange={(e) => setProgForm({ ...progForm, weight_kg: e.target.value })} className="border rounded-xl p-2 text-xs" />
              <input type="number" step="0.1" placeholder="Chest (in)" value={progForm.chest_in} onChange={(e) => setProgForm({ ...progForm, chest_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
              <input type="number" step="0.1" placeholder="Waist (in)" value={progForm.waist_in} onChange={(e) => setProgForm({ ...progForm, waist_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
              <input type="number" step="0.1" placeholder="Arms (in)" value={progForm.arms_in} onChange={(e) => setProgForm({ ...progForm, arms_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
              <button type="submit" className="bg-indigo-600 text-white rounded-xl text-xs font-semibold py-2">Add Log</button>
            </form>
          </div>

          <div className="bg-white text-slate-900 rounded-2xl p-5">
            <h2 className="font-bold text-sm mb-3">My Invoices ({invoices.length})</h2>
            <div className="space-y-2">
              {invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl text-xs">
                  <div>
                    <div className="font-bold">{inv.invoice_no} • {inv.plan_name}</div>
                    <div className="text-slate-500">{inv.issued_date} • Paid ₹{inv.paid} / ₹{inv.amount}</div>
                  </div>
                  <button onClick={() => setSelectedInvoice(inv)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-semibold">Receipt</button>
                </div>
              ))}
            </div>
          </div>
        </div>
        {InvoiceModal}
      </div>
    );
  }

  // ==================== OWNER / BRANCH ADMIN PORTAL ====================
  if (role === "owner" || role === "branch_admin") {
    const headerTitle =
      role === "branch_admin"
        ? currentBranch?.branch_name || "Fitness Plus Gym"
        : activeBranchId === "ALL"
        ? "Fitness Plus Gym — All Branches (Owner)"
        : getBranchName(activeBranchId);

    const activeProgMember = visibleMembers.find((m) => m.id === selectedProgressMemberId) || visibleMembers[0];
    const activeProgLogs = activeProgMember ? progressLogs.filter((l) => l.member_id === activeProgMember.id) : [];

    return (
      <div className="min-h-screen gym-bg-light p-4 sm:p-6 text-slate-900">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Header */}
          <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center">
                <img src="/icon.png" alt="Fitness Plus Gym" className="w-12 h-12 rounded-full object-cover shadow-md border border-amber-400" />
              </div>
              <div>
                <h1 className="font-extrabold text-base sm:text-lg">{headerTitle}</h1>
                <p className="text-xs text-slate-500">
                  {visibleMembers.length} Members • {presentTodayCount} Present Today • {dueMembers.length} Dues Alert
                </p>
              </div>
            </div>
            <div className="flex-wrap flex items-center gap-2">
              {role === "owner" && (
                <select
                  value={activeBranchId}
                  onChange={(e) => { const nb = e.target.value; setActiveBranchId(nb); const bp = nb !== "ALL" ? allBranchPlans.filter((x) => String(x.branch_id) === String(nb)) : []; if (bp.length) { setForm((prev) => { const m = bp.find((x) => x.plan_name === prev.plan_name) || bp[0]; return { ...prev, branch_id: nb, plan_name: m.plan_name, plan_amount: m.amount, amount_paid: m.amount }; }); } }}
                  className="border border-indigo-200 bg-indigo-50 text-indigo-800 rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="ALL">All Branches ({branches.length})</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.branch_name}</option>
                  ))}
                </select>
              )}
              {role === "owner" && (<a href="/analytics" className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-extrabold text-xs shadow-md">⚡ Pro</a>)}
              <button onClick={handleLogout} className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold flex items-center gap-1">
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </div>

          {statusMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-4 py-2.5 rounded-xl flex justify-between items-center">
              <span>{statusMsg}</span>
              <button onClick={() => setStatusMsg("")} className="text-emerald-600 font-bold">✕</button>
            </div>
          )}

          {/* Tabs */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "members", label: "Members & Check-in", icon: Users },
              { id: "invoices", label: `Invoices (${visibleInvoices.length})`, icon: FileText },
              { id: "dues", label: `Dues (${dueMembers.length})`, icon: BellRing },
              { id: "progress", label: "Progress Tracking", icon: TrendingUp },
              { id: "fees", label: "Plan Fees", icon: Settings },
              ...(role === "owner" ? [{ id: "branches", label: `Branches (${branches.length})`, icon: Building2 }] : []),
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border ${
                    tab === t.id ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" : "bg-white/95 text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>

          {/* TAB: MEMBERS */}
          {tab === "members" && (
            <div className="space-y-5">
              <form onSubmit={handleAddMember} className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-sm text-indigo-700 flex items-center gap-2">
                    <UserPlus className="w-4 h-4" /> New Customer Entry + Auto Invoice
                  </h2>
                  <div className="flex items-center gap-2">
                    {form.photo_url && <MemberAvatar name={form.full_name} photo={form.photo_url} size="w-9 h-9" />}
                    <label className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1">
                      <Camera className="w-3.5 h-3.5" /> Camera
                      <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], "new")} />
                    </label>
                    <label className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" /> Gallery
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], "new")} />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  {role === "owner" && activeBranchId === "ALL" && (
                    <select
                      value={form.branch_id}
                      onChange={(e) => { const nb = e.target.value; const bp = allBranchPlans.filter((x) => String(x.branch_id) === String(nb)); setForm((prev) => { const m = bp.find((x) => x.plan_name === prev.plan_name) || bp[0]; return m ? { ...prev, branch_id: nb, plan_name: m.plan_name, plan_amount: m.amount, amount_paid: m.amount } : { ...prev, branch_id: nb }; }); }}
                      className="border border-indigo-300 bg-indigo-50 rounded-xl p-2.5 text-xs font-semibold"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>{b.branch_name}</option>
                      ))}
                    </select>
                  )}
                  <input required placeholder="Full Name *" value={form.full_name} onChange={(e) => { const v = e.target.value; setForm((prev) => ({ ...prev, full_name: v, username: makeUniqueUsername(v, prev.phone), password: prev.password || "123" })); }} className="border rounded-xl p-2.5 text-xs" />
                  <input required placeholder="WhatsApp Phone *" value={form.phone} onChange={(e) => { const v = e.target.value; setForm((prev) => ({ ...prev, phone: v, username: makeUniqueUsername(prev.full_name, v), password: prev.password || "123" })); }} className="border rounded-xl p-2.5 text-xs" />
                  <input required placeholder="Member Login ID *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input required placeholder="Password *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <select
                    value={form.plan_name}
                    onChange={(e) => {
                      const pl = plans.find((x) => x.plan_name === e.target.value);
                      setForm({ ...form, plan_name: e.target.value, plan_amount: pl?.amount || 1200, amount_paid: pl?.amount || 1200 });
                    }}
                    className="border rounded-xl p-2.5 text-xs"
                  >
                    {((() => { const _b = role === "branch_admin" ? currentBranch?.id : (activeBranchId !== "ALL" ? activeBranchId : (form.branch_id || branches[0]?.id)); const _bp = allBranchPlans.filter((x) => String(x.branch_id) === String(_b)); return _bp.length ? _bp : plans; })()).map((p) => (
                      <option key={p.plan_name} value={p.plan_name}>{p.plan_name} — ₹{p.amount}</option>
                    ))}
                  </select>
                  <input type="number" placeholder="Plan Fee (₹)" value={form.plan_amount} onChange={(e) => setForm({ ...form, plan_amount: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input type="number" placeholder="Paid Now (₹)" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <select value={form.payment_mode} onChange={(e) => setForm({ ...form, payment_mode: e.target.value })} className="border rounded-xl p-2.5 text-xs">
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                  <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input type="number" placeholder="Height (cm)" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input type="number" placeholder="Weight (kg)" value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                </div>

                <div className="flex justify-end">
                  <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold">
                    Save Member & Generate Invoice
                  </button>
                </div>
              </form>

              <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 border-b flex flex-wrap items-center justify-between gap-3"><span className="font-bold text-sm">All Registered Members ({visibleMembers.length})</span><input type="text" value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="🔍 Search name, phone or Login ID..." className="w-full sm:w-72 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none" /></div>
                <div className="divide-y">
                  {visibleMembers.filter((m) => { const q = memberSearch.trim().toLowerCase(); return !q || String(m.full_name || "").toLowerCase().includes(q) || String(m.phone || "").includes(q) || String(m.username || "").toLowerCase().includes(q); }).map((m) => {
                    const checkedIn = visibleAttendance.some((a) => a.member_id === m.id && a.check_in_date === todayStr);
                    const due = Math.max(0, Number(m.plan_amount) - Number(m.amount_paid));
                    return (
                      <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <MemberAvatar name={m.full_name} photo={m.photo_url} />
                          <div>
                            <div className="font-bold text-sm">
                              {m.full_name} <span className="text-xs font-normal text-slate-500">({m.phone})</span>
                              {role === "owner" && activeBranchId === "ALL" && (
                                <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-[10px] font-bold">
                                  {getBranchName(m.branch_id)}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500">
                              Login: <b>{m.username}</b> / Pass: <b>{m.password}</b> • {m.plan_name} (Ends {m.end_date})
                              {due > 0 && <span className="ml-2 text-rose-600 font-bold">Due ₹{due}</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => handleCheckIn(m)}
                            disabled={checkedIn}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                              checkedIn ? "bg-emerald-100 text-emerald-700" : "bg-indigo-600 text-white"
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> {checkedIn ? "Checked In ✓" : "Check In"}
                          </button>
                          {due > 0 && (
                            <button onClick={() => handleClearBalance(m)} className="px-2.5 py-1.5 bg-amber-100 text-amber-800 rounded-lg text-xs font-bold flex items-center gap-1">
                              <Wallet className="w-3.5 h-3.5" /> Clear ₹{due}
                            </button>
                          )}
                          <button
                            onClick={() => {
                              const pl = plans[0] || DEFAULT_PLANS[0];
                              setRenewMember(m);
                              setRenewForm({ plan_name: pl.plan_name, plan_amount: pl.amount, amount_paid: pl.amount, payment_mode: "UPI" });
                            }}
                            className="px-2.5 py-1.5 bg-sky-100 text-sky-800 rounded-lg text-xs font-bold flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Renew
                          </button>
                          <button onClick={() => setEditingMember({ ...m })} className="px-2.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1">
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button onClick={() => handleDeleteMember(m)} className="px-2.5 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {visibleMembers.length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-400">Is branch me abhi koi member nahi hai.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: INVOICES */}
          {tab === "invoices" && (
            <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b font-bold text-sm">Invoices ({visibleInvoices.length})</div>
              <div className="divide-y">
                {visibleInvoices.map((inv) => {
                  const m = members.find((x) => x.id === inv.member_id);
                  return (
                    <div key={inv.id} className="p-4 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold">{inv.invoice_no} • {m?.full_name || "Member"}</div>
                        <div className="text-slate-500">{inv.plan_name} • {inv.issued_date} • Paid ₹{inv.paid} / ₹{inv.amount} ({inv.payment_mode})</div>
                      </div>
                      <button onClick={() => setSelectedInvoice(inv)} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg font-bold">View Receipt</button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: DUES */}
          {tab === "dues" && (
            <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b font-bold text-sm">Expiring Soon & Pending Dues ({dueMembers.length})</div>
              <div className="divide-y">
                {dueMembers.map((m) => {
                  const left = daysBetween(todayStr, m.end_date);
                  const pending = Math.max(0, Number(m.plan_amount) - Number(m.amount_paid));
                  const bName = getBranchName(m.branch_id);
                  return (
                    <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-sm">{m.full_name} ({m.phone})</div>
                        <div className="text-rose-600 font-semibold">
                          Ends: {m.end_date} ({left < 0 ? "Expired" : `${left} days left`}) {pending > 0 ? `• Balance ₹${pending}` : ""}
                        </div>
                      </div>
                      <button
                        onClick={() => openWhatsApp(m.phone, `Hi ${m.full_name}, reminder from ${bName}: your ${m.plan_name} plan ends on ${m.end_date}${pending > 0 ? ` and pending balance is Rs.${pending}` : ""}. Please renew on time!`)}
                        className="px-3 py-2 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" /> WhatsApp Reminder
                      </button>
                    </div>
                  );
                })}
                {dueMembers.length === 0 && <div className="p-8 text-center text-xs text-slate-400">Koi pending due nahi hai!</div>}
              </div>
            </div>
          )}

          {/* TAB: PROGRESS */}
          {tab === "progress" && (
            <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-sm">Member Progress Tracking</h2>
                <select
                  value={activeProgMember?.id || ""}
                  onChange={(e) => setSelectedProgressMemberId(e.target.value)}
                  className="border rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  {visibleMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.full_name}</option>
                  ))}
                </select>
              </div>
              {activeProgMember && (
                <>
                  <WeightChart logs={activeProgLogs} />
                  <form onSubmit={(e) => handleAddProgress(e, activeProgMember.id)} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <input type="number" step="0.1" required placeholder="Weight (kg)" value={progForm.weight_kg} onChange={(e) => setProgForm({ ...progForm, weight_kg: e.target.value })} className="border rounded-xl p-2 text-xs" />
                    <input type="number" step="0.1" placeholder="Chest (in)" value={progForm.chest_in} onChange={(e) => setProgForm({ ...progForm, chest_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
                    <input type="number" step="0.1" placeholder="Waist (in)" value={progForm.waist_in} onChange={(e) => setProgForm({ ...progForm, waist_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
                    <input type="number" step="0.1" placeholder="Arms (in)" value={progForm.arms_in} onChange={(e) => setProgForm({ ...progForm, arms_in: e.target.value })} className="border rounded-xl p-2 text-xs" />
                    <input placeholder="Notes" value={progForm.notes} onChange={(e) => setProgForm({ ...progForm, notes: e.target.value })} className="border rounded-xl p-2 text-xs" />
                    <button type="submit" className="bg-indigo-600 text-white rounded-xl text-xs font-bold py-2">Save Log</button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* TAB: PLAN FEES */}
          {tab === "fees" && (
            <form onSubmit={handleSavePlanPrices} className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
              <h2 className="font-bold text-sm">Customize Plan Fees (₹)</h2>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Select Branch:</span>
              <select
                value={feeBranchId}
                onChange={(e) => {
                  const bid = e.target.value;
                  setFeeBranchId(bid);
                  const bp = allBranchPlans.filter((x) => String(x.branch_id) === String(bid));
                  setPlans(bp.length ? bp.map((x) => ({ ...x })) : DEFAULT_PLANS.map((x) => ({ ...x, branch_id: bid })));
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold bg-white text-slate-900"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.branch_name}</option>
                ))}
              </select>
            </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                {plans.map((p, idx) => (
                  <div key={p.plan_name} className="border rounded-xl p-3 space-y-1.5">
                    <div className="font-bold text-xs">{p.plan_name} ({p.months}m)</div>
                    <input
                      type="number"
                      value={p.amount}
                      onChange={(e) => {
                        const copy = [...plans];
                        copy[idx] = { ...copy[idx], amount: Number(e.target.value) };
                        setPlans(copy);
                      }}
                      className="w-full border rounded-lg p-2 text-sm font-bold"
                    />
                  </div>
                ))}
              </div>
              <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold">Save Plan Fees</button>
            </form>
          )}

          {/* TAB: BRANCHES (OWNER ONLY) */}
          {tab === "branches" && role === "owner" && (
            <div className="space-y-5">
              <form onSubmit={handleAddBranch} className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
                <h2 className="font-bold text-sm text-indigo-700 flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Add New Gym Branch
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input required placeholder="Branch Name (e.g. Fitness Plus Gym - Branch 4)" value={newBranch.branch_name} onChange={(e) => setNewBranch({ ...newBranch, branch_name: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input required placeholder="Branch Admin Username" value={newBranch.admin_username} onChange={(e) => setNewBranch({ ...newBranch, admin_username: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <input required placeholder="Branch Admin Password" value={newBranch.admin_password} onChange={(e) => setNewBranch({ ...newBranch, admin_password: e.target.value })} className="border rounded-xl p-2.5 text-xs" />
                  <button type="submit" className="bg-indigo-600 text-white rounded-xl text-xs font-bold py-2.5">Create Branch</button>
                </div>
              </form>

              <div className="bg-white/95 backdrop-blur border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
                <h2 className="font-bold text-sm">Manage Branches & Admin Logins</h2>
                <div className="space-y-3">
                  {branches.map((b, idx) => (
                    <div key={b.id} className="grid grid-cols-1 sm:grid-cols-4 gap-2 p-3 border rounded-xl bg-slate-50">
                      <input
                        value={b.branch_name}
                        onChange={(e) => {
                          const copy = [...branches];
                          copy[idx] = { ...copy[idx], branch_name: e.target.value };
                          setBranches(copy);
                        }}
                        className="border bg-white rounded-lg p-2 text-xs font-bold"
                      />
                      <input
                        value={b.admin_username}
                        onChange={(e) => {
                          const copy = [...branches];
                          copy[idx] = { ...copy[idx], admin_username: e.target.value };
                          setBranches(copy);
                        }}
                        className="border bg-white rounded-lg p-2 text-xs"
                        placeholder="Admin Username"
                      />
                      <input
                        value={b.admin_password}
                        onChange={(e) => {
                          const copy = [...branches];
                          copy[idx] = { ...copy[idx], admin_password: e.target.value };
                          setBranches(copy);
                        }}
                        className="border bg-white rounded-lg p-2 text-xs"
                        placeholder="Admin Password"
                      />
                      <button onClick={() => handleSaveBranch(b)} className="bg-slate-900 text-white rounded-lg text-xs font-bold py-2">
                        Save Changes
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* EDIT MEMBER MODAL */}
        {editingMember && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleUpdateMember} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl">
              <h3 className="font-bold text-sm">Edit Member: {editingMember.full_name}</h3>
              <div className="flex items-center gap-2">
                <MemberAvatar name={editingMember.full_name} photo={editingMember.photo_url} size="w-12 h-12" />
                <label className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-semibold cursor-pointer">
                  Camera <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], "edit")} />
                </label>
                <label className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer">
                  Gallery <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files?.[0], "edit")} />
                </label>
              </div>
              <input value={editingMember.full_name} onChange={(e) => setEditingMember({ ...editingMember, full_name: e.target.value })} placeholder="Full Name" className="w-full border rounded-xl p-2 text-xs" />
              <input value={editingMember.phone} onChange={(e) => setEditingMember({ ...editingMember, phone: e.target.value })} placeholder="Phone" className="w-full border rounded-xl p-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input value={editingMember.username} onChange={(e) => setEditingMember({ ...editingMember, username: e.target.value })} placeholder="Username" className="border rounded-xl p-2 text-xs" />
                <input value={editingMember.password} onChange={(e) => setEditingMember({ ...editingMember, password: e.target.value })} placeholder="Password" className="border rounded-xl p-2 text-xs" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={editingMember.plan_amount} onChange={(e) => setEditingMember({ ...editingMember, plan_amount: e.target.value })} placeholder="Fee" className="border rounded-xl p-2 text-xs" />
                <input type="number" value={editingMember.amount_paid} onChange={(e) => setEditingMember({ ...editingMember, amount_paid: e.target.value })} placeholder="Paid" className="border rounded-xl p-2 text-xs" />
              </div>
              <input type="date" value={editingMember.end_date} onChange={(e) => setEditingMember({ ...editingMember, end_date: e.target.value })} className="w-full border rounded-xl p-2 text-xs" />
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold">Save</button>
                <button type="button" onClick={() => setEditingMember(null)} className="px-4 py-2 bg-slate-200 rounded-xl text-xs font-bold">Cancel</button>
              </div>
            </form>
          </div>
        )}

        {/* RENEW MODAL */}
        {renewMember && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <form onSubmit={handleRenewSubmit} className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-2xl">
              <h3 className="font-bold text-sm">Renew Plan: {renewMember.full_name}</h3>
              <select
                value={renewForm.plan_name}
                onChange={(e) => {
                  const pl = plans.find((x) => x.plan_name === e.target.value);
                  setRenewForm({ ...renewForm, plan_name: e.target.value, plan_amount: pl?.amount || 1200, amount_paid: pl?.amount || 1200 });
                }}
                className="w-full border rounded-xl p-2.5 text-xs"
              >
                {((() => { const _b = role === "branch_admin" ? currentBranch?.id : (activeBranchId !== "ALL" ? activeBranchId : (form.branch_id || branches[0]?.id)); const _bp = allBranchPlans.filter((x) => String(x.branch_id) === String(_b)); return _bp.length ? _bp : plans; })()).map((p) => <option key={p.plan_name} value={p.plan_name}>{p.plan_name} — ₹{p.amount}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={renewForm.plan_amount} onChange={(e) => setRenewForm({ ...renewForm, plan_amount: e.target.value })} placeholder="Fee" className="border rounded-xl p-2 text-xs" />
                <input type="number" value={renewForm.amount_paid} onChange={(e) => setRenewForm({ ...renewForm, amount_paid: e.target.value })} placeholder="Paid" className="border rounded-xl p-2 text-xs" />
              </div>
              <select value={renewForm.payment_mode} onChange={(e) => setRenewForm({ ...renewForm, payment_mode: e.target.value })} className="w-full border rounded-xl p-2 text-xs">
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
              </select>
              <div className="flex gap-2 pt-2">
                <button type="submit" className="flex-1 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold">Confirm Renew</button>
                <button type="button" onClick={() => setRenewMember(null)} className="px-4 py-2 bg-slate-200 rounded-xl text-xs font-bold">Cancel</button>
              </div>
            </form>
          </div>
        )}

        {InvoiceModal}
      </div>
    );
  }

  // ==================== LOGIN SCREEN ====================
  return (
    <div className="min-h-screen gym-bg-dark flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur rounded-3xl max-w-sm w-full p-7 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center">
            <img src="/icon.png" alt="Fitness Plus Gym" className="w-12 h-12 rounded-full object-cover shadow-md border border-amber-400" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Fitness Plus Gym</h1>
            <p className="text-xs text-slate-500">Gym Management Portal</p>
          </div>
        </div>
        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Username / Member ID</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter Username / Member ID"
              className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Password"
              className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900"
            />
          </div>
          {error && <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-lg">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" /> {loading ? "Checking..." : "Login"}
          </button>
        </form>
      </div>
    
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-slate-900 border border-amber-400/50 rounded-3xl overflow-hidden shadow-2xl"
          >
            <img
              src={previewPhoto.url}
              alt={previewPhoto.name || "Member Photo"}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between gap-3 border-t border-slate-800">
              <div>
                <p className="font-bold text-white text-base">{previewPhoto.name}</p>
                <p className="text-xs text-amber-300">{previewPhoto.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
</div>
  );
}