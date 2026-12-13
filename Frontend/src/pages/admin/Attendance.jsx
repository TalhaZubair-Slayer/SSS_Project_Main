
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2, Clock3, BellRing, XCircle, Activity, Hourglass,
  Search, RefreshCw, UserRound, Calendar, MapPin, ShieldCheck,
  X, LogIn, LogOut, AlertTriangle
} from "lucide-react";
import { apiFetch } from "../../utils/api";
import { formatUKDate, formatUKTime } from "../../utils/dateTime";


const normalizeStatus = (record) => {
  const raw = String(record?.attendance_status || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (["on_time", "ontime", "present_on_time"].includes(raw)) return "on_time";
  if (["late", "present_late"].includes(raw)) return "late";
  if (["notified", "late_notified"].includes(raw)) return "notified";
  if (raw === "absent") return "absent";
  if (raw === "review") return "review";

  if (raw === "present") {
    return Number(record?.late_minutes || 0) > 0 ? "late" : "on_time";
  }

  // Completed attendance fallback
  if (record?.check_in_at && record?.check_out_at) {
    return Number(record?.late_minutes || 0) > 0 ? "late" : "on_time";
  }

  if (record?.check_in_at) {
    return Number(record?.late_minutes || 0) > 0 ? "late" : "on_time";
  }

  return "pending";
};


const statusMeta = {
  on_time: { label: "On Time", badge: "bg-status-ontime/10 text-status-ontime dark:text-green-400" },
  late: { label: "Late", badge: "bg-status-late/10 text-status-late dark:text-amber-400" },
  notified: { label: "Notified", badge: "bg-status-upcoming/10 text-status-upcoming dark:text-sky-400" },
  absent: { label: "Absent", badge: "bg-status-absent/10 text-status-absent dark:text-red-400" },
  review: { label: "Review", badge: "bg-primary/10 dark:bg-primary-dark/15 text-primary dark:text-primary-dark" },
  pending: { label: "Pending", badge: "bg-slate-500/10 text-slate-600 dark:text-canvas/70" },
};

const getStaffName = (staff = {}) =>
  [staff.first_name, staff.middle_name, staff.last_name].filter(Boolean).join(" ") ||
  staff.known_as || staff.name || staff.full_name || "Assigned Officer";

const formatStamp = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${formatUKDate(d, { day: "numeric", month: "short", year: "numeric" })}, ${formatUKTime(d)}`;
};

const StatCard = ({ title, value, icon: Icon, iconClass, iconBg }) => (
  <div className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-slate-500 dark:text-canvas/60">{title}</p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-canvas mt-2 tabular-nums">{value}</h2>
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon size={20} className={iconClass} />
      </div>
    </div>
  </div>
);

const TimeCell = ({ label, value }) => (
  <div className="min-w-[145px]">
    <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">{label}</p>
    <p className="text-sm font-medium tabular-nums text-slate-700 dark:text-canvas/85">
      {formatStamp(value)}
    </p>
  </div>
);

const Attendance = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/admin/attendance");
      const payload = res?.data;
      setRecords(Array.isArray(payload) ? payload : payload?.data || []);
    } catch (err) {
      setError(err.message || "Failed to load attendance records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const counts = useMemo(() => {
    const map = { on_time: 0, late: 0, notified: 0, absent: 0, review: 0, pending: 0 };
    records.forEach((r) => {
      const key = normalizeStatus(r);
      if (key in map) map[key] += 1;
      else map.pending += 1;
    });
    return map;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      const st = normalizeStatus(r);
      const assignment = r.shift_assignment || {};
      const staffName = getStaffName(assignment.staff);
      const siteName = assignment.shift?.site?.site_name || "";
      const matchesStatus = statusFilter === "all" || st === statusFilter;
      const matchesQuery = !q ||
        staffName.toLowerCase().includes(q) ||
        siteName.toLowerCase().includes(q) ||
        String(assignment.assignment_code || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [records, search, statusFilter]);

  const runAction = async (type) => {
    if (!selected || acting) return;

    const assignment = selected.shift_assignment || {};
    const assignmentId = assignment.id;
    const shiftId = assignment.shift_id || assignment.shift?.id;
    const siteId = assignment.shift?.site_id || assignment.shift?.site?.id;

    if (!siteId || !shiftId || !assignmentId) {
      setModalError("Missing site, shift, or assignment ID on this record.");
      return;
    }

    if (type === "check-out" && !selected.check_in_at) {
      setModalError("A check-in must be recorded before checkout.");
      return;
    }
    if (type === "check-out" && selected.check_out_at) {
      setModalError("Checkout has already been recorded.");
      return;
    }
    if (type === "late-notification" && !note.trim()) {
      setModalError("Please enter a reason for the late notification.");
      return;
    }

    setActing(true);
    setModalError("");

    try {
      const base = `/admin/sites/${siteId}/shifts/${shiftId}/assignments/${assignmentId}/attendance`;
      const endpointMap = {
        "check-in": `${base}/check-in`,
        "check-out": `${base}/check-out`,
        "late-notification": `${base}/late-notification`,
        "mark-absent": `${base}/mark-absent`,
      };
      const payload = type === "late-notification"
        ? { reason: note.trim() }
        : type === "mark-absent"
          ? { reason: note.trim() || undefined }
          : { notes: note.trim() || undefined };

      await apiFetch(endpointMap[type], {
        method: "POST",
        body: JSON.stringify(payload),
      });

      await loadRecords();
      setSelected(null);
      setNote("");
    } catch (err) {
      setModalError(err.message || "Action failed.");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-2">Operations / Attendance</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary dark:text-primary-dark">Attendance Management</h1>
          <p className="text-sm text-slate-500 dark:text-canvas/55 mt-1.5">Monitor staff check-ins, check-outs, late notifications and absence decisions.</p>
        </div>
        <button type="button" onClick={loadRecords} disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-primary/15 dark:border-primary-dark/20 text-sm font-semibold text-slate-700 dark:text-canvas hover:border-primary dark:hover:border-primary-dark transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-60">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh Records
        </button>
      </div>

      {error && <div className="rounded-xl border border-status-absent/30 bg-status-absent/10 px-4 py-3 text-sm text-status-absent dark:text-red-400">{error}</div>}

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard title="On Time" value={counts.on_time} icon={CheckCircle2} iconClass="text-status-ontime" iconBg="bg-status-ontime/12" />
        <StatCard title="Late" value={counts.late} icon={Clock3} iconClass="text-status-late" iconBg="bg-status-late/12" />
        <StatCard title="Notified" value={counts.notified} icon={BellRing} iconClass="text-status-upcoming" iconBg="bg-status-upcoming/12" />
        <StatCard title="Absent" value={counts.absent} icon={XCircle} iconClass="text-status-absent" iconBg="bg-status-absent/12" />
        <StatCard title="Review" value={counts.review} icon={Activity} iconClass="text-primary dark:text-primary-dark" iconBg="bg-primary/10 dark:bg-primary-dark/15" />
        <StatCard title="Pending" value={counts.pending} icon={Hourglass} iconClass="text-slate-600 dark:text-canvas/75" iconBg="bg-slate-500/10" />
      </div>

      <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-primary/10 dark:border-primary-dark/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-canvas">Attendance Records</h2>
            <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">{filteredRecords.length} {filteredRecords.length === 1 ? "record" : "records"} loaded from the server</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative sm:w-64">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff or site..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-canvas/60 dark:bg-canvas-dark/60 border border-primary/10 dark:border-primary-dark/15 text-sm text-slate-700 dark:text-canvas placeholder:text-slate-400 outline-none focus:border-primary dark:focus:border-primary-dark" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-canvas/60 dark:bg-canvas-dark/60 border border-primary/10 dark:border-primary-dark/15 text-sm text-slate-700 dark:text-canvas outline-none focus:border-primary dark:focus:border-primary-dark cursor-pointer">
              <option value="all">All Statuses</option>
              <option value="on_time">On Time</option>
              <option value="late">Late</option>
              <option value="notified">Notified</option>
              <option value="absent">Absent</option>
              <option value="review">Review</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1050px]">
            <thead>
              <tr className="bg-canvas/50 dark:bg-canvas-dark/40 border-b border-primary/10 dark:border-primary-dark/15">
                {["Staff Member", "Site / Shift", "Check-In", "Check-Out", "Attendance", "GPS Verification", "Actions"].map((heading, idx) => (
                  <th key={heading} className={`px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${idx === 6 ? "text-right" : ""}`}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-canvas/60">Loading attendance records...</td></tr>
              ) : filteredRecords.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500 dark:text-canvas/60">No attendance records match your current search or filter.</td></tr>
              ) : filteredRecords.map((record) => {
                const assignment = record.shift_assignment || {};
                const staff = assignment.staff || {};
                const shift = assignment.shift || {};
                const site = shift.site || {};
                const statusKey = normalizeStatus(record);
                const meta = statusMeta[statusKey] || statusMeta.pending;
                const gpsCount = record.verifications?.length || 0;

                return (
                  <tr key={record.id} className="border-b border-primary/8 dark:border-primary-dark/10 last:border-0 hover:bg-canvas/40 dark:hover:bg-canvas-dark/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-primary-dark/15 flex items-center justify-center shrink-0"><UserRound size={16} className="text-primary dark:text-primary-dark" /></div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-canvas">{getStaffName(staff)}</p>
                          <p className="text-xs font-mono text-slate-400 mt-0.5">{assignment.assignment_code || `#${assignment.id || record.id}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800 dark:text-canvas flex items-center gap-1.5"><MapPin size={13} className="text-slate-400 shrink-0" />{site.site_name || "Site"}</p>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5"><Calendar size={12} />{formatStamp(shift.start_at || shift.start_time || shift.shift_date)}</p>
                    </td>
                    <td className="px-5 py-4"><TimeCell label="Check-in" value={record.check_in_at} /></td>
                    <td className="px-5 py-4"><TimeCell label="Check-out" value={record.check_out_at} /></td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${meta.badge}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />{meta.label}
                      </span>
                      {record.late_minutes > 0 && <p className="text-xs text-status-late mt-0.5">{record.late_minutes} min late</p>}
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-xs font-semibold text-slate-700 dark:text-canvas/85 flex items-center gap-1.5 capitalize"><ShieldCheck size={14} className="text-primary dark:text-primary-dark" />{record.status || "Pending"}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{gpsCount} GPS {gpsCount === 1 ? "check" : "checks"}</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button type="button" onClick={() => { setSelected(record); setNote(""); setModalError(""); }}
                        className="px-3 py-1.5 rounded-lg border border-primary/15 dark:border-primary-dark/20 text-xs font-semibold text-primary dark:text-primary-dark hover:bg-primary/10 dark:hover:bg-primary-dark/15 transition-colors cursor-pointer">Manage</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl bg-primary/5 dark:bg-surface-dark border border-primary/15 dark:border-primary-dark/20 p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">Attendance Policy</p>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-canvas/70 mt-1.5 leading-relaxed">
          Any check-in after the scheduled start is marked late. If no check-in or late notification is received, automatic absence is triggered after 60 minutes. A recorded late notification pauses automatic absence until an administrator decides.
        </p>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="w-full max-w-md bg-surface dark:bg-surface-dark border border-primary/15 dark:border-primary-dark/20 rounded-2xl shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-primary/10 dark:border-primary-dark/15">
              <div>
                <h2 className="text-base font-bold text-slate-800 dark:text-canvas">Manage Attendance</h2>
                <p className="text-xs text-slate-500 dark:text-canvas/55 mt-0.5">{getStaffName(selected.shift_assignment?.staff || {})} · {selected.shift_assignment?.shift?.site?.site_name || "Site"}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-canvas dark:hover:bg-canvas-dark cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-canvas/60 dark:bg-canvas-dark/70 border border-primary/10 p-3">
                  <p className="text-xs text-slate-500 dark:text-canvas/60 mb-1">Check-in Time</p>
                  <p className="text-sm font-semibold text-primary dark:text-primary-dark tabular-nums">{formatStamp(selected.check_in_at)}</p>
                </div>
                <div className="rounded-xl bg-canvas/60 dark:bg-canvas-dark/70 border border-primary/10 p-3">
                  <p className="text-xs text-slate-500 dark:text-canvas/60 mb-1">Check-out Time</p>
                  <p className="text-sm font-semibold text-primary dark:text-primary-dark tabular-nums">{selected.check_out_at ? formatStamp(selected.check_out_at) : "Not checked out yet"}</p>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-xs font-semibold text-slate-600 dark:text-canvas/75">Admin Note / Reason (optional)</span>
                <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)}
                  placeholder="Enter control room note..."
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-canvas/60 dark:bg-canvas-dark/70 border border-primary/15 dark:border-primary-dark/20 text-slate-800 dark:text-canvas placeholder:text-slate-400 outline-none focus:border-primary dark:focus:border-primary-dark" />
              </label>

              {modalError && <div className="rounded-xl border border-status-absent/30 bg-status-absent/10 px-3.5 py-2.5 text-xs text-status-absent dark:text-red-400">{modalError}</div>}

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button type="button" disabled={acting || Boolean(selected.check_in_at)} onClick={() => runAction("check-in")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark text-xs font-semibold hover:opacity-90 disabled:opacity-40 cursor-pointer">
                  <LogIn size={14} />Check In
                </button>
                <button type="button" disabled={acting || !selected.check_in_at || Boolean(selected.check_out_at)} onClick={() => runAction("check-out")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-primary/20 dark:border-primary-dark/25 text-primary dark:text-primary-dark text-xs font-semibold hover:bg-primary/10 disabled:opacity-40 cursor-pointer">
                  <LogOut size={14} />Check Out
                </button>
                <button type="button" disabled={acting || Boolean(selected.check_in_at) || normalizeStatus(selected) === "absent" || selected.shift_assignment?.status === "absent"} onClick={() => runAction("late-notification")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-status-late/12 text-status-late text-xs font-semibold hover:bg-status-late/20 disabled:opacity-40 cursor-pointer">
                  <AlertTriangle size={14} />Log Late Notice
                </button>
                <button type="button" disabled={acting || Boolean(selected.check_in_at) || normalizeStatus(selected) === "absent" || selected.shift_assignment?.status === "absent"} onClick={() => runAction("mark-absent")}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-status-absent/12 text-status-absent text-xs font-semibold hover:bg-status-absent/20 disabled:opacity-40 cursor-pointer">
                  <XCircle size={14} />Mark Absent
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;
