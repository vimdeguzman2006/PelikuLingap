import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import PasswordChecklist from "../../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../../utils/passwordRules";
import { formatDate, formatTime } from "../../utils/format";

const statusBadge = {
  active: "bg-green-100 text-green-800",
  deactivated: "bg-yellow-100 text-yellow-800"
};

const emptyForm = { full_name: "", email: "", password: "" };

export default function SuperAdminPage() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [created, setCreated] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadAdmins() {
    try {
      const response = await api.get("/admins");
      setAdmins(response.data);
    } catch (err) {
      console.error("Failed to load admins:", err);
      setError("Unable to load the admin accounts.");
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  function clearNotes() {
    setMessage("");
    setError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleCreate(event) {
    event.preventDefault();
    clearNotes();
    setCreated(null);

    const problem = passwordProblem(form.password);
    if (problem) {
      setError(problem);
      return;
    }

    try {
      setSaving(true);
      const response = await api.post("/admins", form);
      setCreated(response.data);
      setForm(emptyForm);
      await loadAdmins();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the admin.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset(event) {
    event.preventDefault();
    clearNotes();

    const problem = passwordProblem(resetting.password);
    if (problem) {
      setError(problem);
      return;
    }

    try {
      const response = await api.put(`/admins/${resetting.id}/password`, {
        new_password: resetting.password
      });
      setMessage(response.data.message);
      setResetting(null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset the password.");
    }
  }

  async function handleStatus(admin, status) {
    const question =
      status === "deactivated"
        ? `Deactivate ${admin.full_name}? They will not be able to log in until you reactivate them.`
        : `Reactivate ${admin.full_name}?`;
    if (!window.confirm(question)) return;

    try {
      clearNotes();
      const response = await api.put(`/admins/${admin.id}/status`, { status });
      setMessage(response.data.message);
      await loadAdmins();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the status.");
    }
  }

  async function handleDelete(admin) {
    const confirmed = window.confirm(
      `Delete ${admin.full_name}? The account is removed for good. Their past actions stay in the activity log as "Deleted account".`
    );
    if (!confirmed) return;

    try {
      clearNotes();
      await api.delete(`/admins/${admin.id}`);
      setMessage("Admin deleted successfully.");
      await loadAdmins();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the admin.");
    }
  }

  const deactivatedCount = admins.filter((a) => a.status === "deactivated").length;

  const filteredAdmins = admins.filter((a) =>
    `${a.full_name} ${a.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Admin Accounts</h1>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Admins</p>
          <p className="text-3xl font-bold">{admins.length}</p>
        </div>
        <div className="rounded-lg bg-white p-5 shadow">
          <p className="text-sm text-gray-500">Deactivated</p>
          <p className={`text-3xl font-bold ${deactivatedCount > 0 ? "text-yellow-600" : ""}`}>
            {deactivatedCount}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreate}
        autoComplete="off"
        className="mb-6 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">Add an admin</h2>
        <p className="text-sm text-gray-600 md:col-span-2">
          Choose a temporary password. The new admin must choose their own password
          the first time they log in, so you won't keep knowing it.
        </p>
        <input
          name="full_name"
          value={form.full_name}
          onChange={handleChange}
          placeholder="Full name"
          required
          className="rounded border p-3"
        />
        <input
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          placeholder="Email (their login)"
          required
          autoComplete="off"
          className="rounded border p-3"
        />
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Temporary password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3 md:col-span-2"
        />
        <div className="md:col-span-2">
          <PasswordChecklist password={form.password} />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create admin"}
          </button>
        </div>

        {created && (
          <div className="rounded border-l-4 border-green-600 bg-green-100 p-4 text-sm text-green-800 md:col-span-2">
            Created <strong>{created.full_name}</strong>. Login email:{" "}
            <strong>{created.email}</strong>. Give them this email and the temporary
            password. They will be asked to choose their own at first login.
          </div>
        )}
      </form>

      {resetting && (
        <form
          onSubmit={handleReset}
          autoComplete="off"
          className="mb-6 grid gap-3 rounded-lg bg-white p-6 shadow md:grid-cols-[1fr_auto_auto]"
        >
          <h2 className="text-lg font-semibold md:col-span-3">
            Reset the password of {resetting.name}
          </h2>
          <input
            type="password"
            value={resetting.password}
            onChange={(e) => setResetting({ ...resetting, password: e.target.value })}
            placeholder="New temporary password"
            maxLength={MAX_PASSWORD}
            required
            autoComplete="new-password"
            className="rounded border p-3"
          />
          <button
            type="submit"
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
          >
            Save password
          </button>
          <button
            type="button"
            onClick={() => setResetting(null)}
            className="rounded bg-gray-500 px-5 py-3 text-white"
          >
            Cancel
          </button>
          <div className="md:col-span-3">
            <PasswordChecklist password={resetting.password} />
          </div>
        </form>
      )}

      {message && <p className="mb-3 text-green-700">{message}</p>}
      {error && <p className="mb-3 text-red-600">{error}</p>}

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="w-full rounded border p-3 md:max-w-sm"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Status</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Last login</th>
                <th className="p-3">Actions done</th>
                <th className="p-3">Manage</th>
              </tr>
            </thead>
            <tbody>
              {filteredAdmins.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No admins found.
                  </td>
                </tr>
              )}
              {filteredAdmins.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="p-3 font-medium">{a.full_name}</td>
                  <td className="p-3">{a.email}</td>
                  <td className="p-3">
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium capitalize ${statusBadge[a.status]}`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="p-3">{formatDate(a.created_at.slice(0, 10))}</td>
                  <td className="p-3">
                    {a.last_login ? (
                      <>
                        {formatDate(a.last_login.slice(0, 10))}
                        <br />
                        <span className="text-gray-500">{formatTime(a.last_login.slice(11))}</span>
                      </>
                    ) : (
                      <span className="text-gray-500">Never</span>
                    )}
                  </td>
                  <td className="p-3">
                    {a.action_count}
                    <br />
                    <Link
                      to={`/admin/logs?search=${encodeURIComponent(a.full_name)}`}
                      className="text-xs text-red-700 underline"
                    >
                      View activity
                    </Link>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          setResetting({ id: a.id, name: a.full_name, password: "" })
                        }
                        className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                      >
                        Reset password
                      </button>
                      {a.status === "active" ? (
                        <button
                          onClick={() => handleStatus(a, "deactivated")}
                          className="rounded bg-gray-500 px-3 py-1 text-white hover:bg-gray-600"
                        >
                          Deactivate
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStatus(a, "active")}
                          className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                        >
                          Reactivate
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(a)}
                        className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}