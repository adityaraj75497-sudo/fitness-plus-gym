"use client";
import { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, QrCode } from "lucide-react";
import { supabase } from "../../lib/supabase";

function daysBetween(fromStr, toStr) {
  const a = new Date((fromStr || "2026-12-14") + "T00:00:00");
  const b = new Date((toStr || "2026-12-14") + "T00:00:00");
  return Math.ceil((b - a) / 86400000);
}

export default function QRCheckinPage() {
  const [branchId, setBranchId] = useState("");
  const [branchName, setBranchName] = useState("Fitness Plus Gym");
  const [todayStr, setTodayStr] = useState("2026-12-14");
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const now = new Date();
    setTodayStr(now.toISOString().slice(0, 10));
    const params = new URLSearchParams(window.location.search);
    const bId = params.get("branch") || "";
    setBranchId(bId);
    const saved = localStorage.getItem("fpg_qr_user");
    if (saved) setInputVal(saved);
    if (bId) {
      supabase.from("branches").select("branch_name").eq("id", bId).maybeSingle().then(({ data }) => {
        if (data?.branch_name) setBranchName(data.branch_name);
      });
    }
  }, []);

  async function handleCheckIn(e) {
    e.preventDefault();
    setErr("");
    setResult(null);
    const q = inputVal.trim();
    if (!q) return;
    setLoading(true);

    const { data: list } = await supabase
      .from("members")
      .select("*")
      .or(`username.eq.${q.toLowerCase()},phone.eq.${q}`);

    const member = (list || [])[0];
    if (!member) {
      setLoading(false);
      setErr("Member nahi mila! Apna registered Phone Number ya Username check karein.");
      return;
    }

    localStorage.setItem("fpg_qr_user", q);
    const daysLeft = daysBetween(todayStr, member.end_date);
    const pending = Math.max(0, Number(member.plan_amount || 0) - Number(member.amount_paid || 0));
    const nowTime = new Date().toTimeString().slice(0, 5);

    if (daysLeft < 0) {
      setLoading(false);
      setResult({ status: "expired", member, daysLeft, pending, time: nowTime });
      return;
    }

    const { data: exists } = await supabase
      .from("attendance")
      .select("id, check_in_time")
      .eq("member_id", member.id)
      .eq("check_in_date", todayStr)
      .maybeSingle();

    if (!exists) {
      await supabase.from("attendance").insert([{
        member_id: member.id,
        branch_id: branchId || member.branch_id || null,
        check_in_date: todayStr,
        check_in_time: nowTime,
      }]);
    }

    setLoading(false);
    setResult({
      status: "ok",
      already: Boolean(exists),
      member,
      daysLeft,
      pending,
      time: exists?.check_in_time || nowTime,
    });
  }

  return (
    <div className="min-h-screen gym-bg-dark flex items-center justify-center p-4">
      <div className="bg-white/95 backdrop-blur rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-5 text-slate-900">
        <div className="flex items-center gap-3">
          <img src="/icon.png" alt="Fitness Plus Gym" className="w-12 h-12 rounded-full object-cover border border-amber-400 shadow" />
          <div>
            <h1 className="text-lg font-extrabold">{branchName}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-1"><QrCode className="w-3.5 h-3.5" /> Quick Gate Check-in</p>
          </div>
        </div>

        {!result ? (
          <form onSubmit={handleCheckIn} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Registered Phone Number or Username</label>
              <input
                type="text"
                required
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="e.g. 9876543210 or rahul"
                className="w-full border border-slate-300 rounded-xl p-3 text-sm"
              />
            </div>
            {err && <p className="text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl">{err}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm"
            >
              {loading ? "Checking..." : "Mark Attendance ✓"}
            </button>
          </form>
        ) : result.status === "ok" ? (
          <div className="bg-emerald-50 border-2 border-emerald-500 rounded-2xl p-5 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            {result.member.photo_url && (
              <img src={result.member.photo_url} alt={result.member.full_name} className="w-20 h-20 rounded-full object-cover mx-auto border-4 border-white shadow" />
            )}
            <div>
              <h2 className="text-xl font-extrabold text-emerald-900">{result.member.full_name}</h2>
              <p className="text-xs font-bold text-emerald-700">
                {result.already ? "Already Checked In Today" : "Checked In Successfully!"} • {result.time}
              </p>
            </div>
            <div className="bg-white rounded-xl p-3 text-xs space-y-1 text-slate-700">
              <div>Plan: <b>{result.member.plan_name}</b> ({result.daysLeft} days left)</div>
              {result.pending > 0 && <div className="text-amber-600 font-bold">Pending Balance: ₹{result.pending}</div>}
            </div>
            <button onClick={() => setResult(null)} className="w-full py-2 bg-slate-900 text-white rounded-xl text-xs font-bold">Done</button>
          </div>
        ) : (
          <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-5 text-center space-y-3">
            <AlertTriangle className="w-12 h-12 text-rose-600 mx-auto" />
            <div>
              <h2 className="text-xl font-extrabold text-rose-900">{result.member.full_name}</h2>
              <p className="text-xs font-bold text-rose-700">Membership Expired on {result.member.end_date}</p>
            </div>
            <p className="text-xs text-slate-700">Please renew your plan at the reception desk.</p>
            <button onClick={() => setResult(null)} className="w-full py-2 bg-rose-600 text-white rounded-xl text-xs font-bold">Back</button>
          </div>
        )}
      </div>
    </div>
  );
}
