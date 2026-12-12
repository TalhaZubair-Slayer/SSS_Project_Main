import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Building2,
  Navigation,
  MapPinned,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

const emptyForm = {
  site_code: "",
  site_name: "",
  client_company_id: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  county: "",
  postcode: "",
  country: "United Kingdom",
  latitude: "",
  longitude: "",
  geofence_radius: 100,
  status: "active",
  site_instructions: "",
  notes: "",
};

const unwrap = (response) => {
  const value = response?.data;
  return Array.isArray(value) ? value : value?.data || [];
};

const inputClass =
  "w-full rounded-xl px-3.5 py-2.5 text-sm bg-canvas/60 dark:bg-canvas-dark/70 border border-primary/15 dark:border-primary-dark/20 text-slate-800 dark:text-canvas placeholder:text-slate-400 dark:placeholder:text-canvas/40 outline-none focus:border-primary dark:focus:border-primary-dark transition-colors";

const Field = ({ label, required, children }) => (
  <label className="block space-y-1.5">
    <span className="block text-xs font-semibold text-slate-600 dark:text-canvas/75">
      {label}
      {required && <span className="text-status-absent ml-0.5">*</span>}
    </span>
    {children}
  </label>
);

const StatCard = ({ title, value, subtitle, icon: Icon, iconClass, iconBg }) => (
  <div className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-slate-500 dark:text-canvas/60">{title}</p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-canvas mt-2 tabular-nums">
          {value}
        </h2>
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconBg}`}>
        <Icon size={21} className={iconClass} />
      </div>
    </div>
    <p className="text-xs text-slate-500 dark:text-canvas/55 mt-4">{subtitle}</p>
  </div>
);

const Sites = () => {
  const [sites, setSites] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [bannerError, setBannerError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setBannerError("");
    try {
      const [sitesRes, companiesRes] = await Promise.all([
        apiFetch("/admin/sites"),
        apiFetch("/admin/companies?company_type=client&status=active"),
      ]);
      setSites(unwrap(sitesRes));
      setCompanies(unwrap(companiesRes));
    } catch (err) {
      setBannerError(err.message || "Failed to load sites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCount = useMemo(
    () => sites.filter((s) => s.status === "active").length,
    [sites]
  );
  const inactiveCount = useMemo(
    () => sites.filter((s) => s.status === "inactive").length,
    [sites]
  );
  const geofencedCount = useMemo(
    () =>
      sites.filter(
        (s) =>
          s.latitude !== null &&
          s.latitude !== "" &&
          s.longitude !== null &&
          s.longitude !== ""
      ).length,
    [sites]
  );

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sites.filter((site) => {
      const matchesStatus =
        statusFilter === "all" || site.status === statusFilter;
      const matchesSearch =
        !q ||
        site.site_name?.toLowerCase().includes(q) ||
        site.site_code?.toLowerCase().includes(q) ||
        site.city?.toLowerCase().includes(q) ||
        site.postcode?.toLowerCase().includes(q) ||
        site.client?.company_name?.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [sites, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      client_company_id: companies[0]?.id ? String(companies[0].id) : "",
    });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (site) => {
    setEditing(site);
    setForm({
      site_code: site.site_code || "",
      site_name: site.site_name || "",
      client_company_id: site.client_company_id ? String(site.client_company_id) : "",
      address_line_1: site.address_line_1 || "",
      address_line_2: site.address_line_2 || "",
      city: site.city || "",
      county: site.county || "",
      postcode: site.postcode || "",
      country: site.country || "United Kingdom",
      latitude: site.latitude ?? "",
      longitude: site.longitude ?? "",
      geofence_radius: site.geofence_radius ?? 100,
      status: site.status || "active",
      site_instructions: site.site_instructions || "",
      notes: site.notes || "",
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setError("");
  };

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        client_company_id: Number(form.client_company_id),
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
        geofence_radius:
          form.geofence_radius === "" ? 100 : Number(form.geofence_radius),
      };

      if (editing) {
        await apiFetch(`/admin/sites/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/admin/sites", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save site.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (site) => {
    if (!window.confirm(`Delete site "${site.site_name}"?`)) return;
    setDeletingId(site.id);
    setBannerError("");
    try {
      await apiFetch(`/admin/sites/${site.id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      setBannerError(err.message || "Unable to delete site.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-2">
            Operations / Sites
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary dark:text-primary-dark">
            Site Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-canvas/55 mt-1.5">
            Manage client locations, site details and GPS geofence verification settings.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface dark:bg-surface-dark border border-primary/15 dark:border-primary-dark/20 text-sm font-semibold text-slate-700 dark:text-canvas hover:border-primary dark:hover:border-primary-dark transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus size={17} />
            Add Site
          </button>
        </div>
      </div>

      {bannerError && (
        <div className="flex items-center gap-2.5 rounded-xl border border-status-absent/30 bg-status-absent/10 px-4 py-3 text-sm text-status-absent dark:text-red-400">
          <AlertCircle size={16} className="shrink-0" />
          <span>{bannerError}</span>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Sites"
          value={sites.length}
          subtitle="Registered client locations"
          icon={MapPin}
          iconClass="text-primary dark:text-primary-dark"
          iconBg="bg-primary/10 dark:bg-primary-dark/15"
        />
        <StatCard
          title="Active Sites"
          value={activeCount}
          subtitle="Open for shift scheduling"
          icon={CheckCircle2}
          iconClass="text-status-ontime"
          iconBg="bg-status-ontime/10"
        />
        <StatCard
          title="Inactive Sites"
          value={inactiveCount}
          subtitle="Currently paused locations"
          icon={AlertCircle}
          iconClass="text-status-late"
          iconBg="bg-status-late/10"
        />
        <StatCard
          title="GPS Configured"
          value={geofencedCount}
          subtitle="Sites with geofence coordinates"
          icon={MapPinned}
          iconClass="text-status-upcoming"
          iconBg="bg-status-upcoming/10"
        />
      </div>

      {/* SITES TABLE CARD */}
      <section className="bg-surface dark:bg-surface-dark border border-primary/10 dark:border-primary-dark/15 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-primary/10 dark:border-primary-dark/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-800 dark:text-canvas">
              Registered Sites
            </h2>
            <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
              {filteredSites.length} {filteredSites.length === 1 ? "site" : "sites"} displayed
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative sm:w-64">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search site, code, city..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-canvas/60 dark:bg-canvas-dark/60 border border-primary/10 dark:border-primary-dark/15 text-sm text-slate-700 dark:text-canvas placeholder:text-slate-400 outline-none focus:border-primary dark:focus:border-primary-dark"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {["all", "active", "inactive"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    statusFilter === st
                      ? "bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark"
                      : "bg-canvas/70 dark:bg-canvas-dark/70 text-slate-600 dark:text-canvas/65 hover:text-primary dark:hover:text-primary-dark"
                  }`}
                >
                  {st === "all" ? "All Statuses" : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[820px]">
            <thead>
              <tr className="bg-canvas/50 dark:bg-canvas-dark/40 border-b border-primary/10 dark:border-primary-dark/15">
                {["Site", "Client Company", "Location", "GPS / Geofence", "Status", "Actions"].map(
                  (heading, idx) => (
                    <th
                      key={heading}
                      className={`px-5 py-3.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${
                        idx === 5 ? "text-right" : ""
                      }`}
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-canvas/60"
                  >
                    Loading sites...
                  </td>
                </tr>
              ) : filteredSites.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-sm text-slate-500 dark:text-canvas/60"
                  >
                    No sites match your current search or status filter.
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => {
                  const hasGps =
                    site.latitude !== null &&
                    site.latitude !== "" &&
                    site.longitude !== null &&
                    site.longitude !== "";
                  const isActive = site.status === "active";

                  return (
                    <tr
                      key={site.id}
                      className="border-b border-primary/8 dark:border-primary-dark/10 last:border-0 hover:bg-canvas/40 dark:hover:bg-canvas-dark/30 transition-colors"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800 dark:text-canvas">
                          {site.site_name}
                        </p>
                        <p className="text-xs font-mono text-slate-400 mt-0.5">
                          {site.site_code}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 text-sm text-slate-700 dark:text-canvas/80">
                          <Building2 size={14} className="text-slate-400 shrink-0" />
                          {site.client?.company_name || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700 dark:text-canvas/80">
                          {[site.city, site.postcode].filter(Boolean).join(", ") || "—"}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {site.address_line_1}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p
                          className={`text-xs font-semibold flex items-center gap-1.5 ${
                            hasGps
                              ? "text-status-ontime dark:text-green-400"
                              : "text-slate-500 dark:text-canvas/55"
                          }`}
                        >
                          <Navigation size={13} />
                          {hasGps ? "GPS configured" : "Not configured"}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                          {site.geofence_radius || 100}m radius
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                            isActive
                              ? "bg-status-ontime/10 text-status-ontime dark:text-green-400"
                              : "bg-status-absent/10 text-status-absent dark:text-red-400"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
                          {site.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(site)}
                            title="Edit site"
                            className="p-2 rounded-lg border border-primary/10 dark:border-primary-dark/15 text-slate-600 dark:text-canvas/75 hover:bg-primary/10 dark:hover:bg-primary-dark/15 hover:text-primary dark:hover:text-primary-dark transition-colors cursor-pointer"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === site.id}
                            onClick={() => handleDelete(site)}
                            title="Delete site"
                            className="p-2 rounded-lg border border-primary/10 dark:border-primary-dark/15 text-slate-600 dark:text-canvas/75 hover:bg-status-absent/10 hover:text-status-absent transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-surface dark:bg-surface-dark border border-primary/15 dark:border-primary-dark/20 rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-primary/10 dark:border-primary-dark/15">
              <div>
                <h2 className="text-lg font-bold text-slate-800 dark:text-canvas">
                  {editing ? "Edit Site" : "Add New Site"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-canvas/55 mt-0.5">
                  Enter the location and GPS geofence configuration details.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-canvas dark:hover:bg-canvas-dark cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* MODAL BODY */}
            <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-6">
              {/* BASIC INFORMATION */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Site name" required>
                    <input
                      type="text"
                      name="site_name"
                      required
                      value={form.site_name}
                      onChange={updateField}
                      placeholder="e.g. Main Office"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Site code" required>
                    <input
                      type="text"
                      name="site_code"
                      required
                      value={form.site_code}
                      onChange={updateField}
                      placeholder="e.g. SITE-001"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Client company" required>
                    <select
                      name="client_company_id"
                      required
                      value={form.client_company_id}
                      onChange={updateField}
                      className={inputClass}
                    >
                      <option value="">Select client company</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.company_name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Status">
                    <select
                      name="status"
                      value={form.status}
                      onChange={updateField}
                      className={inputClass}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </Field>
                </div>
              </section>

              {/* SITE ADDRESS */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                  Site Address
                </h3>
                <div className="space-y-4">
                  <Field label="Address line 1" required>
                    <input
                      type="text"
                      name="address_line_1"
                      required
                      value={form.address_line_1}
                      onChange={updateField}
                      placeholder="Street address"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Address line 2">
                    <input
                      type="text"
                      name="address_line_2"
                      value={form.address_line_2}
                      onChange={updateField}
                      placeholder="Building, unit, etc."
                      className={inputClass}
                    />
                  </Field>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field label="City">
                      <input
                        type="text"
                        name="city"
                        value={form.city}
                        onChange={updateField}
                        placeholder="e.g. London"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="County / State">
                      <input
                        type="text"
                        name="county"
                        value={form.county}
                        onChange={updateField}
                        placeholder="e.g. Greater London"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Postcode">
                      <input
                        type="text"
                        name="postcode"
                        value={form.postcode}
                        onChange={updateField}
                        placeholder="e.g. E14 5AB"
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Country" required>
                      <input
                        type="text"
                        name="country"
                        required
                        value={form.country}
                        onChange={updateField}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </div>
              </section>

              {/* GPS AND GEOFENCE */}
              <section className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark flex items-center gap-1.5">
                    <MapPinned size={14} />
                    GPS & Geofence
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-canvas/55 mt-0.5">
                    Used to verify staff attendance at the correct site location.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Latitude">
                    <input
                      type="number"
                      step="any"
                      name="latitude"
                      value={form.latitude}
                      onChange={updateField}
                      placeholder="51.5074"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Longitude">
                    <input
                      type="number"
                      step="any"
                      name="longitude"
                      value={form.longitude}
                      onChange={updateField}
                      placeholder="-0.1278"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Radius (metres)" required>
                    <input
                      type="number"
                      min="1"
                      max="10000"
                      name="geofence_radius"
                      required
                      value={form.geofence_radius}
                      onChange={updateField}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              {/* ADDITIONAL INFORMATION */}
              <section className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                  Additional Information
                </h3>
                <div className="space-y-4">
                  <Field label="Site instructions">
                    <textarea
                      name="site_instructions"
                      rows={2}
                      value={form.site_instructions}
                      onChange={updateField}
                      placeholder="Instructions for staff at this site..."
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Internal notes">
                    <textarea
                      name="notes"
                      rows={2}
                      value={form.notes}
                      onChange={updateField}
                      placeholder="Internal admin notes..."
                      className={inputClass}
                    />
                  </Field>
                </div>
              </section>

              {error && (
                <div className="rounded-xl border border-status-absent/30 bg-status-absent/10 px-4 py-3 text-sm text-status-absent dark:text-red-400">
                  {error}
                </div>
              )}

              {/* MODAL FOOTER */}
              <div className="flex justify-end gap-3 pt-4 border-t border-primary/10 dark:border-primary-dark/15">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 rounded-xl border border-primary/15 dark:border-primary-dark/20 text-sm font-semibold text-slate-700 dark:text-canvas hover:bg-canvas dark:hover:bg-canvas-dark cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-primary dark:bg-primary-dark text-white dark:text-canvas-dark text-sm font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Site"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sites;
