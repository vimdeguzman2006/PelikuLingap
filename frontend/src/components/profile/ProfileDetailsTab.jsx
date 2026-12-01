import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import PasswordChecklist from "../PasswordChecklist";
import { MAX_PASSWORD, passwordProblem } from "../../utils/passwordRules";
import { todayString } from "../../utils/format";

function Note({ note }) {
  if (!note) return null;
  return <p className={note.ok ? "text-green-700" : "text-red-600"}>{note.text}</p>;
}

export default function ProfileDetailsTab() {
  const { updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [details, setDetails] = useState({ full_name: "", birth_date: "", phone: "" });
  const [emailForm, setEmailForm] = useState({ new_email: "", current_password: "" });
  const [passwordForm, setPasswordForm] = useState({
    current_password: "",
    new_password: "",
    confirm: ""
  });
  const [deletePassword, setDeletePassword] = useState("");
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);

  function setNote(section, ok, text) {
    setNotes((previous) => ({ ...previous, [section]: { ok, text } }));
  }

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await api.get("/profile");
        setEmail(response.data.email);
        setDetails({
          full_name: response.data.full_name,
          birth_date: response.data.birth_date || "",
          phone: response.data.phone || ""
        });
      } catch (err) {
        console.error("Failed to load profile:", err);
        setNote("load", false, "Unable to load your details.");
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  async function saveDetails(event) {
    event.preventDefault();
    try {
      const response = await api.put("/profile", details);
      updateUser(response.data.user);
      setNote("details", true, response.data.message);
    } catch (err) {
      setNote("details", false, err.response?.data?.message || "Unable to save.");
    }
  }

  async function saveEmail(event) {
    event.preventDefault();
    try {
      const response = await api.put("/profile/email", emailForm);
      updateUser({ email: response.data.email });
      setEmail(response.data.email);
      setEmailForm({ new_email: "", current_password: "" });
      setNote("email", true, response.data.message);
    } catch (err) {
      setNote("email", false, err.response?.data?.message || "Unable to change the email.");
    }
  }

  async function savePassword(event) {
    event.preventDefault();

    const problem = passwordProblem(passwordForm.new_password);
    if (problem) {
      setNote("password", false, problem);
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm) {
      setNote("password", false, "The new passwords don't match.");
      return;
    }
    if (passwordForm.new_password === passwordForm.current_password) {
      setNote("password", false, "The new password must be different from the current one.");
      return;
    }

    try {
      const response = await api.put("/profile/password", {
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password
      });
      setPasswordForm({ current_password: "", new_password: "", confirm: "" });
      setNote("password", true, response.data.message);
    } catch (err) {
      setNote("password", false, err.response?.data?.message || "Unable to change the password.");
    }
  }

  async function deleteAccount(event) {
    event.preventDefault();
    const confirmed = window.confirm(
      "Delete your account? Your payment methods will be erased. You can restore the account later by registering again with the same email."
    );
    if (!confirmed) return;

    try {
      await api.delete("/profile", { data: { password: deletePassword } });
      window.alert("Your account was deleted. You can restore it by registering again with the same email.");
      logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setNote("delete", false, err.response?.data?.message || "Unable to delete the account.");
    }
  }

  if (loading) return <p>Loading...</p>;

  return (
    <div className="space-y-6">
      <Note note={notes.load} />

      <form onSubmit={saveDetails} className="grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2">
        <h2 className="text-xl font-semibold md:col-span-2">Personal details</h2>

        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Full name</span>
          <input
            value={details.full_name}
            onChange={(e) => setDetails({ ...details, full_name: e.target.value })}
            required
            className="w-full rounded border p-3"
          />
        </label>
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Email</span>
          <input value={email} disabled className="w-full rounded border p-3" />
        </label>
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Birthdate</span>
          <input
            type="date"
            value={details.birth_date}
            max={todayString()}
            onChange={(e) => setDetails({ ...details, birth_date: e.target.value })}
            required
            className="w-full rounded border p-3"
          />
        </label>
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Phone (optional)</span>
          <input
            value={details.phone}
            onChange={(e) =>
              setDetails({ ...details, phone: e.target.value.replace(/\D/g, "") })
            }
            placeholder="09171234567"
            inputMode="numeric"
            maxLength={11}
            className="w-full rounded border p-3"
          />
        </label>

        <p className="text-xs text-gray-500 md:col-span-2">
          Your birthdate applies film age ratings to your bookings. Valid ID is still
          checked at the cinema entrance, and birthdate changes are recorded.
        </p>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
          >
            Save details
          </button>
        </div>
        <div className="md:col-span-2">
          <Note note={notes.details} />
        </div>
      </form>

      <form
        onSubmit={saveEmail}
        autoComplete="off"
        className="grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
      >
        <h2 className="text-xl font-semibold md:col-span-2">Change email</h2>
        <input
          type="email"
          value={emailForm.new_email}
          onChange={(e) => setEmailForm({ ...emailForm, new_email: e.target.value })}
          placeholder="New email"
          required
          autoComplete="off"
          className="rounded border p-3"
        />
        <input
          type="password"
          value={emailForm.current_password}
          onChange={(e) => setEmailForm({ ...emailForm, current_password: e.target.value })}
          placeholder="Current password"
          required
          autoComplete="current-password"
          className="rounded border p-3"
        />
        <div className="md:col-span-2">
          <button
            type="submit"
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
          >
            Change email
          </button>
        </div>
        <div className="md:col-span-2">
          <Note note={notes.email} />
        </div>
      </form>

      <form
        onSubmit={savePassword}
        autoComplete="off"
        className="grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-3"
      >
        <h2 className="text-xl font-semibold md:col-span-3">Change password</h2>
        <input
          type="password"
          value={passwordForm.current_password}
          onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })}
          placeholder="Current password"
          required
          autoComplete="current-password"
          className="rounded border p-3"
        />
        <input
          type="password"
          value={passwordForm.new_password}
          onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
          placeholder="New password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />
        <input
          type="password"
          value={passwordForm.confirm}
          onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
          placeholder="Confirm new password"
          maxLength={MAX_PASSWORD}
          required
          autoComplete="new-password"
          className="rounded border p-3"
        />
        <div className="md:col-span-3">
          <PasswordChecklist password={passwordForm.new_password} />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800"
          >
            Change password
          </button>
        </div>
        <div className="md:col-span-3">
          <Note note={notes.password} />
        </div>
      </form>

      <form
        onSubmit={deleteAccount}
        autoComplete="off"
        className="grid gap-4 rounded-lg bg-white p-6 shadow md:grid-cols-2"
        style={{ boxShadow: "0 0 0 1px rgba(239, 68, 68, 0.5)" }}
      >
        <h2 className="text-xl font-semibold text-red-700 md:col-span-2">Delete account</h2>
        <p className="text-sm text-gray-600 md:col-span-2">
          Your payment methods and phone number are erased and you can no longer log
          in. Your past bookings stay on record for the cinema. You can't delete the
          account while a booked show is still ahead. To restore it later, register
          again with the same email.
        </p>
        <input
          type="password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
          placeholder="Enter your password to confirm"
          required
          autoComplete="current-password"
          className="rounded border p-3"
        />
        <div>
          <button
            type="submit"
            className="rounded bg-red-600 px-5 py-3 text-white hover:bg-red-700"
          >
            Delete my account
          </button>
        </div>
        <div className="md:col-span-2">
          <Note note={notes.delete} />
        </div>
      </form>
    </div>
  );
}