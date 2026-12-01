import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import PasswordChecklist from "../components/PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../utils/passwordRules";

const COOLDOWN = 60;

export default function ForgotPasswordPage() {
  const [step, setStep] = useState("email");   // email, code, or done
  const [email, setEmail] = useState("");
  const [form, setForm] = useState({ code: "", new_password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Counts down the wait before another code can be asked for
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function handleChange(event) {
    const { name, value } = event.target;
    const cleaned = name === "code" ? value.replace(/\D/g, "").slice(0, 6) : value;
    setForm((previous) => ({ ...previous, [name]: cleaned }));
  }

  async function requestCode(event) {
    if (event) event.preventDefault();
    try {
      setBusy(true);
      setError("");
      setInfo("");
      const response = await api.post("/password-reset/request", { email });
      setInfo(response.data.message);
      setStep("code");
      setCooldown(COOLDOWN);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send the code.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmReset(event) {
    event.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(form.code)) {
      setError("Enter the 6 digit code from the email.");
      return;
    }
    const problem = passwordProblem(form.new_password);
    if (problem) {
      setError(problem);
      return;
    }
    if (form.new_password !== form.confirm) {
      setError("The new passwords don't match.");
      return;
    }

    try {
      setBusy(true);
      await api.post("/password-reset/confirm", {
        email,
        code: form.code,
        new_password: form.new_password
      });
      setStep("done");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset the password.");
    } finally {
      setBusy(false);
    }
  }

  const type = show ? "text" : "password";

  return (
    <div className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="mb-2 text-2xl font-bold">Forgot your password?</h1>

      {step === "email" && (
        <form onSubmit={requestCode} className="grid gap-4">
          <p className="text-sm text-gray-600">
            Enter the email of your customer account and we'll send you a 6 digit code.
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            className="rounded border p-3"
          />

          {error && <p className="text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="rounded bg-red-700 p-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {busy ? "Sending..." : "Send code"}
          </button>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={confirmReset} autoComplete="off" className="grid gap-4">
          {info && <p className="text-sm text-green-700">{info}</p>}

          <input
            name="code"
            value={form.code}
            onChange={handleChange}
            placeholder="6 digit code"
            inputMode="numeric"
            maxLength={6}
            required
            autoComplete="one-time-code"
            className="rounded border p-3 text-center text-xl tracking-widest"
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
            disabled={busy}
            className="rounded bg-red-700 p-3 text-white hover:bg-red-800 disabled:opacity-50"
          >
            {busy ? "Saving..." : "Change password"}
          </button>

          <div className="flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => requestCode()}
              disabled={cooldown > 0 || busy}
              className="text-red-700 underline disabled:text-gray-500 disabled:no-underline"
            >
              {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError("");
                setInfo("");
              }}
              className="text-gray-500 underline"
            >
              Use a different email
            </button>
          </div>
        </form>
      )}

      {step === "done" && (
        <div className="grid gap-4">
          <p className="text-green-700">Your password was changed.</p>
          <Link
            to="/login"
            className="rounded bg-red-700 p-3 text-center text-white hover:bg-red-800"
          >
            Go to log in
          </Link>
        </div>
      )}

      {step !== "done" && (
        <p className="mt-6 text-sm text-gray-600">
          <Link to="/login" className="text-red-700 underline">Back to log in</Link>
        </p>
      )}
    </div>
  );
}