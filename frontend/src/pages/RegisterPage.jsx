import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function RegisterPage() {
  const [form, setForm] = useState({ full_name: "", email: "", password: "" });
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setLoading(true);
      setError("");
      setMessage("");
      const response = await api.post("/auth/register", {
        ...form,
        accepted_terms: agreed
      });
      setMessage(response.data.message);
      setForm({ full_name: "", email: "", password: "" });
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
          type="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Password (at least 6 characters)"
          required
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