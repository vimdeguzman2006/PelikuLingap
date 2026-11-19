import { useEffect, useState } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { formatDate, formatTime } from "../../utils/format";

const ROLES = ["admin", "cashier", "customer"];

const roleBadge = {
  admin: "bg-red-100 text-red-800",
  cashier: "bg-amber-100 text-amber-800",
  customer: "bg-blue-100 text-blue-800"
};

const emptyForm = {
  full_name: "",
  email: "",
  password: "",
  role: ""
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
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

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleEdit(user) {
    setEditingId(user.id);
    setForm({
      full_name: user.full_name,
      email: user.email,
      password: "",
      role: user.role
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage("");
      setError("");

      if (editingId !== null) {
        await api.put(`/users/${editingId}`, {
          full_name: form.full_name,
          role: form.role,
          password: form.password
        });
        setMessage("User updated successfully.");
      } else {
        await api.post("/users", form);
        setMessage("User created successfully.");
      }

      setEditingId(null);
      setForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the user.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(user) {
    const confirmed = window.confirm(`Delete the account of ${user.full_name}?`);
    if (!confirmed) return;

    try {
      setMessage("");
      setError("");
      await api.delete(`/users/${user.id}`);
      if (editingId === user.id) handleCancelEdit();
      setMessage("User deleted successfully.");
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete the user.");
    }
  }

  const countOf = (role) => users.filter((u) => u.role === role).length;

  const filteredUsers = users.filter(
    (u) =>
      `${u.full_name} ${u.email}`.toLowerCase().includes(search.toLowerCase()) &&
      (roleFilter === "" || u.role === roleFilter)
  );

  const editingSelf = editingId !== null && editingId === currentUser?.id;

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">Users</h1>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {ROLES.map((role) => (
          <div key={role} className="rounded-lg bg-white p-5 shadow">
            <p className="text-sm capitalize text-gray-500">{role}s</p>
            <p className="text-3xl font-bold">{countOf(role)}</p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        autoComplete="off"
        className="mb-8 grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">
          {editingId !== null ? "Edit User" : "Add New User"}
        </h2>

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
          placeholder="Email"
          required
          disabled={editingId !== null}
          autoComplete="off"
          className="rounded border p-3 disabled:bg-gray-100"
        />
        <select
          name="role"
          value={form.role}
          onChange={handleChange}
          required
          disabled={editingSelf}
          className="rounded border p-3 disabled:bg-gray-100"
        >
          <option value="">Select a role</option>
          {ROLES.map((role) => (
            <option key={role} value={role} className="capitalize">{role}</option>
          ))}
        </select>
        <input
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder={
            editingId !== null ? "New password (leave blank to keep the current one)" : "Password (at least 6 characters)"
          }
          required={editingId === null}
          minLength={6}
          autoComplete="new-password"
          className="rounded border p-3"
        />

        {editingSelf && (
          <p className="text-sm text-gray-500 md:col-span-2">
            You can't change your own role, so you can't lock yourself out.
          </p>
        )}
        {editingId !== null && (
          <p className="text-sm text-gray-500 md:col-span-2">
            The email can't be changed. Enter a new password only if you want to reset it.
          </p>
        )}

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId !== null ? "Update User" : "Save User"}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="rounded bg-gray-500 px-5 py-3 text-white"
            >
              Cancel
            </button>
          )}
        </div>

        {message && <p className="text-green-700 md:col-span-2">{message}</p>}
        {error && <p className="text-red-600 md:col-span-2">{error}</p>}
      </form>

      <div className="rounded-lg bg-white p-5 shadow">
        <div className="mb-4 grid gap-3 md:grid-cols-3">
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
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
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
                <th className="p-3">ID</th>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Last login</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No users found.
                  </td>
                </tr>
              )}
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className="border-t">
                    <td className="p-3">{u.id}</td>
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
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(u)}
                          className="rounded bg-amber-500 px-3 py-1 text-white hover:bg-amber-600"
                        >
                          Edit
                        </button>
                        {!isSelf &&
                          (Number(u.record_count) === 0 ? (
                            <button
                              onClick={() => handleDelete(u)}
                              className="rounded bg-red-600 px-3 py-1 text-white hover:bg-red-700"
                            >
                              Delete
                            </button>
                          ) : (
                            <span
                              title="This account has bookings or sales, so it can't be deleted"
                              className="rounded bg-gray-100 px-3 py-1 text-gray-500"
                            >
                              Has records
                            </span>
                          ))}
                      </div>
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