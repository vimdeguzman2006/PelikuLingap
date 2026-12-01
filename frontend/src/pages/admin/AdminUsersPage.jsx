import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import PasswordChecklist from "../../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../../utils/passwordRules";
import { formatDate, formatTime } from "../../utils/format";

const ROLES = ["superadmin", "admin", "cashier", "customer"];

const STATION_LABELS = { counter: "Counter", snack: "Snack Bar", usher: "Usher" };

const roleBadge = {
  superadmin: "bg-purple-100 text-purple-800",
  admin: "bg-red-100 text-red-800",
  cashier: "bg-amber-100 text-amber-800",
  customer: "bg-blue-100 text-blue-800"
};

const statusBadge = {
  active: "bg-green-100 text-green-800",
  deactivated: "bg-yellow-100 text-yellow-800",
  deleted: "bg-gray-200 text-gray-600"
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [station, setStation] = useState("");
  const [password, setPassword] = useState("");
  const [created, setCreated] = useState(null);
  const [resetting, setResetting] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    try {
      const response = await api.get("/users");
      setUsers(response.data);
    } catch (err) {
      console.error("Failed to load users:", err);
      setError("Unable to load users.");
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function clearNotes() {
    setMessage("");
    setError("");
  }

  async function handleCreate(event) {
    event.preventDefault();
    clearNotes();
    setCreated(null);

    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }

    try {
      setSaving(true);
      const response = await api.post("/users", { station, password });
      setCreated(response.data);
      setPassword("");
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create the cashier.");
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
      const response = await api.put(`/users/${resetting.id}/password`, {
        new_password: resetting.password
      });
      setMessage(response.data.message);
      setResetting(null);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset the password.");
    }
  }

  async function handleStatus(user, status) {
    const question =
      status === "deactivated"
        ? `Deactivate ${user.full_name}? They will not be able to log in until you reactivate them.`
        : `Reactivate ${user.full_name}?`;
    if (!window.confirm(question)) return;

    try {
      clearNotes();
      const response = await api.put(`/users/${user.id}/status`, { status });
      setMessage(response.data.message);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the status.");
    }
  }

  async function handleDelete(user) {
    if (!window.confirm(`Delete ${user.full_name}? This can't be undone.`)) return;

    try {
      clearNotes();
      await api.delete(`/users/${user.id}`);
      setMessage("Cashier deleted successfully.");
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the cashier.");
    }
  }

  const live = users.filter((u) => u.status !== "deleted");
  const countOf = (role) => live.filter((u) => u.role === role).length;
  const deactivatedCount = users.filter((u) => u.status === "deactivated").length;

  // Deleted accounts only show when the Deleted status is picked
  const filteredUsers = users.filter(
    (u) =>
      `${u.full_name} ${u.email}`.toLowerCase().includes(search.toLowerCase()) &&
      (roleFilter === "" || u.role === roleFilter) &&
      (statusFilter === "" ? u.status !== "deleted" : u.status === statusFilter)
  );

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Users</h1>

      <div className="mb-6 grid gap-4 md:grid-cols-5">
        {ROLES.map((role) => (
          <div key={role} className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm capitalize text-gray-500">{role}s</p>
            <p className="text-3xl font-bold">{countOf(role)}</p>
          </div>
        ))}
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
        className="mb-6 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-[1fr_1fr_auto]"
      >
        <h2 className="text-xl font-semibold md:col-span-3">Add a cashier</h2>
        <p className="text-sm text-gray-600 md:col-span-3">
          Choose the station. The name and login email are made automatically, like
          Snack Bar 2 and snackbar2@pelikulingap.com. Counter cashiers sell tickets,
          Snack Bar cashiers sell snacks and merchandise, and ushers check tickets in.
        </p>
        <select
          value={station}
          onChange={(e) => setStation(e.target.value)}
          required
          className="rounded border p-3"
        >
          <option value="">Select a station</option>
          <option value="counter">Counter (tickets)</option>
          <option value="snack">Snack Bar (snacks and merchandise)</option>
          <option value="usher">Usher (ticket check-in)</option>
        </select>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create cashier"}
        </button>
        <div className="md:col-span-3">
          <PasswordChecklist password={password} />
        </div>

        {created && (
          <div className="rounded border-l-4 border-green-600 bg-green-100 p-4 text-sm text-green-800 md:col-span-3">
            Created <strong>{created.full_name}</strong>. Login email:{" "}
            <strong>{created.email}</strong>. Give them this email and the password
            you just chose.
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
            placeholder="New password"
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
        <div className="mb-4 grid gap-3 md:grid-cols-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="rounded border p-3"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All Roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border p-3"
          >
            <option value="">All (except deleted)</option>
            <option value="active">Active</option>
            <option value="deactivated">Deactivated</option>
            <option value="deleted">Deleted</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
              setStatusFilter("");
            }}
            className="rounded bg-gray-200 p-3 hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-950 text-amber-400">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Station</th>
                <th className="p-3">Status</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Last login</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="8" className="p-4 text-center text-gray-500">
                    No users found.
                  </td>
                </tr>
              )}
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const manageable = u.role === "cashier" && u.status !== "deleted";
                return (
                  <tr key={u.id} className="border-t">
                    <td className="p-3 font-medium">
                      {u.full_name}
                      {isSelf && (
                        <span className="ml-2 rounded bg-gray-200 px-2 py-1 text-xs text-gray-600">
                          You
                        </span>
                      )}
                    </td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-medium capitalize ${roleBadge[u.role]}`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3">
                      {u.station ? STATION_LABELS[u.station] : <span className="text-gray-500">-</span>}
                    </td>
                    <td className="p-3">
                      <span
                        className={`rounded px-2 py-1 text-xs font-medium capitalize ${statusBadge[u.status]}`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3">{formatDate(u.created_at.slice(0, 10))}</td>
                    <td className="p-3">
                      {u.last_login ? (
                        <>
                          {formatDate(u.last_login.slice(0, 10))}
                          <br />
                          <span className="text-gray-500">{formatTime(u.last_login.slice(11))}</span>
                        </>
                      ) : (
                        <span className="text-gray-500">Never</span>
                      )}
                    </td>
                    <td className="p-3">
                      {manageable ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() =>
                              setResetting({ id: u.id, name: u.full_name, password: "" })
                            }
                            className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                          >
                            Reset password
                          </button>
                          {u.status === "active" ? (
                            <button
                              onClick={() => handleStatus(u, "deactivated")}
                              className="rounded bg-gray-500 px-3 py-1 text-white hover:bg-gray-600"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatus(u, "active")}
                              className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                            >
                              Reactivate
                            </button>
                          )}
                          {Number(u.record_count) === 0 && (
                            <button
                              onClick={() => handleDelete(u)}
                              className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500">
                          {u.status === "deleted" ? "Deleted" : "Read only"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}