
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock3,
  MapPin,
  Users,
  RefreshCw,
  X,
  UserPlus,
  AlertCircle,
  CheckCircle2,
  BriefcaseBusiness,
  Search,
  CalendarClock,
  Building2,
  UserRound,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

const getWeekStart = (date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};

const dateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatTime = (value) => {
  if (!value) return "--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatDate = (value, options = {}) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    ...options,
  }).format(date);
};

const getStaffName = (staff) => {
  if (!staff) return "Unknown staff";

  return (
    [staff.first_name, staff.middle_name, staff.last_name]
      .filter(Boolean)
      .join(" ") ||
    staff.known_as ||
    "Unknown staff"
  );
};

const getShiftStatus = (shift) => {
  if (shift.status === "cancelled") return "cancelled";
  if (shift.status === "completed") return "completed";
  if (shift.status === "draft") return "draft";

  const assignments = (shift.assignments || []).filter((item) =>
    ["assigned", "accepted"].includes(item.status)
  );

  return assignments.length >= Number(shift.required_staff_count || 1)
    ? "filled"
    : "open";
};

const statusStyles = {
  open: "bg-status-late/10 text-status-late border-status-late/20",
  filled: "bg-status-ontime/10 text-status-ontime border-status-ontime/20",
  draft: "bg-primary/10 text-primary dark:bg-primary-dark/15 dark:text-primary-dark border-primary/15",
  cancelled: "bg-slate-500/10 text-slate-500 dark:text-slate-300 border-slate-500/20",
  completed: "bg-primary/10 text-primary dark:bg-primary-dark/15 dark:text-primary-dark border-primary/15",
};

const inputClass =
  "w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/70 px-3.5 py-2.5 text-sm text-slate-800 dark:text-canvas placeholder:text-slate-400 dark:placeholder:text-canvas/40 outline-none transition focus:border-primary dark:focus:border-primary-dark focus:ring-2 focus:ring-primary/10 dark:focus:ring-primary-dark/10";

const cardClass =
  "rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-sm";

const iconClass = "shrink-0 text-primary dark:text-primary-dark";

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-secondary dark:text-secondary-dark">
        {label}
      </span>
      {children}
    </label>
  );
}

function StatCard({ label, value, icon: Icon, description, accent }) {
  return (
    <div className={`${cardClass} group p-4 transition hover:-translate-y-0.5 hover:shadow-md`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-secondary dark:text-secondary-dark">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-primary dark:text-primary-dark">
            {value}
          </p>
          <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">
            {description}
          </p>
        </div>

        <div className={`rounded-xl border p-3 ${accent || "bg-primary/10 dark:bg-primary-dark/15 border-primary/10 dark:border-primary-dark/15"}`}>
          <Icon size={20} className={iconClass} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

function IconButton({ children, onClick, label, disabled = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 text-primary dark:text-primary-dark transition hover:bg-primary/10 dark:hover:bg-primary-dark/15 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Schedule({}) {
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [sites, setSites] = useState([]);
  const [staff, setStaff] = useState([]);
  const [positions, setPositions] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [selectedShift, setSelectedShift] = useState(null);

  const [shiftForm, setShiftForm] = useState({
    site_id: "",
    job_position_id: "",
    start_at: "",
    end_at: "",
    required_staff_count: 1,
    break_minutes: 0,
    status: "open",
    instructions: "",
    notes: "",
  });

  const [assignmentForm, setAssignmentForm] = useState({
    staff_id: "",
    notes: "",
  });

  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(weekStart);
        date.setDate(date.getDate() + index);
        return date;
      }),
    [weekStart]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [siteResponse, staffResponse, positionResponse] =
        await Promise.all([
          apiFetch("/admin/sites"),
          apiFetch("/admin/staff?employment_status=active"),
          apiFetch("/admin/job-positions?status=active"),
        ]);

      const siteList = siteResponse.data || [];
      setSites(siteList);
      setStaff(staffResponse.data || []);
      setPositions(positionResponse.data || []);

      const shiftResponses = await Promise.all(
        siteList.map(async (site) => {
          try {
            const response = await apiFetch(
              `/admin/sites/${site.id}/shifts`
            );

            return (response.data || []).map((shift) => ({
              ...shift,
              site_id: site.id,
              site: shift.site || site,
            }));
          } catch {
            return [];
          }
        })
      );

      const allShifts = shiftResponses.flat();

      const shiftsWithAssignments = await Promise.all(
        allShifts.map(async (shift) => {
          try {
            const response = await apiFetch(
              `/admin/sites/${shift.site_id}/shifts/${shift.id}/assignments`
            );

            return {
              ...shift,
              assignments: response.data || [],
            };
          } catch {
            return {
              ...shift,
              assignments: shift.assignments || [],
            };
          }
        })
      );

      setShifts(shiftsWithAssignments);
    } catch (err) {
      setError(err.message || "Unable to load schedule data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visibleShifts = useMemo(() => {
    const start = dateKey(weekStart);
    const endDate = new Date(weekStart);
    endDate.setDate(endDate.getDate() + 7);
    const end = dateKey(endDate);

    return shifts.filter((shift) => {
      const shiftDate = String(shift.start_at || "").slice(0, 10);
      const status = getShiftStatus(shift);
      const siteName = shift.site?.site_name || "";

      return (
        shiftDate >= start &&
        shiftDate < end &&
        (siteFilter === "all" || String(shift.site_id) === siteFilter) &&
        (statusFilter === "all" || status === statusFilter) &&
        (!search ||
          siteName.toLowerCase().includes(search.toLowerCase()) ||
          (shift.job_position?.name || "")
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          (shift.assignments || []).some((assignment) =>
            getStaffName(assignment.staff)
              .toLowerCase()
              .includes(search.toLowerCase())
          ))
      );
    });
  }, [shifts, weekStart, siteFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const open = visibleShifts.filter(
      (shift) => getShiftStatus(shift) === "open"
    ).length;

    const filled = visibleShifts.filter(
      (shift) => getShiftStatus(shift) === "filled"
    ).length;

    const assigned = visibleShifts.reduce(
      (total, shift) =>
        total +
        (shift.assignments || []).filter((item) =>
          ["assigned", "accepted"].includes(item.status)
        ).length,
      0
    );

    const required = visibleShifts.reduce(
      (total, shift) => total + Number(shift.required_staff_count || 1),
      0
    );

    return {
      total: visibleShifts.length,
      open,
      filled,
      assigned,
      unallocated: Math.max(required - assigned, 0),
    };
  }, [visibleShifts]);

  const openCreateModal = () => {
    const firstDay = dateKey(weekStart);

    setShiftForm({
      site_id: sites.find((site) => site.status === "active")?.id || "",
      job_position_id: "",
      start_at: `${firstDay}T08:00`,
      end_at: `${firstDay}T20:00`,
      required_staff_count: 1,
      break_minutes: 0,
      status: "open",
      instructions: "",
      notes: "",
    });

    setError("");
    setModal("create");
  };

  const createShift = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const { site_id, start_at, end_at, ...rest } = shiftForm;

      if (!site_id) throw new Error("Please select a site.");
      if (new Date(end_at) <= new Date(start_at)) {
        throw new Error("End time must be after start time.");
      }

      await apiFetch(`/admin/sites/${site_id}/shifts`, {
        method: "POST",
        body: JSON.stringify({
          ...rest,
          job_position_id: rest.job_position_id || null,
          start_at: new Date(start_at).toISOString(),
          end_at: new Date(end_at).toISOString(),
          required_staff_count: Number(rest.required_staff_count),
          break_minutes: Number(rest.break_minutes),
        }),
      });

      setModal(null);
      setSuccess("Shift created successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create shift.");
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
    if (!selectedShift || !assignmentForm.staff_id) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await apiFetch(
        `/admin/sites/${selectedShift.site_id}/shifts/${selectedShift.id}/assignments`,
        {
          method: "POST",
          body: JSON.stringify({
            staff_id: Number(assignmentForm.staff_id),
            notes: assignmentForm.notes,
          }),
        }
      );

      setModal(null);
      setSuccess("Staff member assigned successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to assign staff.");
    } finally {
      setSaving(false);
    }
  };

  const changeShiftStatus = async (shift, status) => {
    if (!window.confirm(`Change this shift status to ${status}?`)) return;

    setError("");
    setSuccess("");

    try {
      await apiFetch(
        `/admin/sites/${shift.site_id}/shifts/${shift.id}`,
        {
          method: "PUT",
          body: JSON.stringify({ status }),
        }
      );

      setSuccess("Shift status updated.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to update shift.");
    }
  };

  const previousWeek = () => {
    setWeekStart((current) => {
      const date = new Date(current);
      date.setDate(date.getDate() - 7);
      return date;
    });
  };

  const nextWeek = () => {
    setWeekStart((current) => {
      const date = new Date(current);
      date.setDate(date.getDate() + 7);
      return date;
    });
  };

  const weekLabel = `${formatDate(weekStart, {
    day: "numeric",
    month: "short",
  })} – ${formatDate(
    new Date(weekStart.getTime() + 6 * 86400000),
    { day: "numeric", month: "short", year: "numeric" }
  )}`;

  const renderShift = (shift) => {
    const assignments = (shift.assignments || []).filter((item) =>
      ["assigned", "accepted"].includes(item.status)
    );

    const status = getShiftStatus(shift);
    const required = Number(shift.required_staff_count || 1);
    const remaining = Math.max(required - assignments.length, 0);
    const progress = Math.min((assignments.length / required) * 100, 100);

    return (
      <article
        key={shift.id}
        className="group overflow-hidden rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/40 dark:bg-canvas-dark/40 transition hover:border-primary/25 dark:hover:border-primary-dark/30 hover:shadow-md"
      >
        <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 dark:bg-primary-dark/15 p-1.5">
                  <BriefcaseBusiness size={15} className={iconClass} />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary dark:text-secondary-dark">
                  Shift #{shift.id}
                </span>
              </div>

              <h3 className="font-bold text-sm text-primary dark:text-primary-dark">
                {shift.job_position?.name || "General Staff"}
              </h3>
            </div>

            <span
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${statusStyles[status]}`}
            >
              {status}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-primary/5 dark:bg-primary-dark/10 px-3 py-2.5">
            <Clock3 size={16} className={iconClass} />
            <span className="text-sm font-semibold text-primary dark:text-primary-dark">
              {formatTime(shift.start_at)} – {formatTime(shift.end_at)}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-secondary dark:text-secondary-dark">
                STAFF ALLOCATION
              </span>
              <span className="text-xs font-bold text-primary dark:text-primary-dark">
                {assignments.length}/{required}
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-primary/10 dark:bg-primary-dark/15">
              <div
                className="h-full rounded-full bg-primary dark:bg-primary-dark transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            {assignments.map((assignment) => (
              <div
                key={assignment.id}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15">
                    <UserRound size={13} className={iconClass} />
                  </div>
                  <span className="truncate text-xs font-medium text-primary dark:text-primary-dark">
                    {getStaffName(assignment.staff)}
                  </span>
                </div>

                <span className="text-[10px] capitalize text-secondary dark:text-secondary-dark">
                  {assignment.status}
                </span>
              </div>
            ))}

            {remaining > 0 && status !== "cancelled" && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-primary/20 dark:border-primary-dark/20 px-3 py-2">
                <div className="flex items-center gap-2">
                  <AlertCircle size={14} className="text-status-late" />
                  <span className="text-xs font-medium text-secondary dark:text-secondary-dark">
                    {remaining} position{remaining !== 1 ? "s" : ""} open
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openAssignmentModal(shift)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-primary dark:text-primary-dark transition hover:bg-primary/10 dark:hover:bg-primary-dark/15"
                >
                  <UserPlus size={14} className="text-primary dark:text-primary-dark" />
                  Assign
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-primary/10 dark:border-primary-dark/15 bg-primary/[0.025] dark:bg-primary-dark/[0.04] px-4 py-2.5">
          <span className="text-[10px] font-medium text-secondary dark:text-secondary-dark">
            {assignments.length} of {required} allocated
          </span>

          {status !== "cancelled" && status !== "completed" && (
            <button
              type="button"
              onClick={() => changeShiftStatus(shift, "cancelled")}
              className="text-[11px] font-semibold text-status-late transition hover:underline"
            >
              Cancel shift
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Workforce Management
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-primary dark:text-primary-dark sm:text-3xl">
            Schedule
          </h1>
          <p className="mt-1 text-sm text-secondary dark:text-secondary-dark">
            Manage shifts, site coverage and staff assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-surface dark:bg-surface-dark px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={`${iconClass} ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
          >
            <Plus size={17} className="text-white dark:text-[#051311]" />
            Create Shift
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && !modal && (
        <div className="flex items-center gap-2 rounded-xl border border-status-late/20 bg-status-late/10 p-3 text-sm text-status-late">
          <AlertCircle size={17} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-status-ontime/20 bg-status-ontime/10 p-3 text-sm text-status-ontime">
          <CheckCircle2 size={17} className="shrink-0" />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto rounded-lg p-1 transition hover:bg-status-ontime/10"
            aria-label="Dismiss notification"
          >
            <X size={15} className="text-status-ontime" />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total Shifts"
          value={stats.total}
          icon={CalendarDays}
          description="Selected week"
        />
        <StatCard
          label="Open Shifts"
          value={stats.open}
          icon={AlertCircle}
          description="Require staff"
          accent="bg-status-late/10 border-status-late/15"
        />
        <StatCard
          label="Filled Shifts"
          value={stats.filled}
          icon={CheckCircle2}
          description="Fully allocated"
          accent="bg-status-ontime/10 border-status-ontime/15"
        />
        <StatCard
          label="Staff Assigned"
          value={stats.assigned}
          icon={Users}
          description="Active assignments"
        />
        <StatCard
          label="Open Positions"
          value={stats.unallocated}
          icon={UserPlus}
          description="Staff still required"
          accent="bg-status-late/10 border-status-late/15"
        />
      </div>

      {/* Week navigation and filters */}
      <div className={`${cardClass} p-4`}>
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <IconButton onClick={previousWeek} label="Previous week">
              <ChevronLeft size={19} className={iconClass} />
            </IconButton>

            <div className="min-w-[160px]">
              <p className="text-sm font-bold text-primary dark:text-primary-dark">
                {weekLabel}
              </p>
              <p className="text-xs text-secondary dark:text-secondary-dark">
                Weekly schedule
              </p>
            </div>

            <IconButton onClick={nextWeek} label="Next week">
              <ChevronRight size={19} className={iconClass} />
            </IconButton>

            <button
              type="button"
              onClick={() => setWeekStart(getWeekStart(new Date()))}
              className="rounded-xl border border-primary/15 dark:border-primary-dark/20 px-3.5 py-2.5 text-xs font-bold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10"
            >
              Today
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:max-w-[680px] xl:flex-1">
            <div className="relative sm:col-span-1">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-secondary dark:text-secondary-dark"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search schedule..."
                className={`${inputClass} pl-9`}
              />
            </div>

            <select
              value={siteFilter}
              onChange={(event) => setSiteFilter(event.target.value)}
              className={inputClass}
            >
              <option value="all">All sites</option>
              {sites.map((site) => (
                <option key={site.id} value={String(site.id)}>
                  {site.site_name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={inputClass}
            >
              <option value="all">All statuses</option>
              <option value="open">Open</option>
              <option value="filled">Filled</option>
              <option value="draft">Draft</option>
              <option value="cancelled">Cancelled</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        {/* Week days */}
        <div className="mt-5 grid grid-cols-7 gap-1.5 border-t border-primary/10 dark:border-primary-dark/15 pt-4 sm:gap-2">
          {weekDays.map((day) => {
            const today = dateKey(day) === dateKey(new Date());
            const dayCount = visibleShifts.filter(
              (shift) => String(shift.start_at || "").slice(0, 10) === dateKey(day)
            ).length;

            return (
              <div
                key={dateKey(day)}
                className={`rounded-xl border px-1 py-2 text-center transition ${
                  today
                    ? "border-primary/30 bg-primary/10 dark:border-primary-dark/30 dark:bg-primary-dark/15"
                    : "border-transparent bg-canvas/40 dark:bg-canvas-dark/40"
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wide text-secondary dark:text-secondary-dark sm:text-xs">
                  {formatDate(day, { weekday: "short" })}
                </p>
                <p className={`mt-1 text-sm font-bold ${today ? "text-primary dark:text-primary-dark" : "text-primary dark:text-primary-dark"}`}>
                  {formatDate(day, { day: "numeric" })}
                </p>
                <p className="mt-1 text-[9px] text-secondary dark:text-secondary-dark sm:text-[10px]">
                  {dayCount} shifts
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Schedule content */}
      {loading ? (
        <div className={`${cardClass} flex min-h-[260px] flex-col items-center justify-center gap-3 p-12`}>
          <div className="rounded-2xl bg-primary/10 dark:bg-primary-dark/15 p-4">
            <RefreshCw size={25} className={`${iconClass} animate-spin`} />
          </div>
          <p className="text-sm font-semibold text-primary dark:text-primary-dark">
            Loading schedule...
          </p>
          <p className="text-xs text-secondary dark:text-secondary-dark">
            Getting your sites, staff and shifts.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {sites
            .filter((site) => siteFilter === "all" || String(site.id) === siteFilter)
            .map((site) => {
              const siteShifts = visibleShifts.filter(
                (shift) => Number(shift.site_id) === Number(site.id)
              );

              if (!siteShifts.length) return null;

              return (
                <section key={site.id} className={`${cardClass} overflow-hidden`}>
                  <div className="flex flex-col justify-between gap-3 border-b border-primary/10 dark:border-primary-dark/15 p-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-2.5">
                        <Building2 size={19} className={iconClass} />
                      </div>

                      <div className="min-w-0">
                        <h2 className="font-bold text-primary dark:text-primary-dark">
                          {site.site_name}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-secondary dark:text-secondary-dark">
                          <MapPin size={13} className="shrink-0 text-secondary dark:text-secondary-dark" />
                          <span className="truncate">
                            {[site.address_line_1, site.city, site.postcode]
                              .filter(Boolean)
                              .join(", ") || "Address not available"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-lg bg-primary/5 dark:bg-primary-dark/10 px-3 py-2 sm:self-center">
                      <CalendarClock size={15} className={iconClass} />
                      <span className="text-xs font-bold text-primary dark:text-primary-dark">
                        {siteShifts.length} shifts
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {siteShifts.map(renderShift)}
                  </div>
                </section>
              );
            })}

          {!visibleShifts.length && (
            <div className={`${cardClass} flex flex-col items-center justify-center px-5 py-16 text-center`}>
              <div className="rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-4">
                <CalendarDays size={30} className={iconClass} />
              </div>

              <h3 className="mt-4 font-bold text-primary dark:text-primary-dark">
                No shifts found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-secondary dark:text-secondary-dark">
                There are no shifts matching this week and your selected filters.
              </p>

              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
              >
                <Plus size={16} className="text-white dark:text-[#051311]" />
                Create a shift
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-3 backdrop-blur-sm sm:p-5">
          <div className={`${cardClass} my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto p-5 shadow-2xl sm:p-6`}>
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-lg bg-primary/10 dark:bg-primary-dark/15 px-2.5 py-1">
                  {modal === "create" ? (
                    <CalendarDays size={14} className={iconClass} />
                  ) : (
                    <UserPlus size={14} className={iconClass} />
                  )}
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                    {modal === "create" ? "New schedule" : "Staff allocation"}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-primary dark:text-primary-dark">
                  {modal === "create" ? "Create New Shift" : "Assign Staff"}
                </h2>
                <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">
                  {modal === "create"
                    ? "Set shift details, timing and required staff."
                    : `Assign a staff member to ${selectedShift?.site?.site_name || "this shift"}.`}
                </p>
              </div>

              <IconButton
                onClick={() => {
                  setModal(null);
                  setError("");
                }}
                label="Close modal"
              >
                <X size={19} className={iconClass} />
              </IconButton>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-status-late/20 bg-status-late/10 p-3 text-sm text-status-late">
                <AlertCircle size={17} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            {modal === "create" ? (
              <form onSubmit={createShift} className="space-y-4">
                <Field label="Site">
                  <select
                    required
                    value={shiftForm.site_id}
                    onChange={(e) =>
                      setShiftForm((current) => ({
                        ...current,
                        site_id: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Select site</option>
                    {sites
                      .filter((site) => site.status === "active")
                      .map((site) => (
                        <option key={site.id} value={site.id}>
                          {site.site_name}
                        </option>
                      ))}
                  </select>
                </Field>

                <Field label="Job Position">
                  <select
                    value={shiftForm.job_position_id}
                    onChange={(e) =>
                      setShiftForm((current) => ({
                        ...current,
                        job_position_id: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Any suitable position</option>
                    {positions.map((position) => (
                      <option key={position.id} value={position.id}>
                        {position.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="Start Date & Time">
                    <input
                      type="datetime-local"
                      required
                      value={shiftForm.start_at}
                      onChange={(e) =>
                        setShiftForm((current) => ({
                          ...current,
                          start_at: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field label="End Date & Time">
                    <input
                      type="datetime-local"
                      required
                      value={shiftForm.end_at}
                      onChange={(e) =>
                        setShiftForm((current) => ({
                          ...current,
                          end_at: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Required Staff">
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      required
                      value={shiftForm.required_staff_count}
                      onChange={(e) =>
                        setShiftForm((current) => ({
                          ...current,
                          required_staff_count: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Break (Minutes)">
                    <input
                      type="number"
                      min="0"
                      required
                      value={shiftForm.break_minutes}
                      onChange={(e) =>
                        setShiftForm((current) => ({
                          ...current,
                          break_minutes: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                <Field label="Shift Status">
                  <select
                    value={shiftForm.status}
                    onChange={(e) =>
                      setShiftForm((current) => ({
                        ...current,
                        status: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="open">Open</option>
                    <option value="draft">Draft</option>
                  </select>
                </Field>

                <Field label="Instructions (Optional)">
                  <textarea
                    rows="3"
                    value={shiftForm.instructions}
                    onChange={(e) =>
                      setShiftForm((current) => ({
                        ...current,
                        instructions: e.target.value,
                      }))
                    }
                    className={inputClass}
                    placeholder="Instructions for assigned staff..."
                  />
                </Field>

                <Field label="Internal Notes (Optional)">
                  <textarea
                    rows="2"
                    value={shiftForm.notes}
                    onChange={(e) =>
                      setShiftForm((current) => ({
                        ...current,
                        notes: e.target.value,
                      }))
                    }
                    className={inputClass}
                    placeholder="Internal scheduling notes..."
                  />
                </Field>

                <div className="flex flex-col-reverse gap-2 border-t border-primary/10 dark:border-primary-dark/15 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-primary/15 dark:border-primary-dark/20 px-5 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]"
                  >
                    {saving ? (
                      <RefreshCw size={16} className="animate-spin text-white dark:text-[#051311]" />
                    ) : (
                      <Plus size={16} className="text-white dark:text-[#051311]" />
                    )}
                    {saving ? "Creating..." : "Create Shift"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={assignStaff} className="space-y-4">
                <div className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-primary/5 dark:bg-primary-dark/10 p-4">
                  <p className="text-sm font-bold text-primary dark:text-primary-dark">
                    {selectedShift?.job_position?.name || "General Staff"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-secondary dark:text-secondary-dark">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays size={13} className={iconClass} />
                      {formatDate(selectedShift?.start_at, {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3 size={13} className={iconClass} />
                      {formatTime(selectedShift?.start_at)} – {formatTime(selectedShift?.end_at)}
                    </span>
                  </div>
                </div>

                <Field label="Select Active Staff">
                  <select
                    required
                    value={assignmentForm.staff_id}
                    onChange={(e) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        staff_id: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">Choose staff member</option>
                    {staff
                      .filter(
                        (person) =>
                          !selectedShift?.assignments?.some(
                            (assignment) =>
                              Number(assignment.staff_id) === Number(person.id)
                          )
                      )
                      .map((person) => (
                        <option key={person.id} value={person.id}>
                          {getStaffName(person)} ({person.staff_code})
                        </option>
                      ))}
                  </select>
                </Field>

                <Field label="Assignment Notes (Optional)">
                  <textarea
                    rows="3"
                    value={assignmentForm.notes}
                    onChange={(e) =>
                      setAssignmentForm((current) => ({
                        ...current,
                        notes: e.target.value,
                      }))
                    }
                    className={inputClass}
                    placeholder="Additional assignment notes..."
                  />
                </Field>

                <div className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/40 dark:bg-canvas-dark/40 p-3">
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-secondary dark:text-secondary-dark">
                    <AlertCircle size={15} className="mt-0.5 shrink-0 text-primary dark:text-primary-dark" />
                    The server will verify staff availability, job position, site restrictions and overlapping shifts before assigning.
                  </p>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-primary/10 dark:border-primary-dark/15 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-primary/15 dark:border-primary-dark/20 px-5 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || !assignmentForm.staff_id}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]"
                  >
                    {saving ? (
                      <RefreshCw size={16} className="animate-spin text-white dark:text-[#051311]" />
                    ) : (
                      <UserPlus size={16} className="text-white dark:text-[#051311]" />
                    )}
                    {saving ? "Assigning..." : "Assign Staff"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Schedule;
