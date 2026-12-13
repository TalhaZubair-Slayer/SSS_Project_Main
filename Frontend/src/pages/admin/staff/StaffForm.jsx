import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Save,
  UserRound,
  BriefcaseBusiness,
  MapPin,
  Phone,
  Mail,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { apiFetch } from "../../../utils/api";

const inputClass =
  "w-full rounded-xl border border-primary/15 dark:border-primary-dark/20 bg-canvas/60 dark:bg-canvas-dark/70 px-3.5 py-2.5 text-sm text-slate-800 dark:text-canvas placeholder:text-slate-400 dark:placeholder:text-canvas/40 outline-none transition focus:border-primary dark:focus:border-primary-dark focus:ring-2 focus:ring-primary/10 dark:focus:ring-primary-dark/10 dark:[color-scheme:dark]";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-secondary dark:text-secondary-dark";

const generateStaffCode = () => {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `VGL-${num}`;
};

const StaffForm = ({ initialStaff = null, onCancel, onSaved }) => {
  const isEdit = Boolean(initialStaff?.id);

  const [positions, setPositions] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState(() => ({
    staff_code: initialStaff?.staff_code || generateStaffCode(),
    first_name: initialStaff?.first_name || "",
    middle_name: initialStaff?.middle_name || "",
    last_name: initialStaff?.last_name || "",
    known_as: initialStaff?.known_as || "",
    date_of_birth: initialStaff?.date_of_birth ? String(initialStaff.date_of_birth).slice(0, 10) : "",
    phone: initialStaff?.phone || "",
    email: initialStaff?.email || "",
    address_line_1: initialStaff?.address_line_1 || "",
    address_line_2: initialStaff?.address_line_2 || "",
    city: initialStaff?.city || "",
    county: initialStaff?.county || "",
    postcode: initialStaff?.postcode || "",
    country: initialStaff?.country || "United Kingdom",
    job_position_id: initialStaff?.job_position_id ? String(initialStaff.job_position_id) : "",
    employer_company_id: initialStaff?.employer_company_id ? String(initialStaff.employer_company_id) : "",
    employment_type: initialStaff?.employment_type || "full_time",
    employment_status: initialStaff?.employment_status || "active",
    start_date: initialStaff?.start_date ? String(initialStaff.start_date).slice(0, 10) : "",
    max_weekly_hours: initialStaff?.max_weekly_hours ?? "48",
    can_drive: Boolean(initialStaff?.can_drive),
    notes: initialStaff?.notes || "",
  }));

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/admin/job-positions?status=active").catch(() => ({ data: [] })),
      apiFetch("/admin/companies?company_type=staff_supplier&status=active").catch(() => ({ data: [] })),
    ]).then(([posRes, supRes]) => {
      if (!active) return;
      setPositions(Array.isArray(posRes?.data) ? posRes.data : []);
      setSuppliers(Array.isArray(supRes?.data) ? supRes.data : []);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const next = {};
    if (!formData.staff_code.trim()) next.staff_code = "Staff code is required.";
    if (!formData.first_name.trim()) next.first_name = "First name is required.";
    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      next.email = "Enter a valid email address.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setSubmitError("");

    try {
      const payload = {
        staff_code: formData.staff_code.trim(),
        first_name: formData.first_name.trim(),
        middle_name: formData.middle_name.trim() || null,
        last_name: formData.last_name.trim() || null,
        known_as: formData.known_as.trim() || null,
        date_of_birth: formData.date_of_birth || null,
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        address_line_1: formData.address_line_1.trim() || null,
        address_line_2: formData.address_line_2.trim() || null,
        city: formData.city.trim() || null,
        county: formData.county.trim() || null,
        postcode: formData.postcode.trim() || null,
        country: formData.country.trim() || "United Kingdom",
        job_position_id: formData.job_position_id ? Number(formData.job_position_id) : null,
        employer_company_id: formData.employer_company_id ? Number(formData.employer_company_id) : null,
        employment_type: formData.employment_type,
        employment_status: formData.employment_status,
        start_date: formData.start_date || null,
        max_weekly_hours:
          formData.max_weekly_hours !== "" && formData.max_weekly_hours !== null
            ? Number(formData.max_weekly_hours)
            : null,
        can_drive: Boolean(formData.can_drive),
        notes: formData.notes.trim() || null,
      };

      const res = isEdit
        ? await apiFetch(`/admin/staff/${initialStaff.id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await apiFetch("/admin/staff", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      onSaved(res?.staff || res);
    } catch (err) {
      setSubmitError(err.message || "Unable to save staff member.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back to staff directory"
          className="h-10 w-10 shrink-0 rounded-xl border border-primary/15 bg-surface text-primary hover:bg-primary/5 dark:border-primary-dark/20 dark:bg-surface-dark dark:text-primary-dark cursor-pointer"
        >
          <ArrowLeft size={19} className="mx-auto" />
        </button>

        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Workforce Management / {isEdit ? "Edit Profile" : "Onboarding"}
          </p>
          <h1 className="text-2xl font-bold text-primary dark:text-primary-dark sm:text-3xl">
            {isEdit ? `Edit ${initialStaff.first_name}` : "Add New Staff"}
          </h1>
          <p className="mt-1 text-sm text-secondary dark:text-secondary-dark">
            {isEdit
              ? "Update officer details, role assignment, and employment terms."
              : "Register a new officer or contractor in Vigil."}
          </p>
        </div>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 rounded-xl border border-status-absent/25 bg-status-absent/10 p-3.5 text-sm text-status-absent">
          <AlertCircle size={17} className="shrink-0" />
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Identity */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary-dark/15">
              <UserRound size={19} className="text-primary dark:text-primary-dark" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-canvas">
                Identity & Personal Details
              </h2>
              <p className="text-xs text-secondary dark:text-secondary-dark">
                Legal name, staff identifier, and date of birth.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelClass}>Staff Code *</label>
              <input
                name="staff_code"
                value={formData.staff_code}
                onChange={handleChange}
                placeholder="VGL-1001"
                className={inputClass}
              />
              {errors.staff_code && (
                <p className="mt-1 text-xs text-status-absent">{errors.staff_code}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>First Name *</label>
              <input
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                placeholder="First name"
                className={inputClass}
              />
              {errors.first_name && (
                <p className="mt-1 text-xs text-status-absent">{errors.first_name}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Middle Name</label>
              <input
                name="middle_name"
                value={formData.middle_name}
                onChange={handleChange}
                placeholder="Optional"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Last Name</label>
              <input
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                placeholder="Surname"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Known As</label>
              <input
                name="known_as"
                value={formData.known_as}
                onChange={handleChange}
                placeholder="Preferred name"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type="date"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Contact & Address */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary-dark/15">
              <MapPin size={19} className="text-primary dark:text-primary-dark" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-canvas">
                Contact & Residential Address
              </h2>
              <p className="text-xs text-secondary dark:text-secondary-dark">
                Direct contact channels and UK home address.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>
                <Phone size={12} className="mr-1 inline" />
                Phone Number
              </label>
              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="07700 900077"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>
                <Mail size={12} className="mr-1 inline" />
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="officer@trustlock.co.uk"
                className={inputClass}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-status-absent">{errors.email}</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Address Line 1</label>
              <input
                name="address_line_1"
                value={formData.address_line_1}
                onChange={handleChange}
                placeholder="Street address"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Address Line 2</label>
              <input
                name="address_line_2"
                value={formData.address_line_2}
                onChange={handleChange}
                placeholder="Apartment, building (optional)"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>City</label>
              <input
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. Maidstone"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>County</label>
              <input
                name="county"
                value={formData.county}
                onChange={handleChange}
                placeholder="e.g. Kent"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Postcode</label>
              <input
                name="postcode"
                value={formData.postcode}
                onChange={handleChange}
                placeholder="e.g. ME14 1AA"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Country</label>
              <input
                name="country"
                value={formData.country}
                onChange={handleChange}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Employment & Role */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary-dark/15">
              <BriefcaseBusiness size={19} className="text-primary dark:text-primary-dark" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-canvas">
                Role & Employment Terms
              </h2>
              <p className="text-xs text-secondary dark:text-secondary-dark">
                Position eligibility, supplier agency, working hours, and operational flags.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className={labelClass}>Job Position</label>
              <select
                name="job_position_id"
                value={formData.job_position_id}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Select position (optional)</option>
                {positions.map((pos) => (
                  <option key={pos.id} value={pos.id}>
                    {pos.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Supplier Agency</label>
              <select
                name="employer_company_id"
                value={formData.employer_company_id}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="">Direct / Internal Staff</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.company_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Employment Type</label>
              <select
                name="employment_type"
                value={formData.employment_type}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="casual">Casual</option>
                <option value="contractor">Contractor</option>
                <option value="temporary">Temporary</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Employment Status</label>
              <select
                name="employment_status"
                value={formData.employment_status}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="terminated">Terminated</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Start Date</label>
              <input
                type="date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Max Weekly Hours</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="168"
                name="max_weekly_hours"
                value={formData.max_weekly_hours}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            <div className="flex items-center pt-2 sm:col-span-2 lg:col-span-3">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-700 dark:text-canvas/90 cursor-pointer">
                <input
                  type="checkbox"
                  name="can_drive"
                  checked={formData.can_drive}
                  onChange={handleChange}
                  className="h-4 w-4 rounded border-primary/30"
                />
                Holds valid driving licence / mobile patrol eligible
              </label>
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelClass}>Internal Notes</label>
              <textarea
                rows={2}
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="SIA badge notes, vetting status, or site preferences..."
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-primary/15 px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/5 dark:border-primary-dark/20 dark:text-primary-dark dark:hover:bg-primary-dark/10 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50 dark:bg-primary-dark dark:text-[#051311] cursor-pointer"
          >
            {saving ? (
              <RefreshCw size={16} className="animate-spin text-white dark:text-[#051311]" />
            ) : (
              <Save size={16} className="text-white dark:text-[#051311]" />
            )}
            {saving ? "Saving..." : isEdit ? "Update Staff" : "Create Staff"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default StaffForm;
