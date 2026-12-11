
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Save,
  UserRound,
  Camera,
  BriefcaseBusiness,
  MapPin,
  Phone,
  Mail,
  X,
} from "lucide-react";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const inputClass =
  "w-full rounded-xl border border-primary/10 bg-canvas/60 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-primary dark:border-primary-dark/15 dark:bg-canvas-dark/60 dark:text-canvas dark:focus:border-primary-dark";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-slate-600 dark:text-canvas/75";

const initialFormData = {
  name: "",
  dateOfBirth: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  postcode: "",
  employmentType: "Full-time",
  retailExperience: "No",
  experienceMonths: "",
  profilePhoto: null,
};

const StaffForm = ({ onCancel, onSave }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [photoPreview, setPhotoPreview] = useState("");

  // Create and clean up the local photo preview URL.
  useEffect(() => {
    if (!formData.profilePhoto) {
      setPhotoPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(formData.profilePhoto);
    setPhotoPreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [formData.profilePhoto]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    if (name === "profilePhoto") {
      const file = files?.[0];

      if (!file) return;

      const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

      if (!allowedTypes.includes(file.type)) {
        setErrors((previous) => ({
          ...previous,
          profilePhoto: "Please upload a JPG, PNG or WEBP image.",
        }));
        event.target.value = "";
        return;
      }

      if (file.size > MAX_PHOTO_SIZE) {
        setErrors((previous) => ({
          ...previous,
          profilePhoto: "Photo size must not exceed 5 MB.",
        }));
        event.target.value = "";
        return;
      }

      setFormData((previous) => ({
        ...previous,
        profilePhoto: file,
      }));

      setErrors((previous) => ({
        ...previous,
        profilePhoto: "",
      }));

      return;
    }

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Full name is required.";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Please enter a valid full name.";
    }

    if (!formData.dateOfBirth) {
      newErrors.dateOfBirth = "Date of birth is required.";
    } else {
      const dob = new Date(`${formData.dateOfBirth}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (Number.isNaN(dob.getTime()) || dob >= today) {
        newErrors.dateOfBirth = "Date of birth must be in the past.";
      } else {
        const minimumAgeDate = new Date();
        minimumAgeDate.setFullYear(minimumAgeDate.getFullYear() - 18);

        if (dob > minimumAgeDate) {
          newErrors.dateOfBirth = "Staff member must be at least 18 years old.";
        }
      }
    }

    if (!/^0[0-9]{10}$/.test(formData.phone.trim())) {
      newErrors.phone = "Enter an 11-digit UK phone number starting with 0.";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required.";
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      newErrors.email = "Enter a valid email address.";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Residential address is required.";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required.";
    }

    if (!formData.postcode.trim()) {
      newErrors.postcode = "Postcode is required.";
    }

    if (formData.retailExperience === "Yes") {
      const months = Number(formData.experienceMonths);

      if (!formData.experienceMonths || !Number.isInteger(months) || months < 1) {
        newErrors.experienceMonths = "Enter a valid number of months.";
      }
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    const fullAddress = [
      formData.address.trim(),
      formData.city.trim(),
      formData.postcode.trim(),
    ].join(", ");

    onSave({
      id: `demo-${Date.now()}`,
      name: formData.name.trim(),
      dateOfBirth: formData.dateOfBirth,
      phone: formData.phone.trim(),
      email: formData.email.trim().toLowerCase(),
      address: fullAddress,
      location: formData.city.trim(),
      postcode: formData.postcode.trim(),
      employmentType: formData.employmentType,
      retailExperience: formData.retailExperience,
      experienceMonths:
        formData.retailExperience === "Yes"
          ? Number(formData.experienceMonths)
          : 0,
      role: "Security Officer",
      status: "Pending",
      joinedDate: new Date().toLocaleDateString("en-GB"),
      siaNumber: "Not provided",
      profilePhoto: formData.profilePhoto,
    });
  };

  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      {/* PAGE HEADER */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Back to staff directory"
          className="w-10 h-10 shrink-0 rounded-xl border border-primary/10 bg-surface text-primary hover:bg-primary/5 dark:border-primary-dark/15 dark:bg-surface-dark dark:text-primary-dark cursor-pointer"
        >
          <ArrowLeft size={19} className="mx-auto" />
        </button>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-1">
            Administration / Staff / New
          </p>
          <h1 className="text-3xl font-bold text-primary dark:text-primary-dark">
            Add New Staff
          </h1>
          <p className="text-sm text-slate-500 dark:text-canvas/55 mt-1">
            Register a new staff member in Vigil.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* PERSONAL INFORMATION */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center dark:bg-primary-dark/15">
              <UserRound size={19} className="text-primary dark:text-primary-dark" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-primary dark:text-primary-dark">
                Personal Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
                Basic identity details of the staff member.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className={labelClass}>
                Full Name *
              </label>
              <input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full name"
                autoComplete="name"
                className={inputClass}
              />
              {errors.name && (
                <p className="mt-1 text-xs text-danger">{errors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="dateOfBirth" className={labelClass}>
                Date of Birth *
              </label>
              <input
                id="dateOfBirth"
                type="date"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleChange}
                max={new Date().toISOString().split("T")[0]}
                className={inputClass}
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-danger">{errors.dateOfBirth}</p>
              )}
            </div>
          </div>
        </section>

        {/* CONTACT INFORMATION */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center dark:bg-primary-dark/15">
              <MapPin size={19} className="text-primary dark:text-primary-dark" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-primary dark:text-primary-dark">
                Contact Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
                Contact details and residential address.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="phone" className={labelClass}>
                <Phone size={13} className="inline mr-1.5" />
                Phone Number *
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                value={formData.phone}
                onChange={handleChange}
                placeholder="07301803091"
                maxLength={11}
                autoComplete="tel"
                className={inputClass}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-danger">{errors.phone}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className={labelClass}>
                <Mail size={13} className="inline mr-1.5" />
                Email Address *
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                autoComplete="email"
                className={inputClass}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-danger">{errors.email}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="address" className={labelClass}>
                Street Address *
              </label>
              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows={2}
                placeholder="House number, street and area"
                autoComplete="street-address"
                className={`${inputClass} resize-y`}
              />
              {errors.address && (
                <p className="mt-1 text-xs text-danger">{errors.address}</p>
              )}
            </div>

            <div>
              <label htmlFor="city" className={labelClass}>
                City *
              </label>
              <input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. London"
                autoComplete="address-level2"
                className={inputClass}
              />
              {errors.city && (
                <p className="mt-1 text-xs text-danger">{errors.city}</p>
              )}
            </div>

            <div>
              <label htmlFor="postcode" className={labelClass}>
                Postcode *
              </label>
              <input
                id="postcode"
                name="postcode"
                value={formData.postcode}
                onChange={handleChange}
                placeholder="e.g. SW1A 1AA"
                autoComplete="postal-code"
                className={inputClass}
              />
              {errors.postcode && (
                <p className="mt-1 text-xs text-danger">{errors.postcode}</p>
              )}
            </div>
          </div>
        </section>

        {/* EMPLOYMENT INFORMATION */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center dark:bg-primary-dark/15">
              <BriefcaseBusiness size={19} className="text-primary dark:text-primary-dark" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-primary dark:text-primary-dark">
                Employment Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
                Initial employment details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="employmentType" className={labelClass}>
                Employment Type *
              </label>
              <select
                id="employmentType"
                name="employmentType"
                value={formData.employmentType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Casual">Casual</option>
              </select>
            </div>

            <div>
              <label htmlFor="retailExperience" className={labelClass}>
                Previous Retail Experience *
              </label>
              <select
                id="retailExperience"
                name="retailExperience"
                value={formData.retailExperience}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="No">No experience</option>
                <option value="Yes">Yes, has experience</option>
              </select>
            </div>

            {formData.retailExperience === "Yes" && (
              <div>
                <label htmlFor="experienceMonths" className={labelClass}>
                  Experience Duration (Months) *
                </label>
                <input
                  id="experienceMonths"
                  type="number"
                  name="experienceMonths"
                  min="1"
                  step="1"
                  value={formData.experienceMonths}
                  onChange={handleChange}
                  placeholder="e.g. 12"
                  className={inputClass}
                />
                {errors.experienceMonths && (
                  <p className="mt-1 text-xs text-danger">
                    {errors.experienceMonths}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* PROFILE PHOTO */}
        <section className="rounded-2xl border border-primary/10 bg-surface p-5 shadow-sm dark:border-primary-dark/15 dark:bg-surface-dark sm:p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center dark:bg-primary-dark/15">
              <Camera size={19} className="text-primary dark:text-primary-dark" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-primary dark:text-primary-dark">
                Profile Photo
              </h2>
              <p className="text-xs text-slate-500 dark:text-canvas/55 mt-1">
                Upload a clear, full-length uniform photograph.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-28 h-36 shrink-0 rounded-xl border border-primary/10 bg-canvas/60 dark:border-primary-dark/15 dark:bg-canvas-dark/60 overflow-hidden flex items-center justify-center">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Staff profile preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <UserRound size={38} className="text-slate-300" />
              )}
            </div>

            <div className="flex-1 w-full">
              <label
                htmlFor="profilePhoto"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-primary/15 text-sm font-semibold text-primary hover:bg-primary/5 dark:border-primary-dark/20 dark:text-primary-dark dark:hover:bg-primary-dark/10 cursor-pointer"
              >
                <Camera size={16} />
                Choose Photo
              </label>

              <input
                id="profilePhoto"
                type="file"
                name="profilePhoto"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleChange}
                className="sr-only"
              />

              <p className="text-xs text-slate-400 mt-2">
                JPG, PNG or WEBP. Maximum file size: 5 MB.
              </p>

              {formData.profilePhoto && (
                <div className="flex items-center gap-2 mt-3">
                  <p className="text-xs text-slate-600 dark:text-canvas/70 truncate">
                    {formData.profilePhoto.name}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData((previous) => ({
                        ...previous,
                        profilePhoto: null,
                      }))
                    }
                    className="text-danger cursor-pointer"
                    aria-label="Remove profile photo"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              {errors.profilePhoto && (
                <p className="mt-2 text-xs text-danger">
                  {errors.profilePhoto}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* FORM ACTIONS */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-primary/15 text-sm font-semibold text-slate-600 hover:bg-primary/5 dark:border-primary-dark/20 dark:text-canvas/75 dark:hover:bg-primary-dark/10 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-sm font-semibold text-white hover:opacity-90 dark:bg-primary-dark dark:text-canvas-dark cursor-pointer"
          >
            <Save size={16} />
            Save Staff
          </button>
        </div>
      </form>
    </div>
  );
};

export default StaffForm;
