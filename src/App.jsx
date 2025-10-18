import React, { useMemo, useState, useEffect } from "react";
import {
  Plus, Users, Filter, Download, Pencil, Trash2, Search,
  CheckCircle2, XCircle, Calendar, Mail, Phone, Building2, Briefcase, DollarSign
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* ---------- constants ---------- */
const POSITIONS = [
  "Software Engineer", "Product Manager", "Designer",
  "Data Analyst", "QA Engineer", "HR Specialist",
];
const DEPARTMENTS = [
  "Engineering", "Product", "Design", "Data", "Quality", "Human Resources",
];
const STATUS = ["Active", "On Leave", "Contract", "Inactive"];

/* ---------- small ui helpers ---------- */
function cls(...a) { return a.filter(Boolean).join(" "); }

const badgeTone = (tone) => ({
  container: {
    slate:   "bg-slate-100 text-slate-700",
    indigo:  "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber:   "bg-amber-100 text-amber-700",
    rose:    "bg-rose-100 text-rose-700",
  }[tone] || "bg-slate-100 text-slate-700",
});

const Badge = ({ tone = "slate", children }) => (
  <span className={cls("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", badgeTone(tone).container)}>
    {children}
  </span>
);

const Field = ({ label, icon: Icon, required, children, hint }) => (
  <label className="block">
    <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-slate-700">
      {Icon && <Icon className="h-4 w-4" />} {label}
      {required && <span className="text-rose-500">*</span>}
    </span>
    {children}
    {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
  </label>
);

const Empty = ({ title = "Nothing here yet", subtitle = "Add your first entry to get started." }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-12 text-center">
    <Users className="mb-3 h-8 w-8 text-slate-300" />
    <p className="text-sm font-semibold text-slate-800">{title}</p>
    <p className="text-sm text-slate-500">{subtitle}</p>
  </div>
);

const Toast = ({ open, kind = "success", message, onClose }) => (
  <AnimatePresence>
    {open && (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        className={cls(
          "fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-white shadow-lg",
          kind === "success" ? "bg-emerald-600" : "bg-rose-600"
        )}
        role="status"
      >
        {kind === "success" ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
        <span className="text-sm font-medium">{message}</span>
        <button onClick={onClose} className="ml-2 rounded bg-white/10 px-2 py-1 text-xs">Close</button>
      </motion.div>
    )}
  </AnimatePresence>
);

const Header = () => (
  <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/70 backdrop-blur">
    <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">Employee Management</h1>
            <p className="text-sm text-slate-500">Effortlessly manage people, records, and workflow.</p>
          </div>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          <a href="#" className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">Docs</a>
          <a href="#" className="rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800">Upgrade</a>
        </div>
      </div>
    </div>
  </header>
);

/* ---------- utilities ---------- */
function csvFromRows(rows) {
  const header = ["name","email","phone","position","department","salary","status","startDate","address"];
  const lines = [header.join(",")].concat(
    rows.map((r) => header.map((k) => JSON.stringify(String(r[k] ?? "").replaceAll("\n"," "))).join(","))
  );
  return lines.join("\n");
}

/* ---------- seed data ---------- */
const initialSeed = [
  {
    id: crypto.randomUUID(), name: "Ava Johnson", email: "ava.johnson@example.com", phone: "+1 555-0154",
    position: "Product Manager", department: "Product", salary: 120000, status: "Active", startDate: "2024-02-12",
    address: "201 Market St, SF, CA",
  },
  {
    id: crypto.randomUUID(), name: "Noah Patel", email: "noah.patel@example.com", phone: "+1 555-0112",
    position: "Software Engineer", department: "Engineering", salary: 145000, status: "Active", startDate: "2023-10-01",
    address: "77 Townsend St, SF, CA",
  },
];

/* ---------- main app ---------- */
export default function App() {
  const [rows, setRows] = useState(initialSeed);
  const [query, setQuery] = useState("");
  const [position, setPosition] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [sortKey, setSortKey] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState({ open: false, kind: "success", message: "" });

  // form
  const [form, setForm] = useState({
    name: "", email: "", phone: "", position: "", department: "",
    salary: "", status: "", startDate: "", address: "",
  });
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (!toast.open) return;
    const t = setTimeout(() => setToast((s) => ({ ...s, open: false })), 2200);
    return () => clearTimeout(t);
  }, [toast.open]);

  const filtered = useMemo(() => {
    let out = rows.filter((r) => {
      const q = query.toLowerCase();
      const matchesQuery = q
        ? [r.name, r.email, r.phone, r.address, r.position, r.department].join(" ").toLowerCase().includes(q)
        : true;
      const matchesPos = position ? r.position === position : true;
      const matchesDept = department ? r.department === department : true;
      const matchesStatus = status ? r.status === status : true;
      return matchesQuery && matchesPos && matchesDept && matchesStatus;
    });

    out.sort((a, b) => {
      const A = a[sortKey], B = b[sortKey];
      if (typeof A === "number" && typeof B === "number")
        return sortDir === "asc" ? A - B : B - A;
      return sortDir === "asc"
        ? String(A).localeCompare(String(B))
        : String(B).localeCompare(String(A));
    });

    return out;
  }, [rows, query, position, department, status, sortKey, sortDir]);

  const PAGE_SIZE = 6;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function toggleSort(k) {
    if (k === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(k); setSortDir("asc"); }
  }

  function validate() {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Valid email required";
    if (!form.position) e.position = "Select a position";
    if (!form.department) e.department = "Select a department";
    if (!form.status) e.status = "Select a status";
    if (!form.salary || Number.isNaN(Number(form.salary))) e.salary = "Enter a numeric salary";
    if (!form.startDate) e.startDate = "Pick a start date";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function resetForm() {
    setForm({ name: "", email: "", phone: "", position: "", department: "", salary: "", status: "", startDate: "", address: "" });
    setErrors({}); setEditingId(null);
  }

  function submit(e) {
    e.preventDefault();
    if (!validate()) {
      setToast({ open: true, kind: "error", message: "Please fix the highlighted fields" });
      return;
    }
    if (editingId) {
      setRows((old) => old.map((r) => (r.id === editingId ? { ...r, ...form, salary: Number(form.salary) } : r)));
      setToast({ open: true, kind: "success", message: "Employee updated" });
    } else {
      const rec = { id: crypto.randomUUID(), ...form, salary: Number(form.salary) };
      setRows((old) => [rec, ...old]);
      setToast({ open: true, kind: "success", message: "Employee added" });
    }
    resetForm();
  }

  function editRow(r) {
    setEditingId(r.id);
    setForm({ ...r, salary: String(r.salary) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteRow(id) {
    setRows((old) => old.filter((r) => r.id !== id));
    setToast({ open: true, kind: "success", message: "Employee deleted" });
  }

  function exportCSV() {
    const csv = csvFromRows(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "employees.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* form */}
          <motion.section layout className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {editingId ? "Edit Employee" : "Add Employee"}
                </h2>
                <p className="text-sm text-slate-500">Capture essentials, validate automatically.</p>
              </div>
              <Badge tone="indigo"> Developed by J Danushan </Badge>
            </div>

            <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" icon={Users} required>
                <input
                  value={form.name}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                  className={cls(
                    "w-full rounded-xl border bg-white px-3 py-2 text-sm outline-none transition",
                    errors.name ? "border-rose-400 focus:ring-2 focus:ring-rose-200" : "border-slate-200 focus:ring-2 focus:ring-slate-200"
                  )}
                  placeholder="e.g. Leslie Alexander"
                />
                {errors.name && <span className="mt-1 block text-xs text-rose-600">{errors.name}</span>}
              </Field>

              <Field label="Position" icon={Briefcase} required>
                <select
                  value={form.position}
                  onChange={(e) => setForm((s) => ({ ...s, position: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.position ? "border-rose-400" : "border-slate-200")}
                >
                  <option value="">Select position</option>
                  {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                {errors.position && <span className="mt-1 block text-xs text-rose-600">{errors.position}</span>}
              </Field>

              <Field label="Department" icon={Building2} required>
                <select
                  value={form.department}
                  onChange={(e) => setForm((s) => ({ ...s, department: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.department ? "border-rose-400" : "border-slate-200")}
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                {errors.department && <span className="mt-1 block text-xs text-rose-600">{errors.department}</span>}
              </Field>

              <Field label="Salary ($)" icon={DollarSign} required>
                <input
                  type="number" inputMode="numeric"
                  value={form.salary}
                  onChange={(e) => setForm((s) => ({ ...s, salary: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.salary ? "border-rose-400" : "border-slate-200")}
                  placeholder="120000"
                />
                {errors.salary && <span className="mt-1 block text-xs text-rose-600">{errors.salary}</span>}
              </Field>

              <Field label="Email" icon={Mail} required>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.email ? "border-rose-400" : "border-slate-200")}
                  placeholder="name@company.com"
                />
                {errors.email && <span className="mt-1 block text-xs text-rose-600">{errors.email}</span>}
              </Field>

              <Field label="Phone" icon={Phone}>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  placeholder="+1 555-0100"
                />
              </Field>

              <Field label="Status" required>
                <select
                  value={form.status}
                  onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.status ? "border-rose-400" : "border-slate-200")}
                >
                  <option value="">Select status</option>
                  {STATUS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                {errors.status && <span className="mt-1 block text-xs text-rose-600">{errors.status}</span>}
              </Field>

              <Field label="Start date" icon={Calendar} required>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((s) => ({ ...s, startDate: e.target.value }))}
                  className={cls("w-full rounded-xl border bg-white px-3 py-2 text-sm", errors.startDate ? "border-rose-400" : "border-slate-200")}
                />
                {errors.startDate && <span className="mt-1 block text-xs text-rose-600">{errors.startDate}</span>}
              </Field>

              <div className="sm:col-span-2">
                <Field label="Address">
                  <textarea
                    value={form.address}
                    onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    rows={3}
                    placeholder="Street, City, State"
                  />
                </Field>
              </div>

              <div className="sm:col-span-2 mt-2 flex items-center gap-2">
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800">
                  <Plus className="h-4 w-4" /> {editingId ? "Update Employee" : "Add Employee"}
                </button>
                {editingId && (
                  <button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </motion.section>

          {/* sidebar */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="mb-3 text-sm font-semibold text-slate-800">Quick Filters</p>
              <div className="grid grid-cols-1 gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                    placeholder="Search employees..."
                    className="w-full rounded-xl border border-slate-200 bg-white px-9 py-2 text-sm"
                  />
                </div>
                <select value={position} onChange={(e) => { setPosition(e.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All positions</option>
                  {POSITIONS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <select value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All departments</option>
                  {DEPARTMENTS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                  <option value="">All status</option>
                  {STATUS.map((p) => <option key={p}>{p}</option>)}
                </select>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => { setQuery(""); setPosition(""); setDepartment(""); setStatus(""); setPage(1); }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    Clear
                  </button>
                  <button
                    onClick={exportCSV}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    <Download className="h-4 w-4" /> CSV
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* table */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Employee Records</h3>
              <p className="text-sm text-slate-500">Searchable, sortable, and paginated.</p>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600">
                <Filter className="h-3.5 w-3.5" /> {filtered.length} results
              </span>
            </div>
          </div>

          {filtered.length === 0 ? (
            <Empty title="No employees match" subtitle="Try adjusting your filters or add new staff." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] table-fixed border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/60">
                    <Th sortable onClick={() => toggleSort("name")}       dir={sortKey === "name"       ? sortDir : undefined}>Employee</Th>
                    <Th>Email</Th>
                    <Th sortable onClick={() => toggleSort("position")}   dir={sortKey === "position"   ? sortDir : undefined}>Position</Th>
                    <Th sortable onClick={() => toggleSort("department")} dir={sortKey === "department" ? sortDir : undefined}>Department</Th>
                    <Th sortable onClick={() => toggleSort("salary")}     dir={sortKey === "salary"     ? sortDir : undefined}>Salary</Th>
                    <Th>Status</Th>
                    <Th sortable onClick={() => toggleSort("startDate")}  dir={sortKey === "startDate"  ? sortDir : undefined}>Start</Th>
                    <th className="px-3 py-2.5 text-right text-xs font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="whitespace-nowrap px-3 py-3 text-sm font-medium text-slate-900">{r.name}</td>
                      <td className="truncate px-3 py-3 text-sm text-slate-600">{r.email}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-600">{r.position}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-600">{r.department}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-600">${r.salary.toLocaleString()}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm">
                        {r.status === "Active"    && <Badge tone="emerald">Active</Badge>}
                        {r.status === "On Leave"  && <Badge tone="amber">On Leave</Badge>}
                        {r.status === "Contract"  && <Badge tone="indigo">Contract</Badge>}
                        {r.status === "Inactive"  && <Badge tone="rose">Inactive</Badge>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-sm text-slate-600">{r.startDate}</td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button onClick={() => editRow(r)} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50" title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => deleteRow(r.id)} className="rounded-lg border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Showing <span className="font-medium text-slate-700">{pageRows.length}</span> of {filtered.length}
            </p>
            <div className="flex items-center gap-2">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50">Previous</button>
              <span className="text-xs text-slate-600">Page <span className="font-medium text-slate-800">{page}</span> / {pages}</span>
              <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm disabled:opacity-50">Next</button>
            </div>
          </div>
        </section>
      </main>

      <Toast open={toast.open} kind={toast.kind} message={toast.message} onClose={() => setToast((s) => ({ ...s, open: false }))} />
    </div>
  );
}

/* tiny table head cell */
function Th({ children, sortable, onClick, dir }) {
  return (
    <th
      onClick={sortable ? onClick : undefined}
      className={cls(
        "whitespace-nowrap px-3 py-2.5 text-left text-xs font-semibold text-slate-600",
        sortable && "cursor-pointer select-none hover:text-slate-900"
      )}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {dir && <span className="text-slate-400">{dir === "asc" ? "▲" : "▼"}</span>}
      </span>
    </th>
  );
}