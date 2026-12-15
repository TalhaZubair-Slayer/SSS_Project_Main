
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Edit3,
  Power,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  Car,
  FileCheck2,
  Award,
  KeyRound,
  Copy,
} from "lucide-react";
import { apiFetch } from "../../../utils/api";
import StaffForm from "./StaffForm";

const inputClass =
  "w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/70 px-3.5 py-2.5 text-sm text-slate-800 dark:text-canvas placeholder:text-slate-400 dark:placeholder:text-canvas/40 outline-none transition focus:border-primary dark:focus:border-primary-dark focus:ring-2 focus:ring-primary/10 dark:focus:ring-primary-dark/10 dark:[color-scheme:dark]";

const cardClass =
  "rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-sm";

const iconClass = "shrink-0 text-primary dark:text-primary-dark";

const statusBadge = {
  active: "border-status-ontime/25 bg-status-ontime/10 text-status-ontime",
  inactive: "border-slate-500/25 bg-slate-500/10 text-slate-500 dark:text-slate-300",
  suspended: "border-status-late/25 bg-status-late/10 text-status-late",
  terminated: "border-status-absent/25 bg-status-absent/10 text-status-absent",
};

const formatEmploymentType = (val) =>
  val ? val.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "—";

const getFullName = (person) =>
  [person?.first_name, person?.middle_name, person?.last_name]
    .filter(Boolean)
    .join(" ") ||
  person?.known_as ||
  "Unnamed Staff";

function StatCard({ label, value, icon: Icon, description, accent }) {
  return (
    <div className={`${cardClass} p-4 transition hover:-translate-y-0.5 hover:shadow-md`}>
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

const StaffDirectory = () => {
  const [staffList, setStaffList] = useState([]);
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [positionFilter, setPositionFilter] = useState("all");

  const [view, setView] = useState("list");
  const [editingStaff, setEditingStaff] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [loginBusyId, setLoginBusyId] = useState(null);
  const [issuedPin, setIssuedPin] = useState(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (search.trim()) params.set("search", search.trim());
      if (statusFilter !== "all") params.set("employment_status", statusFilter);
      if (typeFilter !== "all") params.set("employment_type", typeFilter);
      if (positionFilter !== "all") params.set("job_position_id", positionFilter);

      const query = params.toString();

      const [firstStaffRes, posRes] = await Promise.all([
        apiFetch(`/admin/staff${query ? `?${query}` : ""}`),
        apiFetch("/admin/job-positions?status=active").catch(() => ({ data: [] })),
      ]);

      const allStaff = Array.isArray(firstStaffRes?.data)
        ? [...firstStaffRes.data]
        : [];

      const lastPage = Number(firstStaffRes?.last_page || 1);

      for (let page = 2; page <= lastPage; page += 1) {
        const pageRes = await apiFetch(
          `/admin/staff?${query ? `${query}&` : ""}page=${page}`
        );

        if (Array.isArray(pageRes?.data)) {
          allStaff.push(...pageRes.data);
        }
      }

      setStaffList(allStaff);
      setPositions(Array.isArray(posRes?.data) ? posRes.data : []);
    } catch (err) {
      setError(err.message || "Unable to load staff directory.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, positionFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadStaff();
    }, 200);

    return () => clearTimeout(timer);
  }, [loadStaff]);

  const stats = useMemo(() => {
    const total = staffList.length;
    const active = staffList.filter((s) => s.employment_status === "active").length;
    const inactive = staffList.filter((s) => s.employment_status !== "active").length;
    const drivers = staffList.filter((s) => Boolean(s.can_drive)).length;
    const licensed = staffList.filter((s) => Number(s.licenses_count || 0) > 0).length;

    return { total, active, inactive, drivers, licensed };
  }, [staffList]);

  const handleActivateLogin = async (person) => {
    const hasLogin = Boolean(person.user_id);
    if (hasLogin && !window.confirm(`Reset the login PIN for ${getFullName(person)}? Their previous PIN will stop working immediately.`)) {
      return;
    }

    setLoginBusyId(person.id);
    setError("");
    setSuccess("");
    setIssuedPin(null);

    try {
      const response = await apiFetch(`/admin/staff/${person.id}/activate-login`, {
        method: "POST",
      });

      setIssuedPin({ staffName: getFullName(person), pin: response.temporary_pin });
      setSuccess(response.message || (hasLogin ? "Staff login PIN reset." : "Staff login activated."));
      await loadStaff();
    } catch (err) {
      setError(err.message || "Unable to activate staff login.");
    } finally {
      setLoginBusyId(null);
    }
  };

  const handleDeactivate = async (person) => {
    const isDeactivating = person.employment_status === "active";

    if (!window.confirm(
      isDeactivating
        ? `Deactivate ${getFullName(person)}?`
        : `Reactivate ${getFullName(person)}?`
    )) return;

    setError("");
    setSuccess("");

    try {
      if (isDeactivating) {
        await apiFetch(`/admin/staff/${person.id}`, { method: "DELETE" });
        setSuccess("Staff profile deactivated.");
      } else {
        await apiFetch(`/admin/staff/${person.id}`, {
          method: "PUT",
          body: JSON.stringify({ employment_status: "active" }),
        });
        setSuccess("Staff profile reactivated.");
      }

      await loadStaff();
    } catch (err) {
      setError(err.message || "Unable to update staff status.");
    }
  };

  if (view === "create" || view === "edit") {
    return (
      <StaffForm
        initialStaff={view === "edit" ? editingStaff : null}
        onCancel={() => {
          setView("list");
          setEditingStaff(null);
        }}
        onSaved={async () => {
          setView("list");
          setEditingStaff(null);
          setSuccess(
            view === "edit"
              ? "Staff profile updated successfully."
              : "Staff profile created successfully."
          );
          await loadStaff();
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Workforce Management
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-primary dark:text-primary-dark sm:text-3xl">
            Staff Directory
          </h1>
          <p className="mt-1 text-sm text-secondary dark:text-secondary-dark">
            Manage security officers, roles, compliance credentials, and availability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadStaff}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-surface dark:bg-surface-dark px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={`${iconClass} ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingStaff(null);
              setView("create");
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
          >
            <UserPlus size={17} className="text-white dark:text-[#051311]" />
            Add Staff
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-status-absent/25 bg-status-absent/10 p-3 text-sm text-status-absent">
          <AlertCircle size={17} className="shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-status-ontime/25 bg-status-ontime/10 p-3 text-sm text-status-ontime">
          <CheckCircle2 size={17} className="shrink-0" />
          {success}
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto rounded-lg p-1 hover:bg-status-ontime/10"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {issuedPin && (
        <div className="flex flex-col gap-3 rounded-xl border border-accent/30 bg-accent/5 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-primary dark:text-primary-dark">Temporary login PIN for {issuedPin.staffName}</p>
            <p className="mt-1 text-xs text-secondary dark:text-secondary-dark">This PIN is shown once. Share it with the staff member securely.</p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-[0.3em] text-primary dark:text-primary-dark">{issuedPin.pin}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(issuedPin.pin);
                  setSuccess("Temporary PIN copied. Share it securely with the staff member.");
                } catch {
                  setError("Clipboard access is unavailable. Copy the PIN manually.");
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-primary/15 bg-surface px-3 py-2 text-xs font-bold text-primary dark:border-primary-dark/20 dark:bg-surface-dark dark:text-primary-dark"
            >
              <Copy size={14} /> Copy PIN
            </button>
            <button type="button" onClick={() => setIssuedPin(null)} className="rounded-lg border border-primary/15 px-3 py-2 text-xs font-bold text-secondary dark:border-primary-dark/20 dark:text-secondary-dark">Dismiss</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard label="Total Personnel" value={stats.total} icon={Users} description="Registered staff" />
        <StatCard label="Active Officers" value={stats.active} icon={ShieldCheck} description="Cleared for shifts" accent="bg-status-ontime/10 border-status-ontime/15" />
        <StatCard label="Inactive / Hold" value={stats.inactive} icon={AlertCircle} description="Non-deployable" accent="bg-status-late/10 border-status-late/15" />
        <StatCard label="Licensed Staff" value={stats.licensed} icon={Award} description="With recorded SIA/licences" />
        <StatCard label="Mobile / Drivers" value={stats.drivers} icon={Car} description="Patrol-eligible" />
      </div>

      <div className={`${cardClass} p-4`}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary dark:text-secondary-dark" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, email, phone..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)} className={inputClass}>
            <option value="all">All positions</option>
            {positions.map((pos) => (
              <option key={pos.id} value={String(pos.id)}>{pos.name}</option>
            ))}
          </select>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={inputClass}>
            <option value="all">All employment types</option>
            <option value="full_time">Full Time</option>
            <option value="part_time">Part Time</option>
            <option value="casual">Casual</option>
            <option value="contractor">Contractor</option>
            <option value="temporary">Temporary</option>
          </select>

          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
            <option value="terminated">Terminated</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className={`${cardClass} flex min-h-[260px] flex-col items-center justify-center gap-3 p-12`}>
          <RefreshCw size={26} className={`${iconClass} animate-spin`} />
          <p className="text-sm font-semibold text-primary dark:text-primary-dark">Loading staff directory...</p>
        </div>
      ) : staffList.length === 0 ? (
        <div className={`${cardClass} flex flex-col items-center justify-center px-6 py-16 text-center`}>
          <div className="rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-4">
            <Users size={30} className={iconClass} />
          </div>
          <h3 className="mt-4 font-bold text-slate-800 dark:text-canvas">No staff members found</h3>
          <p className="mt-1 max-w-sm text-sm text-secondary dark:text-secondary-dark">
            Register your first officer or adjust your active filters.
          </p>
          <button
            type="button"
            onClick={() => setView("create")}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
          >
            <UserPlus size={16} className="text-white dark:text-[#051311]" />
            Add Staff
          </button>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-primary/10 dark:border-primary-dark/15 bg-canvas/50 dark:bg-canvas-dark/50 text-xs font-semibold uppercase tracking-wider text-secondary dark:text-secondary-dark">
                <tr>
                  <th className="px-5 py-3.5">Officer</th>
                  <th className="px-4 py-3.5">Role & Type</th>
                  <th className="px-4 py-3.5">Contact & Location</th>
                  <th className="px-4 py-3.5">Compliance & Shifts</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/10 dark:divide-primary-dark/15">
                {staffList.map((person) => (
                  <tr key={person.id} className="transition hover:bg-primary/[0.03] dark:hover:bg-primary-dark/[0.04]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-primary/10 dark:bg-primary-dark/15 text-xs font-bold text-primary dark:text-primary-dark">
                          {(person.first_name?.[0] || "S") + (person.last_name?.[0] || "")}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-canvas">{getFullName(person)}</p>
                          <p className="mt-0.5 text-xs font-mono text-secondary dark:text-secondary-dark">
                            {person.staff_code}
                            {person.employer?.company_name ? ` • ${person.employer.company_name}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-800 dark:text-canvas">{person.job_position?.name || "General Officer"}</p>
                      <p className="mt-0.5 text-xs text-secondary dark:text-secondary-dark">
                        {formatEmploymentType(person.employment_type)}
                        {person.max_weekly_hours ? ` • ${person.max_weekly_hours}h/wk` : ""}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-xs text-secondary dark:text-secondary-dark">
                      <div className="space-y-1">
                        {person.email && <p className="flex items-center gap-1.5"><Mail size={13} className={iconClass} /><span>{person.email}</span></p>}
                        {person.phone && <p className="flex items-center gap-1.5"><Phone size={13} className={iconClass} /><span>{person.phone}</span></p>}
                        {(person.city || person.postcode) && <p className="flex items-center gap-1.5"><MapPin size={13} className={iconClass} /><span>{[person.city, person.postcode].filter(Boolean).join(", ")}</span></p>}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-primary/5 dark:bg-primary-dark/10 px-2.5 py-1 font-medium text-secondary dark:text-secondary-dark">
                          <Award size={12} className={iconClass} /> {person.licenses_count ?? 0} Licences
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-primary/5 dark:bg-primary-dark/10 px-2.5 py-1 font-medium text-secondary dark:text-secondary-dark">
                          <FileCheck2 size={12} className={iconClass} /> {person.documents_count ?? 0} Docs
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${statusBadge[person.employment_status] || statusBadge.inactive}`}>
                        {person.employment_status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button type="button" onClick={() => setSelectedStaff(person)} title="Quick View" className="rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 p-2 text-primary dark:text-primary-dark transition hover:bg-primary/10">
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivateLogin(person)}
                          disabled={loginBusyId === person.id || person.employment_status !== "active" || !person.phone}
                          title={!person.phone ? "Add a valid mobile number first" : person.employment_status !== "active" ? "Only active staff can log in" : person.user_id ? "Reset staff login PIN" : "Activate staff login"}
                          className="rounded-xl border border-accent/25 bg-accent/10 p-2 text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {loginBusyId === person.id ? <RefreshCw size={14} className="animate-spin" /> : <KeyRound size={14} />}
                        </button>
                        <button type="button" onClick={() => { setEditingStaff(person); setView("edit"); }} title="Edit Staff" className="rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 p-2 text-slate-700 dark:text-canvas transition hover:bg-primary/10">
                          <Edit3 size={14} />
                        </button>
                        {person.employment_status !== "terminated" && (
                          <button type="button" onClick={() => handleDeactivate(person)} title={person.employment_status === "active" ? "Deactivate" : "Reactivate"} className={`rounded-xl border p-2 transition ${person.employment_status === "active" ? "border-status-absent/20 bg-status-absent/10 text-status-absent hover:bg-status-absent/20" : "border-status-ontime/20 bg-status-ontime/10 text-status-ontime hover:bg-status-ontime/20"}`}>
                            <Power size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-5" onClick={() => setSelectedStaff(null)}>
          <div className={`${cardClass} vigil-scroll my-auto max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 shadow-2xl sm:p-6`} onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <span className="rounded-lg bg-primary/10 dark:bg-primary-dark/15 px-2.5 py-1 font-mono text-xs font-bold text-primary dark:text-primary-dark">{selectedStaff.staff_code}</span>
                <h2 className="mt-2 text-xl font-bold text-slate-800 dark:text-canvas">{getFullName(selectedStaff)}</h2>
                <p className="text-xs text-secondary dark:text-secondary-dark">{selectedStaff.job_position?.name || "General Officer"}</p>
              </div>
              <button type="button" onClick={() => setSelectedStaff(null)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 text-primary dark:text-primary-dark hover:bg-primary/10">
                <X size={18} />
              </button>
            </div>

            <div className="divide-y divide-primary/10 dark:divide-primary-dark/15 rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/40 dark:bg-canvas-dark/40 px-4">
              {[
                ["Status", selectedStaff.employment_status],
                ["Login Access", selectedStaff.user ? (selectedStaff.user.status === "active" ? "Active" : "Inactive") : "Not activated"],
                ["Employment Type", formatEmploymentType(selectedStaff.employment_type)],
                ["Supplier", selectedStaff.employer?.company_name || "Internal / Direct"],
                ["Email", selectedStaff.email || "—"],
                ["Phone", selectedStaff.phone || "—"],
                ["Address", [selectedStaff.address_line_1, selectedStaff.city, selectedStaff.postcode].filter(Boolean).join(", ") || "—"],
                ["Max Weekly Hours", selectedStaff.max_weekly_hours ? `${selectedStaff.max_weekly_hours} hrs` : "—"],
                ["Driver Eligible", selectedStaff.can_drive ? "Yes" : "No"],
                ["Notes", selectedStaff.notes || "—"],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5 text-xs">
                  <span className="text-secondary dark:text-secondary-dark">{label}</span>
                  <span className="text-right font-semibold text-slate-800 dark:text-canvas capitalize">{val}</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => { const person = selectedStaff; setSelectedStaff(null); setEditingStaff(person); setView("edit"); }} className="rounded-xl border border-primary/15 dark:border-primary-dark/20 px-4 py-2 text-xs font-bold text-primary dark:text-primary-dark hover:bg-primary/5">
                Edit Profile
              </button>
              <button type="button" onClick={() => setSelectedStaff(null)} className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffDirectory;
