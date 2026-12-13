import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Globe,
  MapPin,
  Users,
  FileText,
  Edit3,
  Power,
  X,
  AlertCircle,
  CheckCircle2,
  Briefcase,
  Eye,
  UserPlus,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

const inputClass =
  "w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/70 px-3.5 py-2.5 text-sm text-slate-800 dark:text-canvas placeholder:text-slate-400 dark:placeholder:text-canvas/40 outline-none transition focus:border-primary dark:focus:border-primary-dark focus:ring-2 focus:ring-primary/10 dark:focus:ring-primary-dark/10 dark:[color-scheme:dark]";

const cardClass =
  "rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-sm";

const iconClass = "shrink-0 text-primary dark:text-primary-dark";

const emptyCompanyForm = {
  company_name: "",
  trading_name: "",
  registration_number: "",
  company_type: "client",
  email: "",
  phone: "",
  website: "",
  address_line_1: "",
  address_line_2: "",
  city: "",
  county: "",
  postcode: "",
  country: "United Kingdom",
  status: "active",
  notes: "",
};

const emptyContactForm = {
  full_name: "",
  job_title: "",
  email: "",
  phone: "",
  is_primary: false,
  notes: "",
};

const emptyContractForm = {
  contract_reference: "",
  title: "",
  start_date: "",
  end_date: "",
  billing_rate: "",
  status: "active",
  notes: "",
};

function Field({ label, required = false, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-secondary dark:text-secondary-dark">
        {label}
        {required && <span className="ml-1 text-status-absent">*</span>}
      </span>
      {children}
    </label>
  );
}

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

        <div
          className={`rounded-xl border p-3 ${
            accent ||
            "bg-primary/10 dark:bg-primary-dark/15 border-primary/10 dark:border-primary-dark/15"
          }`}
        >
          <Icon size={20} className={iconClass} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

export default function Clients() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modal, setModal] = useState(null); // "create" | "edit" | "details"
  const [editingCompany, setEditingCompany] = useState(null);
  const [companyForm, setCompanyForm] = useState(emptyCompanyForm);

  const [detailCompany, setDetailCompany] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("contacts");
  const [contactForm, setContactForm] = useState(emptyContactForm);
  const [contractForm, setContractForm] = useState(emptyContractForm);

  const loadCompanies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (typeFilter !== "all") params.set("company_type", typeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const query = params.toString();
      const res = await apiFetch(`/admin/companies${query ? `?${query}` : ""}`);
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setCompanies(list);
    } catch (err) {
      setError(err.message || "Unable to load companies.");
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCompanies();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCompanies]);

  const stats = useMemo(() => {
    const total = companies.length;
    const clients = companies.filter((c) => c.company_type === "client").length;
    const suppliers = companies.filter((c) => c.company_type === "staff_supplier").length;
    const active = companies.filter((c) => c.status === "active").length;
    const totalSites = companies.reduce((sum, c) => sum + Number(c.sites_count || 0), 0);
    return { total, clients, suppliers, active, totalSites };
  }, [companies]);

  const openCreateModal = () => {
    setEditingCompany(null);
    setCompanyForm(emptyCompanyForm);
    setError("");
    setModal("create");
  };

  const openEditModal = (company) => {
    setEditingCompany(company);
    setCompanyForm({
      company_name: company.company_name || "",
      trading_name: company.trading_name || "",
      registration_number: company.registration_number || "",
      company_type: company.company_type || "client",
      email: company.email || "",
      phone: company.phone || "",
      website: company.website || "",
      address_line_1: company.address_line_1 || "",
      address_line_2: company.address_line_2 || "",
      city: company.city || "",
      county: company.county || "",
      postcode: company.postcode || "",
      country: company.country || "United Kingdom",
      status: company.status || "active",
      notes: company.notes || "",
    });
    setError("");
    setModal("edit");
  };

  const openDetailsModal = async (company, tab = "contacts") => {
    setDetailCompany(company);
    setActiveTab(tab);
    setContactForm(emptyContactForm);
    setContractForm(emptyContractForm);
    setError("");
    setModal("details");
    setDetailLoading(true);

    try {
      const res = await apiFetch(`/admin/companies/${company.id}`);
      if (res?.company) {
        setDetailCompany(res.company);
      }
    } catch (err) {
      setError(err.message || "Unable to load company details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = Object.fromEntries(
        Object.entries(companyForm).map(([k, v]) => [k, v === "" ? null : v])
      );
      payload.company_name = companyForm.company_name.trim();
      payload.company_type = companyForm.company_type;
      payload.status = companyForm.status;

      if (modal === "edit" && editingCompany) {
        await apiFetch(`/admin/companies/${editingCompany.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Company updated successfully.");
      } else {
        await apiFetch("/admin/companies", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Company created successfully.");
      }

      setModal(null);
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to save company.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (company) => {
    const isDeactivating = company.status === "active";
    if (
      !window.confirm(
        isDeactivating
          ? `Deactivate "${company.company_name}"?`
          : `Reactivate "${company.company_name}"?`
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      if (isDeactivating) {
        await apiFetch(`/admin/companies/${company.id}`, {
          method: "DELETE",
        });
        setSuccess("Company deactivated successfully.");
      } else {
        await apiFetch(`/admin/companies/${company.id}`, {
          method: "PUT",
          body: JSON.stringify({ status: "active" }),
        });
        setSuccess("Company reactivated successfully.");
      }
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to update company status.");
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!detailCompany) return;
    setSaving(true);
    setError("");

    try {
      await apiFetch(`/admin/companies/${detailCompany.id}/contacts`, {
        method: "POST",
        body: JSON.stringify({
          ...contactForm,
          job_title: contactForm.job_title || null,
          email: contactForm.email || null,
          phone: contactForm.phone || null,
          notes: contactForm.notes || null,
        }),
      });
      setContactForm(emptyContactForm);
      const res = await apiFetch(`/admin/companies/${detailCompany.id}`);
      if (res?.company) setDetailCompany(res.company);
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to add contact.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (contactId) => {
    if (!detailCompany || !window.confirm("Remove this contact?")) return;
    setError("");

    try {
      await apiFetch(`/admin/companies/${detailCompany.id}/contacts/${contactId}`, {
        method: "DELETE",
      });
      const res = await apiFetch(`/admin/companies/${detailCompany.id}`);
      if (res?.company) setDetailCompany(res.company);
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to remove contact.");
    }
  };

  const handleAddContract = async (e) => {
    e.preventDefault();
    if (!detailCompany) return;
    setSaving(true);
    setError("");

    try {
      await apiFetch(`/admin/companies/${detailCompany.id}/contracts`, {
        method: "POST",
        body: JSON.stringify({
          ...contractForm,
          contract_reference: contractForm.contract_reference || null,
          start_date: contractForm.start_date || null,
          end_date: contractForm.end_date || null,
          billing_rate: contractForm.billing_rate ? Number(contractForm.billing_rate) : null,
          notes: contractForm.notes || null,
        }),
      });
      setContractForm(emptyContractForm);
      const res = await apiFetch(`/admin/companies/${detailCompany.id}`);
      if (res?.company) setDetailCompany(res.company);
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to add contract.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContract = async (contractId) => {
    if (!detailCompany || !window.confirm("Remove this contract?")) return;
    setError("");

    try {
      await apiFetch(`/admin/companies/${detailCompany.id}/contracts/${contractId}`, {
        method: "DELETE",
      });
      const res = await apiFetch(`/admin/companies/${detailCompany.id}`);
      if (res?.company) setDetailCompany(res.company);
      await loadCompanies();
    } catch (err) {
      setError(err.message || "Unable to remove contract.");
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Commercial Directory
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-primary dark:text-primary-dark sm:text-3xl">
            Clients & Suppliers
          </h1>
          <p className="mt-1 text-sm text-secondary dark:text-secondary-dark">
            Manage client organizations, staff suppliers, key contacts, and service contracts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadCompanies}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-surface dark:bg-surface-dark px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5 dark:hover:bg-primary-dark/10 disabled:opacity-50"
          >
            <RefreshCw size={16} className={`${iconClass} ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
          >
            <Plus size={17} className="text-white dark:text-[#051311]" />
            Add Company
          </button>
        </div>
      </div>

      {/* Banners */}
      {error && !modal && (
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

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total Companies"
          value={stats.total}
          icon={Building2}
          description="Registered organizations"
        />
        <StatCard
          label="Client Companies"
          value={stats.clients}
          icon={Briefcase}
          description="Contracted sites"
          accent="bg-status-ontime/10 border-status-ontime/15"
        />
        <StatCard
          label="Staff Suppliers"
          value={stats.suppliers}
          icon={Users}
          description="Partner agencies"
        />
        <StatCard
          label="Active Accounts"
          value={stats.active}
          icon={CheckCircle2}
          description="Operational status"
          accent="bg-status-ontime/10 border-status-ontime/15"
        />
        <StatCard
          label="Managed Sites"
          value={stats.totalSites}
          icon={MapPin}
          description="Linked client locations"
        />
      </div>

      {/* Filters */}
      <div className={`${cardClass} p-4`}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary dark:text-secondary-dark"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company name, trading name, or registration no..."
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={inputClass}
          >
            <option value="all">All company types</option>
            <option value="client">Clients</option>
            <option value="staff_supplier">Staff Suppliers</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={inputClass}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Companies Table */}
      {loading ? (
        <div className={`${cardClass} flex min-h-[260px] flex-col items-center justify-center gap-3 p-12`}>
          <RefreshCw size={26} className={`${iconClass} animate-spin`} />
          <p className="text-sm font-semibold text-primary dark:text-primary-dark">
            Loading companies...
          </p>
        </div>
      ) : companies.length === 0 ? (
        <div className={`${cardClass} flex flex-col items-center justify-center px-6 py-16 text-center`}>
          <div className="rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-4">
            <Building2 size={30} className={iconClass} />
          </div>
          <h3 className="mt-4 font-bold text-slate-800 dark:text-canvas">
            No companies found
          </h3>
          <p className="mt-1 max-w-sm text-sm text-secondary dark:text-secondary-dark">
            Add your first client or staff supplier company to link sites, contracts, and personnel.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-90 dark:bg-primary-dark dark:text-[#051311]"
          >
            <Plus size={16} className="text-white dark:text-[#051311]" />
            Add Company
          </button>
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-primary/10 dark:border-primary-dark/15 bg-canvas/50 dark:bg-canvas-dark/50 text-xs font-semibold uppercase tracking-wider text-secondary dark:text-secondary-dark">
                <tr>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-4 py-3.5">Type</th>
                  <th className="px-4 py-3.5">Contact & Location</th>
                  <th className="px-4 py-3.5">Portfolio</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/10 dark:divide-primary-dark/15">
                {companies.map((company) => (
                  <tr
                    key={company.id}
                    className="transition hover:bg-primary/[0.03] dark:hover:bg-primary-dark/[0.04]"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-primary/10 dark:bg-primary-dark/15 p-2.5">
                          <Building2 size={17} className={iconClass} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-canvas">
                            {company.company_name}
                          </p>
                          <p className="mt-0.5 text-xs text-secondary dark:text-secondary-dark">
                            {company.trading_name
                              ? `Trading as ${company.trading_name}`
                              : company.registration_number
                              ? `Reg: ${company.registration_number}`
                              : "No registration no."}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          company.company_type === "client"
                            ? "border-primary/20 bg-primary/10 text-primary dark:border-primary-dark/25 dark:bg-primary-dark/15 dark:text-primary-dark"
                            : "border-status-late/25 bg-status-late/10 text-status-late"
                        }`}
                      >
                        {company.company_type === "client" ? "Client" : "Staff Supplier"}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-xs text-secondary dark:text-secondary-dark">
                      <div className="space-y-1">
                        {company.email && (
                          <p className="flex items-center gap-1.5">
                            <Mail size={13} className={iconClass} />
                            <span>{company.email}</span>
                          </p>
                        )}
                        {company.phone && (
                          <p className="flex items-center gap-1.5">
                            <Phone size={13} className={iconClass} />
                            <span>{company.phone}</span>
                          </p>
                        )}
                        {(company.city || company.postcode) && (
                          <p className="flex items-center gap-1.5">
                            <MapPin size={13} className={iconClass} />
                            <span>
                              {[company.city, company.postcode].filter(Boolean).join(", ")}
                            </span>
                          </p>
                        )}
                        {!company.email && !company.phone && !company.city && (
                          <span className="opacity-60">No contact details</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => openDetailsModal(company, "contacts")}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 px-2.5 py-1 font-semibold text-slate-700 dark:text-canvas/90 transition hover:border-primary dark:hover:border-primary-dark"
                        >
                          <Users size={12} className={iconClass} />
                          {company.contacts_count ?? 0} Contacts
                        </button>
                        <button
                          type="button"
                          onClick={() => openDetailsModal(company, "contracts")}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 px-2.5 py-1 font-semibold text-slate-700 dark:text-canvas/90 transition hover:border-primary dark:hover:border-primary-dark"
                        >
                          <FileText size={12} className={iconClass} />
                          {company.contracts_count ?? 0} Contracts
                        </button>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-primary/5 dark:bg-primary-dark/10 px-2.5 py-1 font-medium text-secondary dark:text-secondary-dark">
                          <MapPin size={12} className={iconClass} />
                          {company.sites_count ?? 0} Sites
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${
                          company.status === "active"
                            ? "border-status-ontime/25 bg-status-ontime/10 text-status-ontime"
                            : "border-slate-500/25 bg-slate-500/10 text-slate-500 dark:text-slate-300"
                        }`}
                      >
                        {company.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetailsModal(company, "contacts")}
                          title="Manage Contacts & Contracts"
                          className="inline-flex items-center gap-1 rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 px-2.5 py-1.5 text-xs font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/10 dark:hover:bg-primary-dark/15"
                        >
                          <Eye size={14} />
                          Manage
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(company)}
                          title="Edit Company"
                          className="rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/60 p-2 text-slate-700 dark:text-canvas transition hover:bg-primary/10 dark:hover:bg-primary-dark/15"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(company)}
                          title={company.status === "active" ? "Deactivate" : "Reactivate"}
                          className={`rounded-xl border p-2 transition ${
                            company.status === "active"
                              ? "border-status-absent/20 bg-status-absent/10 text-status-absent hover:bg-status-absent/20"
                              : "border-status-ontime/20 bg-status-ontime/10 text-status-ontime hover:bg-status-ontime/20"
                          }`}
                        >
                          <Power size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(modal === "create" || modal === "edit") && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setModal(null)}
        >
          <div
            className={`${cardClass} vigil-scroll my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto p-5 shadow-2xl sm:p-6`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 dark:bg-primary-dark/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                  <Building2 size={13} />
                  {modal === "create" ? "New Organization" : "Update Organization"}
                </span>
                <h2 className="mt-2 text-xl font-bold text-primary dark:text-primary-dark">
                  {modal === "create" ? "Add Client or Supplier" : "Edit Company"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 text-primary dark:text-primary-dark hover:bg-primary/10"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-status-absent/25 bg-status-absent/10 p-3 text-sm text-status-absent">
                <AlertCircle size={16} className="shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSaveCompany} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Company Name" required>
                  <input
                    required
                    value={companyForm.company_name}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, company_name: e.target.value }))
                    }
                    placeholder="e.g. Mitie Security Ltd"
                    className={inputClass}
                  />
                </Field>

                <Field label="Trading Name">
                  <input
                    value={companyForm.trading_name}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, trading_name: e.target.value }))
                    }
                    placeholder="Optional trading name"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Company Type" required>
                  <select
                    value={companyForm.company_type}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, company_type: e.target.value }))
                    }
                    className={inputClass}
                  >
                    <option value="client">Client</option>
                    <option value="staff_supplier">Staff Supplier</option>
                  </select>
                </Field>

                <Field label="Registration No.">
                  <input
                    value={companyForm.registration_number}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({
                        ...prev,
                        registration_number: e.target.value,
                      }))
                    }
                    placeholder="Companies House #"
                    className={inputClass}
                  />
                </Field>

                <Field label="Status">
                  <select
                    value={companyForm.status}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, status: e.target.value }))
                    }
                    className={inputClass}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Email">
                  <input
                    type="email"
                    value={companyForm.email}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="ops@company.co.uk"
                    className={inputClass}
                  />
                </Field>

                <Field label="Phone">
                  <input
                    value={companyForm.phone}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+44 20 7946 0000"
                    className={inputClass}
                  />
                </Field>

                <Field label="Website">
                  <input
                    type="url"
                    value={companyForm.website}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, website: e.target.value }))
                    }
                    placeholder="https://example.co.uk"
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Address Line 1">
                  <input
                    value={companyForm.address_line_1}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, address_line_1: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Address Line 2">
                  <input
                    value={companyForm.address_line_2}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, address_line_2: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field label="City">
                  <input
                    value={companyForm.city}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="County">
                  <input
                    value={companyForm.county}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, county: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Postcode">
                  <input
                    value={companyForm.postcode}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, postcode: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Country">
                  <input
                    value={companyForm.country}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({ ...prev, country: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Notes">
                <textarea
                  rows="2"
                  value={companyForm.notes}
                  onChange={(e) =>
                    setCompanyForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Account instructions, SLA notes, or billing preferences..."
                  className={inputClass}
                />
              </Field>

              <div className="flex flex-col-reverse gap-2 border-t border-primary/10 dark:border-primary-dark/15 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-primary/15 dark:border-primary-dark/20 px-5 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark transition hover:bg-primary/5"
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
                    <CheckCircle2 size={16} className="text-white dark:text-[#051311]" />
                  )}
                  {saving ? "Saving..." : modal === "create" ? "Create Company" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Company Contacts & Contracts Modal */}
      {modal === "details" && detailCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setModal(null)}
        >
          <div
            className={`${cardClass} vigil-scroll my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5 shadow-2xl sm:p-6`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-primary/10 dark:bg-primary-dark/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                    {detailCompany.company_type === "client" ? "Client Account" : "Staff Supplier"}
                  </span>
                  {detailCompany.website && (
                    <a
                      href={detailCompany.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-secondary hover:underline dark:text-secondary-dark"
                    >
                      <Globe size={12} />
                      Website
                    </a>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-800 dark:text-canvas">
                  {detailCompany.company_name}
                </h2>
                <p className="mt-0.5 text-xs text-secondary dark:text-secondary-dark">
                  Manage point-of-contact personnel and active service contracts.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/50 dark:bg-canvas-dark/50 text-primary dark:text-primary-dark hover:bg-primary/10"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-status-absent/25 bg-status-absent/10 p-3 text-sm text-status-absent">
                <AlertCircle size={16} className="shrink-0" />
                {error}
              </div>
            )}

            {/* Tabs */}
            <div className="mb-5 flex gap-2 border-b border-primary/10 dark:border-primary-dark/15 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab("contacts")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeTab === "contacts"
                    ? "bg-primary text-white dark:bg-primary-dark dark:text-[#051311]"
                    : "border border-primary/15 dark:border-primary-dark/20 text-secondary dark:text-secondary-dark hover:bg-primary/5"
                }`}
              >
                <Users size={14} />
                Contacts ({detailCompany.contacts?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("contracts")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeTab === "contracts"
                    ? "bg-primary text-white dark:bg-primary-dark dark:text-[#051311]"
                    : "border border-primary/15 dark:border-primary-dark/20 text-secondary dark:text-secondary-dark hover:bg-primary/5"
                }`}
              >
                <FileText size={14} />
                Contracts ({detailCompany.contracts?.length || 0})
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-12">
                <RefreshCw size={24} className={`${iconClass} animate-spin`} />
              </div>
            ) : activeTab === "contacts" ? (
              <div className="space-y-5">
                <form
                  onSubmit={handleAddContact}
                  className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/40 dark:bg-canvas-dark/40 p-4 space-y-3"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                    Add New Contact
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={contactForm.full_name}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, full_name: e.target.value }))
                      }
                      placeholder="Full name *"
                      className={inputClass}
                    />
                    <input
                      value={contactForm.job_title}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, job_title: e.target.value }))
                      }
                      placeholder="Job title (e.g. Site Manager)"
                      className={inputClass}
                    />
                    <input
                      type="email"
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="Email address"
                      className={inputClass}
                    />
                    <input
                      value={contactForm.phone}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="Phone number"
                      className={inputClass}
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-secondary dark:text-secondary-dark">
                      <input
                        type="checkbox"
                        checked={contactForm.is_primary}
                        onChange={(e) =>
                          setContactForm((prev) => ({ ...prev, is_primary: e.target.checked }))
                        }
                        className="rounded border-primary/30"
                      />
                      Primary contact
                    </label>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]"
                    >
                      <UserPlus size={14} className="text-white dark:text-[#051311]" />
                      Add Contact
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(detailCompany.contacts || []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-secondary dark:text-secondary-dark">
                      No contacts added yet.
                    </p>
                  ) : (
                    detailCompany.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/30 dark:bg-canvas-dark/30 px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-800 dark:text-canvas">
                              {c.full_name}
                            </p>
                            {c.is_primary && (
                              <span className="rounded-full bg-status-ontime/15 px-2 py-0.5 text-[10px] font-bold text-status-ontime">
                                Primary
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-secondary dark:text-secondary-dark">
                            {[c.job_title, c.email, c.phone].filter(Boolean).join(" • ") ||
                              "No details"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(c.id)}
                          className="rounded-lg p-1.5 text-status-absent hover:bg-status-absent/10"
                          title="Delete contact"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <form
                  onSubmit={handleAddContract}
                  className="rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/40 dark:bg-canvas-dark/40 p-4 space-y-3"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-primary dark:text-primary-dark">
                    Add Service Contract
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={contractForm.title}
                      onChange={(e) =>
                        setContractForm((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="Contract title *"
                      className={inputClass}
                    />
                    <input
                      value={contractForm.contract_reference}
                      onChange={(e) =>
                        setContractForm((prev) => ({
                          ...prev,
                          contract_reference: e.target.value,
                        }))
                      }
                      placeholder="Reference code (e.g. TLS-2026-01)"
                      className={inputClass}
                    />
                    <input
                      type="date"
                      value={contractForm.start_date}
                      onChange={(e) =>
                        setContractForm((prev) => ({ ...prev, start_date: e.target.value }))
                      }
                      className={inputClass}
                    />
                    <input
                      type="date"
                      value={contractForm.end_date}
                      onChange={(e) =>
                        setContractForm((prev) => ({ ...prev, end_date: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311]"
                    >
                      <Plus size={14} className="text-white dark:text-[#051311]" />
                      Add Contract
                    </button>
                  </div>
                </form>

                <div className="space-y-2">
                  {(detailCompany.contracts || []).length === 0 ? (
                    <p className="py-6 text-center text-xs text-secondary dark:text-secondary-dark">
                      No contracts recorded yet.
                    </p>
                  ) : (
                    detailCompany.contracts.map((ct) => (
                      <div
                        key={ct.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-primary/10 dark:border-primary-dark/15 bg-canvas/30 dark:bg-canvas-dark/30 px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-800 dark:text-canvas">
                            {ct.title || ct.contract_reference || `Contract #${ct.id}`}
                          </p>
                          <p className="mt-0.5 text-xs text-secondary dark:text-secondary-dark">
                            {[
                              ct.contract_reference,
                              ct.start_date ? `From ${ct.start_date}` : null,
                              ct.end_date ? `To ${ct.end_date}` : null,
                            ]
                              .filter(Boolean)
                              .join(" • ") || "Active service agreement"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteContract(ct.id)}
                          className="rounded-lg p-1.5 text-status-absent hover:bg-status-absent/10"
                          title="Delete contract"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
