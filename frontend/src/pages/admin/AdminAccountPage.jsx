import { useState } from "react";
import api from "../../services/api";
import PasswordChecklist from "../../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../../utils/passwordRules";

const emptyForm = { current_password: "", new_password: "", confirm: "" };

export default function AdminAccountPage() {
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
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
      const response = await api.put("/users/me/password", {
        current_password: form.current_password,
        new_password: form.new_password
      });
      setMessage(response.data.message);
      setForm(emptyForm);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change the password.");
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">My Password</h1>

      <form
        onSubmit={handleSubmit}
        autoComplete="off"
        className="grid max-w-xl gap-4 rounded-lg bg-white p-6 shadow"
      >
        <h2 className="text-xl font-semibold">Change your admin password</h2>
        <input
          name="current_password"
          type="password"
          value={form.current_password}
          onChange={handleChange}
          placeholder="Current password"
          required
          autoComplete="current-password"
          className="rounded border p-3"
        />
        <input
          name="new_password"
          type="password"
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
          type="password"
          value={form.confirm}
          onChange={handleChange}
          placeholder="Confirm new password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />

        {message && <p className="text-green-700">{message}</p>}
        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
        >
          Change password
        </button>
      </form>
    </div>
  );
}