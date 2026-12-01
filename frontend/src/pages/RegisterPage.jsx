import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import PasswordChecklist from "../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../utils/passwordRules";
import { todayString } from "../utils/format";

const emptyForm = { full_name: "", email: "", password: "", birth_date: "", phone: "" };

export default function RegisterPage() {
  const [form, setForm] = useState(emptyForm);
  const [agreed, setAgreed] = useState(false);
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    // Phone numbers: digits only
    const cleaned = name === "phone" ? value.replace(/\D/g, "") : value;
    setForm((previous) => ({ ...previous, [name]: cleaned }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    const problem = passwordProblem(form.password);
    if (problem) {
      setError(problem);
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/auth/register", {
        ...form,
        accepted_terms: agreed
      });
      setMessage(response.data.message);
      setForm(emptyForm);
      setAgreed(false);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to register.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="mb-6 text-2xl font-bold">Create an account</h1>

      <form onSubmit={handleSubmit} className="grid gap-4">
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
          className="rounded border p-3"
        />

        <input
          name="password"
          type={show ? "text" : "password"}
          value={form.password}
          onChange={handleChange}
          placeholder="Password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />
        <PasswordChecklist password={form.password} />
        <label className="-mt-2 flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>

        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Birthdate</span>
          <input
            name="birth_date"
            type="date"
            value={form.birth_date}
            onChange={handleChange}
            max={todayString()}
            required
            className="w-full rounded border p-3"
          />
        </label>
        <p className="-mt-2 text-xs text-gray-500">
          Used to apply film age ratings to your bookings. You must be at least 13.
          Valid ID is still checked at the cinema entrance.
        </p>

        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder="Phone number (optional), like 09171234567"
          inputMode="numeric"
          maxLength={11}
          className="rounded border p-3"
        />

        <label className="flex items-start gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1"
          />
          <span>
            I agree to the{" "}
            <Link to="/terms" target="_blank" className="text-red-700 underline">
              Terms and Conditions
            </Link>
          </span>
        </label>

        {error && <p className="text-red-600">{error}</p>}
        {message && (
          <p className="text-green-700">
            {message}{" "}
            <Link to="/login" className="underline">Log in</Link>
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-red-700 p-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>
    </div>
  );
}