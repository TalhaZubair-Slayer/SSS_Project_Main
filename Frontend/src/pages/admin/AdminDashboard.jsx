import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserCheck,
  CalendarClock,
  AlertTriangle,
  ArrowUpRight,
  Clock3,
  MapPin,
  CheckCircle2,
  XCircle,
  CircleAlert,
  ClipboardList,
  Building2,
  CalendarDays,
  MoreHorizontal,
} from "lucide-react";
import {
  formatUKDate,
  formatUKTime,
  getUKGreeting,
  getUKZoneLabel,
} from "../../utils/dateTime";

// Demonstration data — will be replaced with Laravel API data later.
const rosterData = [
  {
    site: "Main Office",
    location: "London",
    officer: "Usman Ahmed",
    time: "08:00 - 20:00",
    checkIn: "07:58",
    status: "On Time",
  },
  {
    site: "Warehouse A",
    location: "Manchester",
    officer: "Bilal Khan",
    time: "08:00 - 20:00",
    checkIn: "08:13",
    status: "Late",
  },
  {
    site: "Hotel North",
    location: "Birmingham",
    officer: "Hamza Iqbal",
    time: "09:00 - 17:00",
    checkIn: "--",
    status: "Upcoming",
  },
  {
    site: "Park Gate",
    location: "London",
    officer: "Adeel Shah",
    time: "08:30 - 16:30",
    checkIn: "08:24",
    status: "On Time",
  },
  {
    site: "Clinic West",
    location: "Leeds",
    officer: "Imran Raza",
    time: "08:00 - 16:00",
    checkIn: "--",
    status: "Absent",
  },
  {
    site: "School 12",
    location: "Manchester",
    officer: "Saeed Ali",
    time: "10:00 - 18:00",
    checkIn: "--",
    status: "Upcoming",
  },
];

const attentionItems = [
  {
    title: "Late arrival reported",
    description: "Bilal Khan · Warehouse A",
    time: "13 minutes late",
    icon: Clock3,
    color: "text-status-late",
    bg: "bg-status-late/10",
  },
  {
    title: "Staff absence detected",
    description: "Imran Raza · Clinic West",
    time: "Check required",
    icon: XCircle,
    color: "text-status-absent",
    bg: "bg-status-absent/10",
  },
  {
    title: "Unfilled shift",
    description: "Main Office · Evening shift",
    time: "16:00 - 00:00",
    icon: CircleAlert,
    color: "text-status-upcoming",
    bg: "bg-status-upcoming/10",
  },
];

const statusStyles = {
  "On Time": "bg-status-ontime/10 text-status-ontime dark:text-green-400",
  Late: "bg-status-late/10 text-status-late dark:text-amber-400",
  Absent: "bg-status-absent/10 text-status-absent dark:text-red-400",
  Upcoming: "bg-status-upcoming/10 text-status-upcoming dark:text-sky-400",
};

const filterTabs = ["All", "On Time", "Late", "Absent", "Upcoming"];

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  iconBg,
  trend,
}) => (
  <div className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 hover:border-primary/25 dark:hover:border-primary-dark/30 rounded-2xl p-5 shadow-sm transition-colors duration-150">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-canvas/60">
          {title}
        </p>
        <h2 className="text-3xl font-bold tracking-tight tabular-nums text-slate-800 dark:text-canvas mt-2">
          {value}
        </h2>
      </div>

      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
      >
        <Icon size={21} className={iconColor} />
      </div>
    </div>

    <div className="flex items-center justify-between gap-2 mt-4">
      <p className="text-xs text-slate-500 dark:text-canvas/55">{subtitle}</p>

      {trend && (
        <span className="text-xs font-semibold text-status-ontime flex items-center gap-1 shrink-0">
          <ArrowUpRight size={14} />
          {trend}
        </span>
      )}
    </div>
  </div>
);

const SectionHeading = ({ title, subtitle, action }) => (
  <div className="flex items-center justify-between gap-3 mb-5">
    <div>
      <h2 className="text-base font-bold text-slate-800 dark:text-canvas">
        {title}
      </h2>
      {subtitle && (
        <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
          {subtitle}
        </p>
      )}
    </div>

    {action}
  </div>
);

const HealthRow = ({ label, value, percentage, color }) => (
  <div className="space-y-2">
    <div className="flex justify-between items-center text-sm">
      <span className="text-slate-600 dark:text-canvas/70">{label}</span>
      <span className="font-semibold tabular-nums text-slate-800 dark:text-canvas">
        {value}
        <span className="text-xs font-normal text-slate-400 ml-1">
          ({percentage}%)
        </span>
      </span>
    </div>

    <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-canvas-dark overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  </div>
);

const SummaryRow = ({ label, value }) => (
  <div className="flex items-center justify-between py-2.5 border-b border-primary/8 dark:border-primary-dark/10 last:border-0">
    <span className="text-sm text-slate-500 dark:text-canvas/60">{label}</span>
    <span className="text-sm font-semibold tabular-nums text-slate-800 dark:text-canvas">
      {value}
    </span>
  </div>
);

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [ukClock, setUkClock] = useState(() => formatUKTime(new Date(), true));

  useEffect(() => {
    const timer = setInterval(() => {
      setUkClock(formatUKTime(new Date(), true));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const now = new Date();

  const formattedDate = formatUKDate(now, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const greeting = getUKGreeting(now);
  const zoneLabel = getUKZoneLabel(now);

  const filteredRoster =
    selectedStatus === "All"
      ? rosterData
      : rosterData.filter((row) => row.status === selectedStatus);

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      {/* ==========================================
          PAGE HEADER
      ========================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-2">
            Administration / Overview
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold text-primary dark:text-primary-dark tracking-tight">
            {greeting}, Talha
          </h1>

          <p className="text-sm text-slate-500 dark:text-canvas/55 mt-1.5">
            Here&apos;s what&apos;s happening across your operations today.
          </p>
        </div>

        {/* Combined Date + Live UK Clock Pill */}
        <div className="flex items-center gap-3 text-sm bg-surface dark:bg-surface-dark border border-primary/12 dark:border-primary-dark/15 rounded-2xl px-4 py-2.5 shadow-sm self-start sm:self-auto">
          <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-primary-dark/15 flex items-center justify-center shrink-0">
            <CalendarDays
              size={17}
              className="text-primary dark:text-primary-dark"
            />
          </div>

          <div className="leading-tight">
            <p className="text-xs font-semibold text-slate-800 dark:text-canvas">
              {formattedDate}
            </p>
            <div className="flex items-center gap-1.5 mt-1 font-mono text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-status-ontime animate-pulse" />
              <span className="font-bold tabular-nums text-primary dark:text-primary-dark">
                {ukClock}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-accent/15 text-accent font-semibold text-[10px]">
                {zoneLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ==========================================
          OVERVIEW STATISTICS
      ========================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Staff Members"
          value="56"
          subtitle="Registered staff accounts"
          icon={Users}
          iconColor="text-primary dark:text-primary-dark"
          iconBg="bg-primary/10 dark:bg-primary-dark/15"
        />

        <StatCard
          title="Currently On Duty"
          value="42"
          subtitle="Staff currently working"
          icon={UserCheck}
          iconColor="text-status-ontime"
          iconBg="bg-status-ontime/10"
          trend="95% coverage"
        />

        <StatCard
          title="Open Shifts"
          value="02"
          subtitle="Waiting for staff allocation"
          icon={CalendarClock}
          iconColor="text-status-late"
          iconBg="bg-status-late/10"
        />

        <StatCard
          title="Active Sites"
          value="12"
          subtitle="Sites with scheduled operations"
          icon={Building2}
          iconColor="text-status-upcoming"
          iconBg="bg-status-upcoming/10"
        />
      </div>

      {/* ==========================================
          MAIN CONTENT GRID
      ========================================== */}
      <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_320px] gap-6">
        {/* LEFT COLUMN */}
        <div className="min-w-0 space-y-6">
          {/* DAILY ROSTER */}
          <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6">
              <SectionHeading
                title="Live Daily Roster"
                subtitle="Today's scheduled staff and attendance activity"
                action={
                  <button
                    type="button"
                    onClick={() => navigate("/admin/attendance")}
                    className="text-xs font-semibold text-primary dark:text-primary-dark hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View all
                  </button>
                }
              />

              {/* Live Indicator & Status Filter Pills */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-status-ontime opacity-50" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-status-ontime" />
                  </span>
                  <span className="text-xs text-slate-500 dark:text-canvas/55">
                    Live attendance overview
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {filterTabs.map((tab) => {
                    const active = selectedStatus === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setSelectedStatus(tab)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? "bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark"
                            : "bg-canvas/70 dark:bg-canvas-dark/70 text-slate-600 dark:text-canvas/65 hover:text-primary dark:hover:text-primary-dark"
                        }`}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[680px]">
                  <thead>
                    <tr className="border-y border-primary/10 dark:border-primary-dark/15">
                      <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Site
                      </th>
                      <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Assigned Officer
                      </th>
                      <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Scheduled
                      </th>
                      <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Check-in
                      </th>
                      <th className="py-3 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredRoster.map((item, index) => (
                      <tr
                        key={`${item.site}-${index}`}
                        className="border-b border-primary/8 dark:border-primary-dark/10 last:border-0 hover:bg-canvas/50 dark:hover:bg-canvas-dark/40 transition-colors"
                      >
                        <td className="py-3.5 px-3">
                          <p className="text-sm font-semibold text-slate-800 dark:text-canvas">
                            {item.site}
                          </p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                            <MapPin size={11} />
                            {item.location}
                          </p>
                        </td>

                        <td className="py-3.5 px-3">
                          <span className="text-sm text-slate-700 dark:text-canvas/80">
                            {item.officer}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-sm tabular-nums text-slate-600 dark:text-canvas/65 whitespace-nowrap">
                          {item.time}
                        </td>

                        <td className="py-3.5 px-3 text-sm font-medium tabular-nums text-slate-700 dark:text-canvas/80">
                          {item.checkIn}
                        </td>

                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${statusStyles[item.status]}`}
                          >
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-slate-400 mt-4">
                Demonstration roster data — will connect to Laravel attendance API endpoints.
              </p>
            </div>
          </section>

          {/* SHIFT HEALTH */}
          <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm p-5 sm:p-6">
            <SectionHeading
              title="Shift Health"
              subtitle="Attendance breakdown for today's operations"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-5">
                <HealthRow
                  label="On Time"
                  value="36"
                  percentage={82}
                  color="bg-status-ontime"
                />

                <HealthRow
                  label="Late"
                  value="6"
                  percentage={14}
                  color="bg-status-late"
                />

                <HealthRow
                  label="Absent"
                  value="2"
                  percentage={4}
                  color="bg-status-absent"
                />
              </div>

              <div className="rounded-xl bg-canvas/70 dark:bg-canvas-dark/60 border border-primary/8 dark:border-primary-dark/10 p-5 flex flex-col justify-center">
                <p className="text-xs text-slate-500 dark:text-canvas/55">
                  Attendance performance
                </p>

                <div className="flex items-end gap-2 mt-2">
                  <span className="text-4xl font-bold tabular-nums text-primary dark:text-primary-dark">
                    82%
                  </span>
                  <span className="text-xs text-status-ontime font-semibold mb-1">
                    On time
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-canvas/55 mt-3 leading-relaxed">
                  Based on the demonstration attendance figures displayed in this dashboard.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="space-y-6">
          {/* NEEDS ATTENTION */}
          <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm p-5">
            <SectionHeading
              title="Needs Attention"
              subtitle="Items that may require action"
              action={
                <div className="w-8 h-8 rounded-lg bg-status-late/10 flex items-center justify-center shrink-0">
                  <AlertTriangle size={17} className="text-status-late" />
                </div>
              }
            />

            <div className="space-y-4">
              {attentionItems.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div key={index} className="flex gap-3 items-start">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}
                    >
                      <Icon size={17} className={item.color} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800 dark:text-canvas">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
                        {item.description}
                      </p>
                      <p
                        className={`text-[11px] font-medium mt-1.5 ${item.color}`}
                      >
                        {item.time}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/admin/schedule")}
                      aria-label={`Inspect ${item.title}`}
                      className="text-slate-400 hover:text-primary dark:hover:text-primary-dark cursor-pointer"
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/schedule")}
              className="w-full mt-5 py-2.5 rounded-xl border border-primary/15 dark:border-primary-dark/20 text-xs font-semibold text-primary dark:text-primary-dark hover:bg-primary/5 dark:hover:bg-primary-dark/10 transition-colors cursor-pointer"
            >
              View all alerts
            </button>
          </section>

          {/* TODAY'S SUMMARY */}
          <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm p-5">
            <SectionHeading
              title="Today's Summary"
              subtitle="Operational overview"
            />

            <SummaryRow label="Total scheduled shifts" value="44" />
            <SummaryRow label="Covered shifts" value="42" />
            <SummaryRow label="Open shifts" value="02" />
            <SummaryRow label="Active sites" value="12" />
            <SummaryRow label="Staff on duty" value="42" />

            <div className="mt-4 p-3 rounded-xl bg-primary/5 dark:bg-primary-dark/10 flex gap-3 items-center">
              <div className="w-9 h-9 rounded-lg bg-primary/10 dark:bg-primary-dark/15 flex items-center justify-center shrink-0">
                <ClipboardList
                  size={18}
                  className="text-primary dark:text-primary-dark"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-primary dark:text-primary-dark">
                  Daily operations
                </p>
                <p className="text-[11px] text-slate-500 dark:text-canvas/55 mt-0.5">
                  Keep track of today&apos;s site coverage.
                </p>
              </div>
            </div>
          </section>

          {/* QUICK INFORMATION */}
          <section className="rounded-2xl bg-primary dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 p-5 text-white dark:text-canvas">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <CheckCircle2 size={17} />
              </div>
              <p className="text-sm font-semibold">Vigil Control Centre</p>
            </div>

            <p className="text-xs leading-relaxed text-white/75 dark:text-canvas/60">
              Monitor staff attendance, site coverage, and daily scheduling
              activity from one central dashboard.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
