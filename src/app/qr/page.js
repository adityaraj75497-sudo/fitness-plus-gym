"use client";
import { useState, useEffect } from "react";
import { Printer } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function BranchQRPostersPage() {
  const [branches, setBranches] = useState([]);
  const [origin, setOrigin] = useState("https://fitness-plus-gym-three.vercel.app");

  useEffect(() => {
    setOrigin(window.location.origin);
    supabase.from("branches").select("*").order("created_at", { ascending: true }).then(({ data }) => {
      setBranches(data || []);
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <h1 className="text-xl font-extrabold">Reception QR Code Posters</h1>
            <p className="text-xs text-slate-500">Print karke har gym ke gate / reception par lagayein</p>
          </div>
          <button onClick={() => window.print()} className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5">
            <Printer className="w-4 h-4" /> Print All QR Posters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {branches.map((b) => {
            const checkinUrl = `${origin}/checkin?branch=${b.id}`;
            const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(checkinUrl)}`;
            return (
              <div key={b.id} className="bg-white border-2 border-slate-900 rounded-3xl p-6 text-center space-y-4 shadow-lg break-inside-avoid">
                <img src="/icon.png" alt="Logo" className="w-16 h-16 rounded-full mx-auto border-2 border-amber-400 shadow" />
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{b.branch_name}</h2>
                  <p className="text-xs font-bold text-indigo-600 uppercase tracking-wide mt-0.5">Scan For Daily Check-In</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-2xl inline-block border">
                  <img src={qrImg} alt={b.branch_name} className="w-52 h-52 mx-auto" />
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Phone Camera se scan karein → Apna Phone No. / Username daalein → Green Pass dikhayein!
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
