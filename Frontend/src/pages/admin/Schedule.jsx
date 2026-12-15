import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, Clock3, MapPin,
  Users, RefreshCw, X, UserPlus, AlertCircle, CheckCircle2,
  BriefcaseBusiness, Search, Building2, UserRound, Pencil,
  Eye, Ban, CalendarClock, Filter, ClipboardCheck
} from "lucide-react";
import { apiFetch } from "../../utils/api";

const parseDateOnly = (value) => {
  if (!value) return new Date(NaN);
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0));
  }
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  }
  return new Date(str);
};

const getWeekStart = (date) => {
  const d = new Date(date);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

const dateKey = (date) => {
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
};

const formatTime = (value) => {
  if (!value) return "--:--";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "--:--" :
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/London", hour: "2-digit", minute: "2-digit"
    }).format(date);
};

const formatDate = (value, options = {}) => {
  if (!value) return "";
  const isDateOnly = (value instanceof Date) || /^\d{4}-\d{2}-\d{2}$/.test(String(value));
  const date = parseDateOnly(value);
  return Number.isNaN(date.getTime()) ? "" :
    new Intl.DateTimeFormat("en-GB", {
      timeZone: isDateOnly ? "UTC" : "Europe/London", ...options
    }).format(date);
};

const getStaffName = (staff) => {
  if (!staff) return "Unknown staff";
  return [staff.first_name, staff.middle_name, staff.last_name]
    .filter(Boolean).join(" ") || staff.known_as || "Unknown staff";
};

const toLocalInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

const getActiveAssignments = (shift) =>
  (shift.assignments || []).filter((a) =>
    ["assigned", "accepted"].includes(a.status)
  );

const getShiftStatus = (shift) => {
  if (shift.status === "cancelled") return "cancelled";
  if (shift.status === "completed") return "completed";
  if (shift.status === "draft") return "draft";
  const required = Number(shift.required_staff_count || 1);
  return getActiveAssignments(shift).length >= required ? "filled" : "open";
};

const statusStyles = {
  open: "bg-status-late/10 text-status-late border-status-late/20",
  filled: "bg-status-ontime/10 text-status-ontime border-status-ontime/20",
  draft: "bg-primary/10 text-primary dark:bg-primary-dark/15 dark:text-primary-dark border-primary/15",
  cancelled: "bg-slate-500/10 text-slate-500 border-slate-500/20",
  completed: "bg-primary/10 text-primary dark:bg-primary-dark/15 dark:text-primary-dark border-primary/15",
};

const inputClass =
  "w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/70 px-3.5 py-2.5 text-sm text-slate-800 dark:text-canvas outline-none transition focus:border-primary dark:focus:border-primary-dark focus:ring-2 focus:ring-primary/10 dark:[color-scheme:dark]";

const cardClass =
  "rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-sm";

const iconClass = "shrink-0 text-primary dark:text-primary-dark";

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-secondary dark:text-secondary-dark">{label}</span>
      {children}
    </label>
  );
}

function StatCard({ label, value, icon: Icon, description }) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-secondary dark:text-secondary-dark">{label}</p>
          <p className="mt-2 text-2xl font-bold text-primary dark:text-primary-dark">{value}</p>
          <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">{description}</p>
        </div>
        <div className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-3">
          <Icon size={20} className={iconClass} />
        </div>
      </div>
    </div>
  );
}

function Schedule() {
  const [fromDate, setFromDate] = useState(() => dateKey(getWeekStart(new Date())));
  const [toDate, setToDate] = useState(() => {
    const end = getWeekStart(new Date());
    end.setDate(end.getDate() + 6);
    return dateKey(end);
  });
  const [sites, setSites] = useState([]);
  const [staff, setStaff] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [positions, setPositions] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [supplierFilter, setSupplierFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [selectedShift, setSelectedShift] = useState(null);
  const [shiftForm, setShiftForm] = useState({
    site_id: "", job_position_id: "", start_at: "", end_at: "",
    required_staff_count: 1, break_minutes: 0, status: "open",
    instructions: "", notes: ""
  });
  const [assignmentForm, setAssignmentForm] = useState({ staff_id: "", notes: "" });

  const rangeStart = useMemo(
    () => fromDate ? new Date(`${fromDate}T00:00:00`) : new Date(NaN),
    [fromDate]
  );

  const weekEnd = useMemo(() => {
    if (!toDate) return new Date(NaN);
    const end = new Date(`${toDate}T00:00:00`);
    end.setDate(end.getDate() + 1);
    return end;
  }, [toDate]);

  const weekDays = useMemo(() => {
    if (!fromDate || !toDate || toDate < fromDate) return [];
    const start = parseDateOnly(fromDate);
    const end = parseDateOnly(toDate);
    const count = Math.round((end - start) / 86400000) + 1;

    return Array.from({ length: count }, (_, i) => {
      const day = new Date(start);
      day.setUTCDate(day.getUTCDate() + i);
      return day;
    });
  }, [fromDate, toDate]);

  const fetchAll = async (path) => {
    let page = 1;
    let results = [];
    let lastPage = 1;
    do {
      const separator = path.includes("?") ? "&" : "?";
      const response = await apiFetch(`${path}${separator}page=${page}`);
      results = results.concat(response.data || []);
      lastPage = Number(response.meta?.last_page || 1);
      page += 1;
    } while (page <= lastPage && page < 100);
    return results;
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [siteList, staffList, supplierList, positionList, attendanceResponse] = await Promise.all([
        fetchAll("/admin/sites"),
        fetchAll("/admin/staff?employment_status=active"),
        fetchAll("/admin/companies?company_type=staff_supplier&status=active"),
        fetchAll("/admin/job-positions?status=active"),
        apiFetch("/admin/attendance")
      ]);

      const shiftLists = await Promise.all(siteList.map(async (site) => {
        const list = await fetchAll(`/admin/sites/${site.id}/shifts`);
        return list.map((shift) => ({ ...shift, site_id: site.id, site: shift.site || site }));
      }));

      const allShifts = shiftLists.flat();

      const detailedShifts = await Promise.all(allShifts.map(async (shift) => {
        try {
          const response = await fetchAll(
            `/admin/sites/${shift.site_id}/shifts/${shift.id}/assignments`
          );
          const assignments = response.length ? response : (shift.assignments || []);
        return {
          ...shift,
          assignments: assignments.map((assignment) => {
            const staffId = assignment.staff_id ?? assignment.staff?.id;
            const staffMember = staffList.find((person) => String(person.id) === String(staffId));
            return {
              ...assignment,
              staff: { ...(staffMember || {}), ...(assignment.staff || {}) }
            };
          })
        };
        } catch {
          return { ...shift, assignments: shift.assignments || [] };
        }
      }));

      setSites(siteList);
      setStaff(staffList);
      setSuppliers(supplierList);
      setPositions(positionList);
      setShifts(detailedShifts);
      setAttendance(attendanceResponse.data || []);
    } catch (e) {
      setError(e.message || "Unable to load schedule data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const attendanceByAssignment = useMemo(() => {
    const map = new Map();
    attendance.forEach((record) => {
      if (record.shift_assignment_id != null) {
        map.set(String(record.shift_assignment_id), record);
      }
    });
    return map;
  }, [attendance]);

  const supplierStaffIds = useMemo(() => new Set(
    staff
      .filter((person) => supplierFilter === "all" || String(person.employer_company_id) === supplierFilter)
      .map((person) => String(person.id))
  ), [staff, supplierFilter]);

  const visibleShifts = useMemo(() => {
    if (!fromDate || !toDate || toDate < fromDate) return [];

    return shifts.filter((shift) => {
    const start = new Date(shift.start_at);
    const end = new Date(shift.end_at);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
    if (!(start < weekEnd && end > rangeStart)) return false;
    if (siteFilter !== "all" && String(shift.site_id) !== siteFilter) return false;
    if (clientFilter !== "all" && String(shift.site?.client_company_id) !== clientFilter) return false;
    if (supplierFilter !== "all" && !(shift.assignments || []).some((assignment) =>
      supplierStaffIds.has(String(assignment.staff_id ?? assignment.staff?.id))
    )) return false;
    if (positionFilter !== "all" && String(shift.job_position_id) !== positionFilter) return false;
    if (statusFilter !== "all" && getShiftStatus(shift) !== statusFilter) return false;

    const term = search.trim().toLowerCase();
    if (term) {
      const names = (shift.assignments || []).map((a) => getStaffName(a.staff)).join(" ");
      const haystack = [
        shift.site?.site_name, shift.site?.client?.company_name,
        shift.job_position?.name, names, shift.id
      ].join(" ").toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
    });
  }, [shifts, fromDate, toDate, rangeStart, weekEnd, siteFilter, clientFilter, supplierFilter, supplierStaffIds, positionFilter, statusFilter, search]);

  const clients = useMemo(() => {
    const unique = new Map();
    sites.forEach((site) => {
      if (site.client_company_id && site.client?.company_name) {
        unique.set(String(site.client_company_id), {
          id: site.client_company_id, name: site.client.company_name
        });
      }
    });
    return [...unique.values()];
  }, [sites]);

  const stats = useMemo(() => {
    const total = visibleShifts.length;
    const open = visibleShifts.filter((s) => getShiftStatus(s) === "open").length;
    const filled = visibleShifts.filter((s) => getShiftStatus(s) === "filled").length;
    const assigned = visibleShifts.reduce((n, s) => n + getActiveAssignments(s).length, 0);
    const unallocated = visibleShifts.reduce((n, s) =>
      n + Math.max(Number(s.required_staff_count || 1) - getActiveAssignments(s).length, 0), 0);
    return { total, open, filled, assigned, unallocated };
  }, [visibleShifts]);

  const weekLabel = fromDate && toDate && toDate >= fromDate
    ? `${formatDate(fromDate, { day: "numeric", month: "short", year: "numeric" })} – ${formatDate(toDate, { day: "numeric", month: "short", year: "numeric" })}`
    : "Choose a valid date range";

  const openCreateModal = () => {
    setSelectedShift(null);
    setShiftForm({
      site_id: siteFilter !== "all" ? siteFilter : "",
      job_position_id: "", start_at: "", end_at: "",
      required_staff_count: 1, break_minutes: 0, status: "open",
      instructions: "", notes: ""
    });
    setError("");
    setModal("create");
  };

  const openEditModal = (shift) => {
    setSelectedShift(shift);
    setShiftForm({
      site_id: String(shift.site_id),
      job_position_id: shift.job_position_id ? String(shift.job_position_id) : "",
      start_at: toLocalInput(shift.start_at),
      end_at: toLocalInput(shift.end_at),
      required_staff_count: shift.required_staff_count || 1,
      break_minutes: shift.break_minutes || 0,
      status: shift.status || "open",
      instructions: shift.instructions || "",
      notes: shift.notes || ""
    });
    setError("");
    setModal("edit");
  };

  const saveShift = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...shiftForm,
        job_position_id: shiftForm.job_position_id || null,
        start_at: new Date(shiftForm.start_at).toISOString(),
        end_at: new Date(shiftForm.end_at).toISOString(),
        required_staff_count: Number(shiftForm.required_staff_count),
        break_minutes: Number(shiftForm.break_minutes)
      };
      const path = selectedShift
        ? `/admin/sites/${selectedShift.site_id}/shifts/${selectedShift.id}`
        : `/admin/sites/${shiftForm.site_id}/shifts`;
      await apiFetch(path, {
        method: selectedShift ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      setModal(null);
      setSuccess(selectedShift ? "Shift updated successfully." : "Shift created successfully.");
      await loadData();
    } catch (e) {
      setError(e.message || "Unable to save shift.");
    } finally {
      setSaving(false);
    }
  };

  const openAssignmentModal = (shift) => {
    setSelectedShift(shift);
    setAssignmentForm({ staff_id: "", notes: "" });
    setError("");
    setModal("assign");
  };

  const assignStaff = async (event) => {
    event.preventDefault();
    if (!selectedShift) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(
        `/admin/sites/${selectedShift.site_id}/shifts/${selectedShift.id}/assignments`,
        { method: "POST", body: JSON.stringify(assignmentForm) }
      );
      setModal(null);
      setSuccess("Staff member assigned successfully.");
      await loadData();
    } catch (e) {
      setError(e.message || "Unable to assign staff.");
    } finally {
      setSaving(false);
    }
  };

  const cancelShift = async (shift) => {
    if (!window.confirm(`Cancel shift #${shift.id}? Existing assignment and attendance history will be preserved.`)) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch(`/admin/sites/${shift.site_id}/shifts/${shift.id}`, {
        method: "PUT", body: JSON.stringify({ status: "cancelled" })
      });
      setModal(null);
      setSuccess("Shift cancelled. Its history has been preserved.");
      await loadData();
    } catch (e) {
      setError(e.message || "Unable to cancel shift.");
    } finally {
      setSaving(false);
    }
  };

  const shiftsForDay = (list, day) => {
    const key = dateKey(day);
    const start = new Date(`${key}T00:00:00`);
    const end = new Date(`${key}T23:59:59.999`);
    return list.filter((s) => new Date(s.start_at) <= end && new Date(s.end_at) >= start);
  };

  const renderShift = (shift, assignment = null) => {
    const status = getShiftStatus(shift);
    const record = assignment
      ? attendanceByAssignment.get(String(assignment.id))
      : null;
    const attendanceLabel = !assignment ? "Unallocated" :
      record?.attendance_status === "late" ? "Late" :
      record?.attendance_status === "on_time" ? "On time" :
      record?.attendance_status === "absent" || assignment.status === "absent" ? "Absent" :
      record?.check_out_at ? "Checked out" :
      record?.check_in_at ? "Checked in" :
      record?.attendance_status === "late_notified" ? "Late notified" :
      record?.is_pending_check_in ? "Awaiting check-in" : "Not checked in";

    return (
      <div key={`${shift.id}-${assignment?.id || "open"}`} className="group rounded-lg border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark p-2 text-left shadow-sm">
        <button type="button" onClick={() => { setSelectedShift(shift); setModal("details"); }}
          className="block w-full text-left">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold text-primary dark:text-primary-dark">
              {formatTime(shift.start_at)}–{formatTime(shift.end_at)}
            </span>
            <span className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize ${statusStyles[status]}`}>
              {status}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] font-semibold text-primary dark:text-primary-dark">
            {shift.job_position?.name || "General staff"}
          </p>
          {assignment && (
            <p className="mt-1 truncate text-[10px] text-secondary dark:text-secondary-dark">
              {getStaffName(assignment.staff)}
            </p>
          )}
          <p className={`mt-1 text-[9px] font-semibold ${
            attendanceLabel === "Late" || attendanceLabel === "Absent"
              ? "text-status-late"
              : attendanceLabel === "On time" || attendanceLabel === "Checked out"
              ? "text-status-ontime" : "text-secondary dark:text-secondary-dark"
          }`}>
            {attendanceLabel}
          </p>
          {record?.check_in_at && (
            <p className="mt-1 text-[9px] text-secondary dark:text-secondary-dark">
              In {formatTime(record.check_in_at)}
              {record.check_out_at ? ` · Out ${formatTime(record.check_out_at)}` : ""}
            </p>
          )}
        </button>
        <div className="mt-2 flex flex-wrap gap-1 border-t border-primary/10 dark:border-primary-dark/15 pt-1.5">
          <button type="button" onClick={() => openEditModal(shift)}
            className="rounded-md px-1.5 py-1 text-[9px] font-semibold text-primary dark:text-primary-dark hover:bg-primary/10">
            <Pencil size={11} className="mr-1 inline" />Edit
          </button>
          <button type="button" onClick={() => openAssignmentModal(shift)}
            className="rounded-md px-1.5 py-1 text-[9px] font-semibold text-primary dark:text-primary-dark hover:bg-primary/10">
            <UserPlus size={11} className="mr-1 inline" />Assign
          </button>
          {status !== "cancelled" && status !== "completed" && (
            <button type="button" onClick={() => cancelShift(shift)}
              className="rounded-md px-1.5 py-1 text-[9px] font-semibold text-status-late hover:bg-status-late/10">
              <Ban size={11} className="mr-1 inline" />Cancel
            </button>
          )}
        </div>
      </div>
    );
  };

  const siteGroups = sites
    .filter((site) => siteFilter === "all" || String(site.id) === siteFilter)
    .filter((site) => clientFilter === "all" || String(site.client_company_id) === clientFilter)
    .map((site) => {
      const siteShifts = visibleShifts.filter((s) => Number(s.site_id) === Number(site.id));
      const rows = new Map();
      siteShifts.forEach((shift) => {
        (shift.assignments || [])
          .filter((assignment) =>
            supplierFilter === "all" ||
            supplierStaffIds.has(String(assignment.staff_id ?? assignment.staff?.id))
          )
          .forEach((assignment) => {
            const staffId = String(assignment.staff_id ?? assignment.staff?.id);
            if (!rows.has(staffId)) {
              const staffMember = staff.find((person) => String(person.id) === staffId) || assignment.staff;
              rows.set(staffId, { staff: staffMember, assignments: [] });
            }
            rows.get(staffId).assignments.push({ shift, assignment });
          });
      });

      const openShifts = supplierFilter !== "all" ? [] : siteShifts.filter((shift) => {
        const active = getActiveAssignments(shift).length;
        return active < Number(shift.required_staff_count || 1) && shift.status !== "cancelled";
      });
      return { site, siteShifts, rows: [...rows.values()], openShifts };
    })
    .filter((group) => group.siteShifts.length > 0);

  return (
    <div className="mx-auto max-w-[1800px] space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Workforce Management</p>
          <h1 className="text-2xl font-bold tracking-tight text-primary dark:text-primary-dark sm:text-3xl">Weekly Schedule</h1>
          <p className="mt-1 text-sm text-secondary dark:text-secondary-dark">Site-based staff roster, shift coverage and attendance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadData} disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-surface dark:bg-surface-dark px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark disabled:opacity-50">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />Refresh
          </button>
          <button type="button" onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white dark:bg-primary-dark dark:text-[#051311]">
            <Plus size={17} />Create Shift
          </button>
        </div>
      </div>

      {error && !modal && (
        <div className="flex items-center gap-2 rounded-xl border border-status-late/20 bg-status-late/10 p-3 text-sm text-status-late">
          <AlertCircle size={17} />{error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-status-ontime/20 bg-status-ontime/10 p-3 text-sm text-status-ontime">
          <CheckCircle2 size={17} />{success}
          <button type="button" onClick={() => setSuccess("")} className="ml-auto"><X size={15} /></button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total Shifts" value={stats.total} icon={CalendarDays} description="Selected date range" />
        <StatCard label="Open Shifts" value={stats.open} icon={AlertCircle} description="Need allocation" />
        <StatCard label="Filled Shifts" value={stats.filled} icon={CheckCircle2} description="Fully allocated" />
        <StatCard label="Staff Assigned" value={stats.assigned} icon={Users} description="Active assignments" />
        <StatCard label="Open Positions" value={stats.unallocated} icon={UserPlus} description="Still required" />
      </div>

      <section className={`${cardClass} p-4`}>
        <div className="space-y-4">
          <div className="flex flex-col gap-3 border-b border-primary/10 dark:border-primary-dark/15 pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="grid w-full grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-end lg:w-auto">
              <div className="grid grid-cols-2 gap-2.5 sm:flex sm:items-end">
                <Field label="From date">
                  <input type="date" value={fromDate} max={toDate || undefined}
                    onChange={(e) => setFromDate(e.target.value)} className={inputClass} />
                </Field>
                <Field label="To date">
                  <input type="date" value={toDate} min={fromDate || undefined}
                    onChange={(e) => setToDate(e.target.value)} className={inputClass} />
                </Field>
              </div>
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1 sm:flex-initial">
                  <p className="mb-1.5 text-xs font-semibold text-secondary dark:text-secondary-dark">Selected period</p>
                  <p className="truncate rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/40 dark:bg-canvas-dark/40 px-3.5 py-2.5 text-xs font-bold text-primary dark:text-primary-dark">{weekLabel}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button type="button" onClick={() => {
                    const start = parseDateOnly(fromDate);
                    const end = parseDateOnly(toDate);
                    start.setUTCDate(start.getUTCDate() - 7);
                    end.setUTCDate(end.getUTCDate() - 7);
                    setFromDate(dateKey(start));
                    setToDate(dateKey(end));
                  }} className="rounded-xl border border-primary/15 dark:border-primary-dark/20 p-2.5 text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10" title="Previous 7 days"><ChevronLeft size={18} /></button>
                  <button type="button" onClick={() => {
                    const start = parseDateOnly(fromDate);
                    const end = parseDateOnly(toDate);
                    start.setUTCDate(start.getUTCDate() + 7);
                    end.setUTCDate(end.getUTCDate() + 7);
                    setFromDate(dateKey(start));
                    setToDate(dateKey(end));
                  }} className="rounded-xl border border-primary/15 dark:border-primary-dark/20 p-2.5 text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10" title="Next 7 days"><ChevronRight size={18} /></button>
                </div>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center lg:ml-auto">
              <button type="button" onClick={() => {
                const today = dateKey(new Date());
                setFromDate(today);
                setToDate(today);
              }} className="w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 px-4 py-2.5 text-center text-xs font-bold text-primary dark:text-primary-dark transition hover:bg-primary/10 dark:hover:bg-primary-dark/15 sm:w-auto">Today</button>
              <button type="button" onClick={() => {
                const start = getWeekStart(new Date());
                const end = new Date(start);
                end.setDate(end.getDate() + 6);
                setFromDate(dateKey(start));
                setToDate(dateKey(end));
              }} className="w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 px-4 py-2.5 text-center text-xs font-bold text-primary dark:text-primary-dark transition hover:bg-primary/10 dark:hover:bg-primary-dark/15 sm:w-auto">This week</button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff, site..."
                className={`${inputClass} pl-9`} />
            </div>
            <select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className={inputClass}>
              <option value="all">All clients</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)} className={inputClass}>
              <option value="all">All suppliers / officers</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>{supplier.company_name}</option>
              ))}
            </select>
            <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)} className={inputClass}>
              <option value="all">All sites</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
            </select>
            <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)} className={inputClass}>
              <option value="all">All positions</option>
              {positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
              <option value="all">All statuses</option>
              {["open", "filled", "draft", "cancelled", "completed"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className={`${cardClass} flex min-h-[250px] flex-col items-center justify-center gap-3 p-10`}>
          <RefreshCw size={26} className={`${iconClass} animate-spin`} />
          <p className="text-sm font-semibold text-primary dark:text-primary-dark">Loading schedule...</p>
          <p className="text-xs text-secondary dark:text-secondary-dark">Loading sites, staff, shifts and attendance.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {siteGroups.map(({ site, siteShifts, rows, openShifts }) => (
            <section key={site.id} className={`${cardClass} overflow-hidden`}>
              <div className="flex flex-col justify-between gap-3 border-b border-primary/10 dark:border-primary-dark/15 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Building2 size={18} className={iconClass} />
                    <h2 className="font-bold text-primary dark:text-primary-dark">{site.site_name}</h2>
                    {site.site_code && <span className="text-[10px] text-secondary dark:text-secondary-dark">#{site.site_code}</span>}
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-secondary dark:text-secondary-dark">
                    <MapPin size={12} />
                    {[site.address_line_1, site.city, site.postcode].filter(Boolean).join(", ") || "Address not available"}
                  </p>
                  {site.client?.company_name && <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">Client: {site.client.company_name}</p>}
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-dark">
                  <CalendarClock size={15} />{siteShifts.length} shifts · {rows.length} staff
                  <button type="button" onClick={() => { setShiftForm((f) => ({ ...f, site_id: String(site.id) })); openCreateModal(); }}
                    className="ml-2 rounded-lg bg-primary/10 px-3 py-2 dark:bg-primary-dark/15">Add shift</button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] border-collapse">
                  <thead>
                    <tr className="bg-canvas/60 dark:bg-canvas-dark/60">
                      <th className="sticky left-0 z-10 w-[220px] border-b border-r border-primary/10 bg-canvas/90 px-3 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-secondary dark:bg-canvas-dark/90 dark:text-secondary-dark">Staff member</th>
                      {weekDays.map((day) => (
                        <th key={dateKey(day)} className={`min-w-[125px] border-b border-primary/10 px-2 py-3 text-center ${dateKey(day) === dateKey(new Date()) ? "bg-primary/5" : ""}`}>
                          <span className="block text-[10px] font-bold uppercase text-secondary dark:text-secondary-dark">{formatDate(day, { weekday: "short" })}</span>
                          <span className="mt-1 block text-sm font-bold text-primary dark:text-primary-dark">{formatDate(day, { day: "numeric", month: "short" })}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, index) => (
                      <tr key={row.staff?.id || index} className="border-b border-primary/10 dark:border-primary-dark/10">
                        <td className="sticky left-0 z-10 border-r border-primary/10 bg-surface px-3 py-3 align-top dark:bg-surface-dark">
                          <div className="flex items-start gap-2">
                            <div className="rounded-lg bg-primary/10 p-2 dark:bg-primary-dark/15"><UserRound size={15} className={iconClass} /></div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-primary dark:text-primary-dark">{getStaffName(row.staff)}</p>
                              <p className="mt-1 truncate text-[10px] text-secondary dark:text-secondary-dark">{row.staff?.job_position?.name || row.staff?.staff_code || "Staff"}</p>
                              {row.staff?.phone && <p className="mt-1 text-[10px] text-secondary dark:text-secondary-dark">{row.staff.phone}</p>}
                            </div>
                          </div>
                        </td>
                        {weekDays.map((day) => {
                          const dayShifts = shiftsForDay(row.assignments.map((x) => x.shift), day);
                          const items = row.assignments.filter((x) => dayShifts.some((s) => s.id === x.shift.id));
                          return (
                            <td key={dateKey(day)} className="border-r border-primary/10 p-1.5 align-top">
                              <div className="min-h-[76px] space-y-1.5">
                                {items.length ? items.map((item) => renderShift(item.shift, item.assignment)) :
                                  <div className="flex min-h-[65px] items-center justify-center rounded-lg bg-canvas/30 text-[10px] text-secondary/70 dark:bg-canvas-dark/30">—</div>}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    <tr className="border-t-2 border-dashed border-primary/20 bg-primary/[0.025] dark:bg-primary-dark/[0.04]">
                      <td className="sticky left-0 z-10 border-r border-primary/10 bg-canvas/90 px-3 py-3 align-top dark:bg-canvas-dark/90">
                        <div className="flex items-center gap-2">
                          <div className="rounded-lg bg-status-late/10 p-2"><UserPlus size={15} className="text-status-late" /></div>
                          <div>
                            <p className="text-xs font-bold text-primary dark:text-primary-dark">Unallocated shifts</p>
                            <p className="text-[10px] text-secondary dark:text-secondary-dark">Staff required</p>
                          </div>
                        </div>
                      </td>
                      {weekDays.map((day) => {
                        const dayOpen = openShifts.filter((s) => shiftsForDay([s], day).length);
                        return (
                          <td key={dateKey(day)} className="border-r border-primary/10 p-1.5 align-top">
                            <div className="min-h-[76px] space-y-1.5">
                              {dayOpen.length ? dayOpen.map((shift) => renderShift(shift)) :
                                <div className="flex min-h-[65px] items-center justify-center text-[10px] text-secondary/70">—</div>}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
              {!siteShifts.length && <p className="p-5 text-sm text-secondary">No shifts at this site for the selected dates.</p>}
            </section>
          ))}

          {!siteGroups.length && (
            <div className={`${cardClass} flex flex-col items-center justify-center px-5 py-16 text-center`}>
              <CalendarDays size={32} className={iconClass} />
              <h3 className="mt-4 font-bold text-primary dark:text-primary-dark">No shifts found</h3>
              <p className="mt-1 max-w-sm text-sm text-secondary dark:text-secondary-dark">No shifts match the selected dates and filters.</p>
              <button type="button" onClick={openCreateModal} className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white dark:bg-primary-dark dark:text-[#051311]">
                <Plus size={15} className="mr-1 inline" />Create a shift
              </button>
            </div>
          )}
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-5">
          <div className={`${cardClass} vigil-scroll my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto p-5 shadow-2xl sm:p-6`}>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-secondary dark:text-secondary-dark">
                  {modal === "create" ? "New schedule" : modal === "edit" ? "Update schedule" : modal === "assign" ? "Staff allocation" : "Shift information"}
                </p>
                <h2 className="text-xl font-bold text-primary dark:text-primary-dark">
                  {modal === "create" ? "Create New Shift" : modal === "edit" ? "Edit Shift" : modal === "assign" ? "Assign Staff" : `Shift #${selectedShift?.id}`}
                </h2>
                <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">
                  {selectedShift?.site?.site_name || "Configure shift details and staff coverage."}
                </p>
              </div>
              <button type="button" onClick={() => { setModal(null); setError(""); }} className="rounded-xl border border-primary/15 p-2"><X size={18} /></button>
            </div>

            {error && <div className="mb-4 rounded-xl border border-status-late/20 bg-status-late/10 p-3 text-sm text-status-late">{error}</div>}

            {(modal === "create" || modal === "edit") && (
              <form onSubmit={saveShift} className="space-y-4">
                <Field label="Site">
                  <select required disabled={modal === "edit"} value={shiftForm.site_id} onChange={(e) => setShiftForm((f) => ({ ...f, site_id: e.target.value }))} className={inputClass}>
                    <option value="">Select site</option>
                    {sites.filter((s) => s.status === "active").map((s) => <option key={s.id} value={s.id}>{s.site_name}</option>)}
                  </select>
                </Field>
                <Field label="Job position">
                  <select value={shiftForm.job_position_id} onChange={(e) => setShiftForm((f) => ({ ...f, job_position_id: e.target.value }))} className={inputClass}>
                    <option value="">General / any suitable position</option>
                    {positions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Start date and time"><input required type="datetime-local" value={shiftForm.start_at} onChange={(e) => setShiftForm((f) => ({ ...f, start_at: e.target.value }))} className={inputClass} /></Field>
                  <Field label="End date and time"><input required type="datetime-local" value={shiftForm.end_at} onChange={(e) => setShiftForm((f) => ({ ...f, end_at: e.target.value }))} className={inputClass} /></Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Required staff"><input required type="number" min="1" max="1000" value={shiftForm.required_staff_count} onChange={(e) => setShiftForm((f) => ({ ...f, required_staff_count: e.target.value }))} className={inputClass} /></Field>
                  <Field label="Break (minutes)"><input type="number" min="0" value={shiftForm.break_minutes} onChange={(e) => setShiftForm((f) => ({ ...f, break_minutes: e.target.value }))} className={inputClass} /></Field>
                </div>
                <Field label="Status">
                  <select value={shiftForm.status} onChange={(e) => setShiftForm((f) => ({ ...f, status: e.target.value }))} className={inputClass}>
                    <option value="open">Open</option><option value="draft">Draft</option>
                  </select>
                </Field>
                <Field label="Staff instructions"><textarea rows="3" value={shiftForm.instructions} onChange={(e) => setShiftForm((f) => ({ ...f, instructions: e.target.value }))} className={inputClass} /></Field>
                <Field label="Internal notes"><textarea rows="2" value={shiftForm.notes} onChange={(e) => setShiftForm((f) => ({ ...f, notes: e.target.value }))} className={inputClass} /></Field>
                <div className="flex justify-end gap-2 border-t border-primary/10 pt-4">
                  <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-primary/15 px-4 py-2.5 text-sm font-semibold">Cancel</button>
                  <button disabled={saving} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]">{saving ? "Saving..." : modal === "edit" ? "Save Changes" : "Create Shift"}</button>
                </div>
              </form>
            )}

            {modal === "assign" && (
              <form onSubmit={assignStaff} className="space-y-4">
                <div className="rounded-xl bg-primary/5 p-3 dark:bg-primary-dark/10">
                  <p className="text-sm font-bold text-primary dark:text-primary-dark">{selectedShift?.job_position?.name || "General staff"}</p>
                  <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">{formatDate(selectedShift?.start_at, { weekday: "short", day: "numeric", month: "short" })} · {formatTime(selectedShift?.start_at)} – {formatTime(selectedShift?.end_at)}</p>
                </div>
                <Field label="Select active staff">
                  <select required value={assignmentForm.staff_id} onChange={(e) => setAssignmentForm((f) => ({ ...f, staff_id: e.target.value }))} className={inputClass}>
                    <option value="">Choose staff member</option>
                    {staff.filter((person) => !selectedShift?.assignments?.some((a) => Number(a.staff_id) === Number(person.id) && !["cancelled", "declined", "absent"].includes(a.status))).map((person) => (
                      <option key={person.id} value={person.id}>{getStaffName(person)} {person.staff_code ? `(${person.staff_code})` : ""}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Assignment notes"><textarea rows="3" value={assignmentForm.notes} onChange={(e) => setAssignmentForm((f) => ({ ...f, notes: e.target.value }))} className={inputClass} /></Field>
                <p className="rounded-xl bg-canvas/50 p-3 text-xs text-secondary dark:bg-canvas-dark/50">The server checks availability, job position, site restrictions and overlapping shifts before assigning.</p>
                <div className="flex justify-end gap-2 border-t border-primary/10 pt-4">
                  <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-primary/15 px-4 py-2.5 text-sm font-semibold">Cancel</button>
                  <button disabled={saving || !assignmentForm.staff_id} className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]">{saving ? "Assigning..." : "Assign Staff"}</button>
                </div>
              </form>
            )}

            {modal === "details" && selectedShift && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-canvas/50 p-3 dark:bg-canvas-dark/50"><p className="text-[10px] text-secondary">Position</p><p className="mt-1 text-sm font-semibold text-primary dark:text-primary-dark">{selectedShift.job_position?.name || "General staff"}</p></div>
                  <div className="rounded-xl bg-canvas/50 p-3 dark:bg-canvas-dark/50"><p className="text-[10px] text-secondary">Status</p><p className="mt-1 text-sm font-semibold capitalize text-primary dark:text-primary-dark">{getShiftStatus(selectedShift)}</p></div>
                  <div className="rounded-xl bg-canvas/50 p-3 dark:bg-canvas-dark/50"><p className="text-[10px] text-secondary">Start</p><p className="mt-1 text-sm font-semibold text-primary dark:text-primary-dark">{formatDate(selectedShift.start_at, { day: "numeric", month: "short", year: "numeric" })} {formatTime(selectedShift.start_at)}</p></div>
                  <div className="rounded-xl bg-canvas/50 p-3 dark:bg-canvas-dark/50"><p className="text-[10px] text-secondary">End</p><p className="mt-1 text-sm font-semibold text-primary dark:text-primary-dark">{formatDate(selectedShift.end_at, { day: "numeric", month: "short", year: "numeric" })} {formatTime(selectedShift.end_at)}</p></div>
                </div>
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-secondary">Staff assignments</h3>
                  {(selectedShift.assignments || []).length ? selectedShift.assignments.map((a) => {
                    const record = attendanceByAssignment.get(String(a.id));
                    return <div key={a.id} className="mb-2 flex items-center justify-between gap-3 rounded-xl border border-primary/10 p-3">
                      <div><p className="text-sm font-semibold text-primary dark:text-primary-dark">{getStaffName(a.staff)}</p><p className="mt-1 text-xs text-secondary dark:text-secondary-dark capitalize">Assignment: {a.status}</p></div>
                      <div className="text-right text-[10px] text-secondary dark:text-secondary-dark"><p>{record?.attendance_status || "No attendance"}</p><p>{record?.check_in_at ? `In ${formatTime(record.check_in_at)}` : "No check-in"}</p><p>{record?.check_out_at ? `Out ${formatTime(record.check_out_at)}` : ""}</p></div>
                    </div>;
                  }) : <p className="text-sm text-secondary">No staff assigned yet.</p>}
                </div>
                {selectedShift.instructions && <div><p className="text-xs font-bold text-secondary">Instructions</p><p className="mt-1 whitespace-pre-wrap text-sm text-primary dark:text-primary-dark">{selectedShift.instructions}</p></div>}
                <div className="flex flex-wrap justify-end gap-2 border-t border-primary/10 pt-4">
                  <button type="button" onClick={() => openAssignmentModal(selectedShift)} className="rounded-xl border border-primary/15 px-3 py-2 text-sm font-semibold"><UserPlus size={14} className="mr-1 inline" />Assign</button>
                  <button type="button" onClick={() => openEditModal(selectedShift)} className="rounded-xl border border-primary/15 px-3 py-2 text-sm font-semibold"><Pencil size={14} className="mr-1 inline" />Edit</button>
                  {getShiftStatus(selectedShift) !== "cancelled" && getShiftStatus(selectedShift) !== "completed" && <button type="button" onClick={() => cancelShift(selectedShift)} className="rounded-xl border border-status-late/20 px-3 py-2 text-sm font-semibold text-status-late"><Ban size={14} className="mr-1 inline" />Cancel shift</button>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Schedule;
