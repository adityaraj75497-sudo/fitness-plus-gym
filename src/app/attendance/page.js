"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Search,
  QrCode,
  CheckCircle2,
  Building2,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ProNav from "../../components/ProNav";

export default function AttendanceProPage() {
  const [branches, setBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [search, setSearch] = useState("");
  const [todayStr, setTodayStr] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadData(dateKey) {
    setLoading(true);
    const [bRes, mRes, aRes] = await Promise.all([
      supabase.from("branches").select("*").order("created_at", { ascending: true }),
      supabase.from("members").select("*").order("full_name", { ascending: true }),
      supabase
        .from("attendance")
        .select("*")
        .eq("check_in_date", dateKey)
        .order("id", { ascending: false }),
    ]);
    setBranches(bRes.data || []);
    setMembers(mRes.data || []);
    setAttendance(aRes.data || []);
    setLoading(false);
  }

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    setTodayStr(today);
    loadData(today);
  }, []);

  const presentSet = useMemo(() => {
    const s = new Set();
    attendance.forEach((a) => s.add(String(a.member_id)));
    return s;
  }, [attendance]);

  const memberMap = useMemo(() => {
    const map = {};
    members.forEach((m) => (map[m.id] = m));
    return map;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const bMatch =
        selectedBranch === "all" ||
        String(m.branch_id) === String(selectedBranch);
      const qMatch =
        !q ||
        String(m.full_name || "").toLowerCase().includes(q) ||
        String(m.phone || "").includes(q);
      return bMatch && qMatch;
    });
  }, [members, selectedBranch, search]);

  async function handleCheckIn(m) {
    if (presentSet.has(String(m.id))) return;
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const { error } = await supabase.from("attendance").insert([
      {
        member_id: m.id,
        branch_id: m.branch_id || null,
        check_in_date: dateStr,
        check_in_time: timeStr,
      },
    ]);
    if (error) {
      alert("Check-in error: " + error.message);
      return;
    }
    loadData(todayStr || dateStr);
  }

  return (
    <ProNav>
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-amber-400">
              Live Attendance
            </h1>
            <p className="text-xs text-slate-400">
              Date: {todayStr || "-"} • Today's Present: {attendance.length}
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              href="/qr"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4" /> QR Gate Posters
            </Link>
          </div>
        </div>

        {/* Search & Branch */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member to mark check-in..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Building2 className="w-4 h-4 text-amber-400" />
            <button
              onClick={() => setSelectedBranch("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                selectedBranch === "all"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              All
            </button>
            {branches.map((b) => (
              <button
                key={b.id}
                onClick={() => setSelectedBranch(String(b.id))}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  String(selectedBranch) === String(b.id)
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-300"
                }`}
              >
                {b.branch_name.replace("Fitness Plus Gym - ", "")}
              </button>
            ))}
          </div>
        </div>

        {/* Two Columns: Quick Mark Check-in + Today's Log */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-amber-400 text-sm uppercase tracking-wider flex items-center gap-2">
              <CalendarCheck className="w-4 h-4" /> Quick Mark Check-in
            </h2>
            {loading ? (
              <p className="text-xs text-slate-500">Loading...</p>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {filteredMembers.map((m) => {
                  const isPresent = presentSet.has(String(m.id));
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-white">{m.full_name}</p>
                        <p className="text-xs text-slate-400">{m.phone}</p>
                      </div>
                      <button
                        disabled={isPresent}
                        onClick={() => handleCheckIn(m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                          isPresent
                            ? "bg-emerald-500/20 text-emerald-400 cursor-default"
                            : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isPresent ? "Present" : "Check-in"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 space-y-3">
            <h2 className="font-bold text-emerald-400 text-sm uppercase tracking-wider">
              Today's Check-ins ({attendance.length})
            </h2>
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-500">Aaj abhi koi check-in nahi hua.</p>
            ) : (
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {attendance.map((a) => {
                  const mem = memberMap[a.member_id];
                  return (
                    <div
                      key={a.id}
                      className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl p-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-white">
                          {mem?.full_name || "Member"}
                        </p>
                        <p className="text-xs text-slate-400">{mem?.phone || "-"}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                        {a.check_in_time || "Present"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </ProNav>
  );
}