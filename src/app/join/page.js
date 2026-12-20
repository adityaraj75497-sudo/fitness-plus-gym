"use client";
import { useEffect, useState } from "react";
import {
  Dumbbell,
  MapPin,
  Phone,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function JoinFreeTrialPage() {
  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [interestedPlan, setInterestedPlan] = useState("Monthly");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    async function loadBranches() {
      const { data } = await supabase
        .from("branches")
        .select("*")
        .order("created_at", { ascending: true });
      const list = data || [];
      setBranches(list);
      if (list.length > 0) setSelectedBranchId(String(list[0].id));
    }
    loadBranches();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    setSubmitting(true);

    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("enquiries").insert([
      {
        branch_id: selectedBranchId || null,
        full_name: fullName.trim(),
        phone: phone.trim(),
        interested_plan: interestedPlan,
        source: "Website / Instagram",
        status: "New",
        follow_up_date: today,
        notes: notes.trim() || "Booked Free Trial from /join page",
      },
    ]);

    setSubmitting(false);
    if (error) {
      alert("Submit nahi ho paya: " + error.message);
      return;
    }
    setSubmitted(true);
  }

  const chosenBranch =
    branches.find((b) => String(b.id) === String(selectedBranchId))
      ?.branch_name || "Fitness Plus Gym";

  function openOwnerWhatsApp() {
    const msg = `Hi Dev Nagar Sir, maine Fitness Plus Gym (${chosenBranch}) me *Free Trial* book kiya hai.\nName: ${fullName}\nPhone: ${phone}\nInterested Plan: ${interestedPlan}`;
    window.open(
      `https://wa.me/919205297568?text=${encodeURIComponent(msg)}`,
      "_blank"
    );
  }

  return (
    <div className="min-h-screen bg-[#050811] text-white px-4 py-8 md:py-12">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center relative">
            <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 blur-md opacity-60" />
            <img
              src="/icon.png"
              alt="Fitness Plus Gym"
              className="relative w-24 h-24 rounded-full border-2 border-amber-400 object-cover bg-slate-950"
            />
          </div>

          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> 1-Day Free Trial Pass
            </span>
            <h1 className="text-3xl md:text-5xl font-black mt-3 bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-600 bg-clip-text text-transparent">
              FITNESS PLUS GYM
            </h1>
            <p className="text-slate-300 text-sm md:text-base mt-2 max-w-xl mx-auto">
              Transform your body with modern equipment, certified trainers &
              personalized workout plans across our 3 branches.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto pt-2">
            <div className="bg-slate-900/80 border border-amber-500/20 rounded-2xl p-3">
              <Dumbbell className="w-5 h-5 text-amber-400 mx-auto mb-1" />
              <p className="text-xs font-bold text-white">Modern Gear</p>
            </div>
            <div className="bg-slate-900/80 border border-amber-500/20 rounded-2xl p-3">
              <ShieldCheck className="w-5 h-5 text-amber-400 mx-auto mb-1" />
              <p className="text-xs font-bold text-white">3 Branches</p>
            </div>
            <div className="bg-slate-900/80 border border-amber-500/20 rounded-2xl p-3">
              <Clock className="w-5 h-5 text-amber-400 mx-auto mb-1" />
              <p className="text-xs font-bold text-white">Flexible Shifts</p>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-slate-900/85 border border-amber-500/30 rounded-3xl p-6 md:p-8 shadow-2xl">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
              <h2 className="text-2xl font-extrabold text-white">
                Free Trial Booked!
              </h2>
              <p className="text-sm text-slate-300 max-w-md mx-auto">
                Thank you <strong className="text-amber-300">{fullName}</strong>!
                Hamari team <strong>{chosenBranch}</strong> se aapko jaldi call ya
                WhatsApp karegi.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={openOwnerWhatsApp}
                  className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm flex items-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" /> Confirm on WhatsApp
                </button>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setFullName("");
                    setPhone("");
                    setNotes("");
                  }}
                  className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm"
                >
                  Book Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-amber-400">
                  Book Your Free Trial
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Sirf 30 second me form bharo — hamari team aapko call karegi.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    WhatsApp Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Select Branch *
                  </label>
                  <select
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.branch_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Interested Plan
                  </label>
                  <select
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
                  >
                    <option value="Monthly">Monthly Plan</option>
                    <option value="Quarterly">Quarterly (3 Months)</option>
                    <option value="Half-Yearly">Half-Yearly (6 Months)</option>
                    <option value="Yearly">Yearly (12 Months)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                  Goal / Preferred Time (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fat loss, Muscle gain, Morning batch..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-yellow-300 via-amber-400 to-amber-600 text-slate-950 font-black py-3.5 rounded-xl text-base shadow-lg shadow-amber-500/30 transition disabled:opacity-50"
              >
                {submitting ? "Booking..." : "Claim My Free Trial →"}
              </button>
            </form>
          )}
        </div>

        {/* Branches & Contact Footer */}
        {branches.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {branches.map((b) => (
              <div
                key={b.id}
                className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 space-y-1.5"
              >
                <p className="font-bold text-amber-400 text-sm">{b.branch_name}</p>
                <p className="text-xs text-slate-400 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{b.address || "Greater Noida, Uttar Pradesh"}</span>
                </p>
                <p className="text-xs text-slate-300 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>+91 {b.phone || "9205297568"}</span>
                </p>
              </div>
            ))}
          </div>
        )}

        <p className="text-center text-xs text-slate-500">
          Owner: Dev Nagar • Call / WhatsApp: +91 9205297568
        </p>
      </div>
    </div>
  );
}