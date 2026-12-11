import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Users,
  UserCheck,
  UserX,
  Clock3,
  SlidersHorizontal,
  Eye,
  Phone,
  Mail,
  MapPin,
  X,
  ChevronDown,
  UserRound,
} from "lucide-react";
import StaffForm from "./StaffForm";

// Demonstration data — replace with Laravel API data later.
const demoStaff = [
  {
    id: 1,
    name: "Usman Ahmed",
    phone: "07301803091",
    email: "usman.ahmed@example.com",
    location: "London",
    address: "London",
    employmentType: "Full-time",
    role: "Security Officer",
    status: "Active",
    joinedDate: "12 Jan 2026",
    siaNumber: "012345678901234",
    dateOfBirth: "1995-05-12",
  },
  {
    id: 2,
    name: "Bilal Khan",
    phone: "07301803092",
    email: "bilal.khan@example.com",
    location: "Manchester",
    address: "Manchester",
    employmentType: "Part-time",
    role: "Security Officer",
    status: "Active",
    joinedDate: "18 Jan 2026",
    siaNumber: "012345678901235",
  },
  {
    id: 3,
    name: "Hamza Iqbal",
    phone: "07301803093",
    email: "hamza.iqbal@example.com",
    location: "Birmingham",
    address: "Birmingham",
    employmentType: "Full-time",
    role: "Security Officer",
    status: "Pending",
    joinedDate: "02 Feb 2026",
    siaNumber: "012345678901236",
  },
  {
    id: 4,
    name: "Adeel Shah",
    phone: "07301803094",
    email: "adeel.shah@example.com",
    location: "London",
    address: "London",
    employmentType: "Part-time",
    role: "Security Officer",
    status: "Active",
    joinedDate: "10 Feb 2026",
    siaNumber: "012345678901237",
  },
  {
    id: 5,
    name: "Imran Raza",
    phone: "07301803095",
    email: "imran.raza@example.com",
    location: "Leeds",
    address: "Leeds",
    employmentType: "Full-time",
    role: "Security Officer",
    status: "Inactive",
    joinedDate: "21 Feb 2026",
    siaNumber: "012345678901238",
  },
  {
    id: 6,
    name: "Saeed Ali",
    phone: "07301803096",
    email: "saeed.ali@example.com",
    location: "Manchester",
    address: "Manchester",
    employmentType: "Part-time",
    role: "Security Officer",
    status: "Active",
    joinedDate: "05 Mar 2026",
    siaNumber: "012345678901239",
  },
  {
    id: 7,
    name: "Hassan Malik",
    phone: "07301803097",
    email: "hassan.malik@example.com",
    location: "Bradford",
    address: "Bradford",
    employmentType: "Full-time",
    role: "Security Officer",
    status: "Pending",
    joinedDate: "14 Mar 2026",
    siaNumber: "012345678901240",
  },
  {
    id: 8,
    name: "Ahmed Raza",
    phone: "07301803098",
    email: "ahmed.raza@example.com",
    location: "London",
    address: "London",
    employmentType: "Part-time",
    role: "Security Supervisor",
    status: "Active",
    joinedDate: "22 Mar 2026",
    siaNumber: "012345678901241",
  },
];

const statusStyles = {
  Active:
    "bg-status-ontime/10 text-status-ontime dark:text-green-400",
  Inactive:
    "bg-status-absent/10 text-status-absent dark:text-red-400",
  Pending:
    "bg-status-late/10 text-status-late dark:text-amber-400",
};

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  iconClass,
  iconBg,
}) => (
  <div className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm transition-colors dark:border-primary-dark/15 dark:bg-surface-dark">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-canvas/60">
          {title}
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-800 dark:text-canvas tabular-nums">
          {value}
        </h2>
      </div>

      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon size={21} className={iconClass} />
      </div>
    </div>

    <p className="mt-4 text-xs text-slate-500 dark:text-canvas/55">
      {subtitle}
    </p>
  </div>
);

const StaffDirectory = () => {
  const [staff, setStaff] = useState(demoStaff);
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [employmentFilter, setEmploymentFilter] = useState("All");
  const [selectedStaff, setSelectedStaff] = useState(null);

  const activeCount = staff.filter(
    (person) => person.status === "Active"
  ).length;

  const inactiveCount = staff.filter(
    (person) => person.status === "Inactive"
  ).length;

  const pendingCount = staff.filter(
    (person) => person.status === "Pending"
  ).length;

  const filteredStaff = useMemo(() => {
    const query = search.trim().toLowerCase();

    return staff.filter((person) => {
      const searchableText = [
        person.name,
        person.phone,
        person.email,
        person.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      const matchesStatus =
        statusFilter === "All" || person.status === statusFilter;

      const matchesEmployment =
        employmentFilter === "All" ||
        person.employmentType === employmentFilter;

      return matchesSearch && matchesStatus && matchesEmployment;
    });
  }, [staff, search, statusFilter, employmentFilter]);

  const handleAddStaff = (newStaff) => {
    setStaff((previous) => [newStaff, ...previous]);
    setShowAddForm(false);
    setSearch("");
    setStatusFilter("All");
    setEmploymentFilter("All");
  };

  if (showAddForm) {
    return (
      <StaffForm
        onCancel={() => setShowAddForm(false)}
        onSave={handleAddStaff}
      />
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Administration / Staff
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-primary dark:text-primary-dark">
            Staff Management
          </h1>

          <p className="mt-1.5 text-sm text-slate-500 dark:text-canvas/55">
            Manage staff records, employment details and account status.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-primary-dark dark:text-canvas-dark cursor-pointer"
        >
          <Plus size={17} />
          Add Staff
        </button>
      </div>

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Staff"
          value={staff.length}
          subtitle="All registered staff accounts"
          icon={Users}
          iconClass="text-primary dark:text-primary-dark"
          iconBg="bg-primary/10 dark:bg-primary-dark/15"
        />

        <StatCard
          title="Active Staff"
          value={activeCount}
          subtitle="Currently active accounts"
          icon={UserCheck}
          iconClass="text-status-ontime"
          iconBg="bg-status-ontime/10"
        />

        <StatCard
          title="Inactive Staff"
          value={inactiveCount}
          subtitle="Accounts currently inactive"
          icon={UserX}
          iconClass="text-status-absent"
          iconBg="bg-status-absent/10"
        />

        <StatCard
          title="Pending Verification"
          value={pendingCount}
          subtitle="Records requiring review"
          icon={Clock3}
          iconClass="text-status-late"
          iconBg="bg-status-late/10"
        />
      </div>

      {/* STAFF DIRECTORY */}
      <section className="overflow-hidden rounded-2xl border border-primary/10 bg-surface shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark">
        {/* DIRECTORY HEADER */}
        <div className="border-b border-primary/10 p-5 dark:border-primary-dark/15 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-primary dark:text-primary-dark uppercase tracking-wider">
                Staff Directory
              </h2>

              <p className="mt-1 text-xs text-slate-500 dark:text-canvas/55">
                Browse and manage registered staff members.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {/* SEARCH */}
              <div className="relative sm:w-64">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search name, phone, email..."
                  aria-label="Search staff"
                  className="w-full rounded-xl border border-primary/10 bg-canvas/60 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-primary dark:border-primary-dark/15 dark:bg-canvas-dark/60 dark:text-canvas dark:focus:border-primary-dark"
                />
              </div>

              {/* EMPLOYMENT FILTER */}
              <div className="relative">
                <SlidersHorizontal
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={employmentFilter}
                  onChange={(event) =>
                    setEmploymentFilter(event.target.value)
                  }
                  aria-label="Filter by employment type"
                  className="w-full appearance-none rounded-xl border border-primary/10 bg-canvas/60 py-2.5 pl-9 pr-9 text-sm text-slate-700 outline-none dark:border-primary-dark/15 dark:bg-canvas-dark/60 dark:text-canvas sm:w-40 cursor-pointer"
                >
                  <option value="All">All Employment</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Casual">Casual</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* STATUS FILTERS */}
          <div className="mt-5 flex flex-wrap gap-2">
            {["All", "Active", "Inactive", "Pending"].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={statusFilter === status}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === status
                    ? "bg-primary text-white dark:bg-primary-dark dark:text-canvas-dark"
                    : "bg-canvas/70 text-slate-600 hover:text-primary dark:bg-canvas-dark/70 dark:text-canvas/65 dark:hover:text-primary-dark"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* STAFF TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead>
              <tr className="border-b border-primary/10 bg-canvas/50 dark:border-primary-dark/15 dark:bg-canvas-dark/40">
                {[
                  "Staff Member",
                  "Contact",
                  "Location",
                  "Employment",
                  "Status",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredStaff.map((person) => (
                <tr
                  key={person.id}
                  className="border-b border-primary/8 transition-colors last:border-0 hover:bg-canvas/40 dark:border-primary-dark/10 dark:hover:bg-canvas-dark/30"
                >
                  {/* STAFF MEMBER */}
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 dark:bg-primary-dark/15">
                        {person.profilePhoto instanceof File ? (
                          <img
                            src={URL.createObjectURL(person.profilePhoto)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UserRound
                            size={19}
                            className="text-primary dark:text-primary-dark"
                          />
                        )}
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-canvas">
                          {person.name}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {person.role}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* CONTACT */}
                  <td className="px-5 py-4">
                    <p className="flex items-center gap-2 text-xs text-slate-700 dark:text-canvas/80">
                      <Phone size={12} className="text-slate-400" />
                      {person.phone}
                    </p>

                    <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
                      <Mail size={12} />
                      {person.email}
                    </p>
                  </td>

                  {/* LOCATION */}
                  <td className="px-5 py-4">
                    <span className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-canvas/70">
                      <MapPin size={13} className="text-slate-400" />
                      {person.location}
                    </span>
                  </td>

                  {/* EMPLOYMENT */}
                  <td className="px-5 py-4">
                    <span className="text-xs font-medium text-slate-600 dark:text-canvas/70">
                      {person.employmentType}
                    </span>
                  </td>

                  {/* STATUS */}
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[person.status] || statusStyles.Pending}`}
                    >
                      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
                      {person.status}
                    </span>
                  </td>

                  {/* ACTION */}
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => setSelectedStaff(person)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 dark:text-primary-dark dark:hover:bg-primary-dark/10 cursor-pointer"
                    >
                      <Eye size={14} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredStaff.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <Search size={25} className="mx-auto mb-3 text-slate-300" />

                    <p className="text-sm font-semibold text-slate-600 dark:text-canvas/75">
                      No staff members found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("All");
                        setEmploymentFilter("All");
                      }}
                      className="mt-3 text-xs font-semibold text-primary hover:underline dark:text-primary-dark cursor-pointer"
                    >
                      Clear filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* TABLE FOOTER */}
        <div className="flex flex-col gap-2 border-t border-primary/10 px-5 py-4 dark:border-primary-dark/15 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500 dark:text-canvas/55">
            Showing{" "}
            <span className="font-semibold text-slate-700 dark:text-canvas">
              {filteredStaff.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-slate-700 dark:text-canvas">
              {staff.length}
            </span>{" "}
            staff members
          </p>

          <p className="text-[11px] text-slate-400">
            Demonstration data — Laravel integration pending
          </p>
        </div>
      </section>

      {/* STAFF DETAILS MODAL */}
      {selectedStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => setSelectedStaff(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-details-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-primary/10 bg-surface shadow-xl dark:border-primary-dark/15 dark:bg-surface-dark"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-primary/10 p-5 dark:border-primary-dark/15">
              <div>
                <h2
                  id="staff-details-title"
                  className="text-xl font-bold text-primary dark:text-primary-dark"
                >
                  Staff Details
                </h2>

                <p className="mt-1 text-xs text-slate-500 dark:text-canvas/55">
                  Demonstration profile information
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                aria-label="Close staff details"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-canvas dark:hover:bg-canvas-dark cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 dark:bg-primary-dark/15">
                  {selectedStaff.profilePhoto instanceof File ? (
                    <img
                      src={URL.createObjectURL(selectedStaff.profilePhoto)}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserRound
                      size={25}
                      className="text-primary dark:text-primary-dark"
                    />
                  )}
                </div>

                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-slate-800 dark:text-canvas">
                    {selectedStaff.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500 dark:text-canvas/55">
                    {selectedStaff.role}
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[selectedStaff.status] || statusStyles.Pending}`}
                  >
                    {selectedStaff.status}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  ["Phone", selectedStaff.phone],
                  ["Email", selectedStaff.email],
                  ["Address", selectedStaff.address || selectedStaff.location],
                  ["Location", selectedStaff.location],
                  ["Postcode", selectedStaff.postcode || "Not provided"],
                  ["Date of Birth", selectedStaff.dateOfBirth || "Not provided"],
                  ["Employment", selectedStaff.employmentType],
                  ["Joined", selectedStaff.joinedDate],
                  ["Retail Experience", selectedStaff.retailExperience || "Not provided"],
                  [
                    "Experience",
                    selectedStaff.experienceMonths
                      ? `${selectedStaff.experienceMonths} months`
                      : "Not provided",
                  ],
                  ["SIA Licence", selectedStaff.siaNumber],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between gap-4 border-b border-primary/8 py-2 last:border-0 dark:border-primary-dark/10"
                  >
                    <span className="text-xs text-slate-500 dark:text-canvas/55">
                      {label}
                    </span>

                    <span className="break-all text-right text-xs font-semibold text-slate-700 dark:text-canvas/80">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end p-5 pt-0">
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-primary-dark dark:text-canvas-dark cursor-pointer"
              >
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
