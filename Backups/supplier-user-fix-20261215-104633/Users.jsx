import { useCallback, useEffect, useState } from "react";
import {
  Users, UserPlus, Search, RefreshCw, ShieldCheck, Building2,
  Pencil, Power, X, Eye, EyeOff, AlertCircle, CheckCircle2
} from "lucide-react";
import { apiFetch } from "../../utils/api";

const emptyForm = {
  name: "",
  username: "",
  email: "",
  phone: "",
  password: "",
  role: "admin",
  company_id: "",
  status: "active",
};

const inputClass =
  "w-full rounded-xl px-3.5 py-2.5 text-sm outline-none transition " +
  "bg-canvas/60 dark:bg-canvas-dark/70 border border-primary/15 " +
  "dark:border-primary-dark/20 text-slate-800 dark:text-canvas " +
  "placeholder:text-slate-400 dark:placeholder:text-canvas/40 " +
  "focus:border-accent";

const StatCard = ({ label, value, icon: Icon, description }) => (
  <div className="rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-500 dark:text-canvas/55">{label}</p>
        <p className="mt-1 text-2xl font-bold text-primary dark:text-primary-dark">{value}</p>
      </div>
      <div className="rounded-xl bg-accent/10 p-3 text-accent"><Icon size={21} /></div>
    </div>
    <p className="mt-2 text-xs text-slate-400">{description}</p>
  </div>
);

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const [firstUsers, companyResponse] = await Promise.all([
        apiFetch(`/admin/users?${params.toString()}`),
        apiFetch("/admin/companies?company_type=client&status=active"),
      ]);

      const allUsers = [...(firstUsers.data || [])];
      for (let page = 2; page <= (firstUsers.last_page || 1); page++) {
        const next = await apiFetch(`/admin/users?${params.toString()}&page=${page}`);
        allUsers.push(...(next.data || []));
      }

      setUsers(allUsers);
      setCompanies(companyResponse.data || []);
    } catch (err) {
      setError(err.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadData, 250);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (user) => {
    setEditing(user);
    setForm({
      name: user.name || "",
      username: user.username || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role: user.role,
      company_id: user.company_id ? String(user.company_id) : "",
      status: user.status || "active",
    });
    setError("");
    setModalOpen(true);
  };

  const saveUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = { ...form };
      if (payload.role === "admin") payload.company_id = null;
      if (!payload.password) delete payload.password;
      if (!payload.email) payload.email = null;
      if (!payload.phone) payload.phone = null;

      if (editing) {
        await apiFetch(`/admin/users/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch("/admin/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setModalOpen(false);
      setMessage(editing ? "User updated successfully." : "User created successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Could not save user.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (user) => {
    setError("");
    setMessage("");
    try {
      if (user.status === "active") {
        if (!window.confirm(`Deactivate ${user.name}? They will no longer be able to log in.`)) return;
        await apiFetch(`/admin/users/${user.id}`, { method: "DELETE" });
        setMessage("User deactivated. Their records were retained.");
      } else {
        await apiFetch(`/admin/users/${user.id}`, {
          method: "PUT",
          body: JSON.stringify({ status: "active" }),
        });
        setMessage("User reactivated successfully.");
      }
      await loadData();
    } catch (err) {
      setError(err.message || "Could not update user status.");
    }
  };

  const active = users.filter((user) => user.status === "active").length;
  const admins = users.filter((user) => user.role === "admin").length;
  const clients = users.filter((user) => user.role === "client").length;

  return (
    <div className="max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent mb-2">Access Management</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-primary dark:text-primary-dark">Users</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-canvas/55">Manage Vigil administrators and client login accounts.</p>
        </div>
        <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary dark:bg-primary-dark px-4 py-3 text-sm font-semibold text-white dark:text-canvas-dark shadow-sm hover:opacity-90">
          <UserPlus size={17} /> Create User
        </button>
      </div>

      {message && <div className="flex items-center gap-2 rounded-xl border border-status-ontime/20 bg-status-ontime/10 p-3 text-sm text-status-ontime"><CheckCircle2 size={17} />{message}</div>}
      {error && !modalOpen && <div className="flex items-center gap-2 rounded-xl border border-status-absent/20 bg-status-absent/10 p-3 text-sm text-status-absent"><AlertCircle size={17} />{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Accounts" value={users.length} icon={Users} description="Admin and client accounts" />
        <StatCard label="Administrators" value={admins} icon={ShieldCheck} description="Vigil organisation access" />
        <StatCard label="Client Users" value={clients} icon={Building2} description="Linked to client companies" />
      </div>

      <div className="rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-sm overflow-hidden">
        <div className="flex flex-col lg:flex-row gap-3 p-4 border-b border-primary/10 dark:border-primary-dark/15">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, username, email or phone..." className={`${inputClass} pl-10`} />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={`${inputClass} lg:w-44`}>
            <option value="all">All Roles</option>
            <option value="admin">Administrators</option>
            <option value="client">Client Users</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputClass} lg:w-40`}>
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button onClick={loadData} className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/15 dark:border-primary-dark/20 px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark hover:bg-canvas dark:hover:bg-canvas-dark">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={30} className="mx-auto mb-3 text-slate-400" />
            <p className="font-semibold text-primary dark:text-primary-dark">No users found</p>
            <p className="mt-1 text-sm text-slate-500">Create an administrator or client login account.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-canvas/70 dark:bg-canvas-dark/70 text-xs uppercase tracking-wider text-slate-500 dark:text-canvas/55">
                <tr>
                  <th className="px-5 py-4">User</th>
                  <th className="px-5 py-4">Username</th>
                  <th className="px-5 py-4">Role</th>
                  <th className="px-5 py-4">Company</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary/10 dark:divide-primary-dark/10">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-canvas/40 dark:hover:bg-canvas-dark/40">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-sm text-primary dark:text-primary-dark">{user.name}</p>
                      <p className="text-xs text-slate-500 mt-1">{user.email || user.phone || "No contact details"}</p>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-canvas/75">{user.username}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-bold capitalize text-accent">{user.role}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-600 dark:text-canvas/75">{user.company?.company_name || (user.role === "admin" ? "Vigil Organisation" : "Not linked")}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize ${user.status === "active" ? "bg-status-ontime/10 text-status-ontime" : "bg-status-absent/10 text-status-absent"}`}>{user.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => openEdit(user)} title="Edit user" className="rounded-lg border border-primary/10 p-2 text-primary dark:text-primary-dark hover:bg-canvas dark:hover:bg-canvas-dark"><Pencil size={16} /></button>
                        <button onClick={() => toggleStatus(user)} title={user.status === "active" ? "Deactivate" : "Reactivate"} className="rounded-lg border border-primary/10 p-2 text-primary dark:text-primary-dark hover:bg-canvas dark:hover:bg-canvas-dark"><Power size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-primary/10 dark:border-primary-dark/15 px-5 py-3 text-xs text-slate-500">Showing {users.length} matching accounts. Staff login accounts are managed separately.</div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setModalOpen(false); }}>
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-primary/10 dark:border-primary-dark/15 bg-surface dark:bg-surface-dark shadow-2xl">
            <div className="flex items-center justify-between border-b border-primary/10 dark:border-primary-dark/15 p-5">
              <div>
                <h2 className="text-lg font-bold text-primary dark:text-primary-dark">{editing ? "Edit User" : "Create User"}</h2>
                <p className="text-xs text-slate-500 mt-1">Create a Vigil administrator or client portal account.</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-2 hover:bg-canvas dark:hover:bg-canvas-dark"><X size={19} /></button>
            </div>

            <form onSubmit={saveUser} className="space-y-4 p-5">
              {error && <div className="rounded-xl bg-status-absent/10 p-3 text-sm text-status-absent">{error}</div>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Full Name
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Full name" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Username
                  <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className={inputClass} placeholder="Login username" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Email
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} placeholder="name@example.com" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Phone
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} placeholder="Phone number" />
                </label>
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Account Role
                  <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, company_id: "" })} className={inputClass}>
                    <option value="admin">Vigil Administrator</option>
                    <option value="client">Client User</option>
                  </select>
                </label>
                {form.role === "client" && (
                  <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Client Company
                    <select required value={form.company_id} onChange={(e) => setForm({ ...form, company_id: e.target.value })} className={inputClass}>
                      <option value="">Select client company</option>
                      {companies.map((company) => <option key={company.id} value={company.id}>{company.company_name}</option>)}
                    </select>
                  </label>
                )}
                <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark sm:col-span-2">
                  Password {editing && <span className="font-normal text-slate-400">(leave blank to keep current password)</span>}
                  <div className="relative">
                    <input required={!editing} minLength={8} type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={`${inputClass} pr-11`} placeholder={editing ? "Enter new password only if changing" : "Minimum 8 characters"} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                  </div>
                </label>
                {editing && (
                  <label className="space-y-1.5 text-sm font-semibold text-primary dark:text-primary-dark">Account Status
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </label>
                )}
              </div>
              {form.role === "admin" && <p className="rounded-xl bg-accent/10 p-3 text-xs text-slate-600 dark:text-canvas/75">This account belongs to the Vigil organisation. It will have administrator access and will not be linked to a client company.</p>}
              {form.role === "client" && <p className="rounded-xl bg-accent/10 p-3 text-xs text-slate-600 dark:text-canvas/75">This account will be linked to the selected client company.</p>}
              <div className="flex justify-end gap-3 border-t border-primary/10 dark:border-primary-dark/15 pt-4">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-primary/15 px-4 py-2.5 text-sm font-semibold text-primary dark:text-primary-dark">Cancel</button>
                <button disabled={saving} type="submit" className="rounded-xl bg-primary dark:bg-primary-dark px-5 py-2.5 text-sm font-semibold text-white dark:text-canvas-dark disabled:opacity-50">{saving ? "Saving..." : editing ? "Save Changes" : "Create User"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersPage;
