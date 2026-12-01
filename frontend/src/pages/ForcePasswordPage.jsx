import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import PasswordChecklist from "../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../utils/passwordRules";
import { isAdminRole } from "../utils/roles";

export default function ForcePasswordPage() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const admin = isAdminRole(user);

  // Someone who doesn't need to change their password goes back home
  if (user && !user.must_change_password) {
    return <Navigate to={admin ? "/admin" : "/"} replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const problem = passwordProblem(form.new_password);
    if (problem) {
      setError(problem);
      return;
    }
    if (form.new_password !== form.confirm) {
      setError("The new passwords don't match.");
      return;
    }
    if (form.new_password === form.current_password) {
      setError("The new password must be different from the current one.");
      return;
    }

    try {
      setSaving(true);
      const url = admin ? "/users/me/password" : "/profile/password";
      await api.put(url, {
        current_password: form.current_password,
        new_password: form.new_password
      });
      updateUser({ must_change_password: false });
      navigate(admin ? "/admin" : "/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the password.");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const type = show ? "text" : "password";

  return (
    <div className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="mb-2 text-2xl font-bold">Change your password</h1>
      <p className="mb-6 text-sm text-gray-600">
        Your current password is temporary or too weak for our security rules.
        Please choose your own strong password to continue.
      </p>

      <form onSubmit={handleSubmit} autoComplete="off" className="grid gap-4">
        <input
          name="current_password"
          type={type}
          value={form.current_password}
          onChange={handleChange}
          placeholder="Current password"
          required
          autoComplete="current-password"
          className="rounded border p-3"
        />
        <input
          name="new_password"
          type={type}
          value={form.new_password}
          onChange={handleChange}
          placeholder="New password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />
        <PasswordChecklist password={form.new_password} />
        <input
          name="confirm"
          type={type}
          value={form.confirm}
          onChange={handleChange}
          placeholder="Confirm new password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />

        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show passwords
        </label>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-red-700 p-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Change password"}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="text-sm text-gray-500 underline"
        >
          Log out instead
        </button>
      </form>
    </div>
  );
}