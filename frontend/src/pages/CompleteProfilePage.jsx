import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { todayString } from "../utils/format";

export default function CompleteProfilePage() {
  const { updateUser } = useAuth();
  const navigate = useNavigate();

  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      const response = await api.put("/auth/complete-profile", {
        birth_date: birthDate,
        phone
      });
      updateUser(response.data.user);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save your details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="mb-2 text-2xl font-bold">One more step</h1>
      <p className="mb-6 text-sm text-gray-600">
        We now ask for your birthdate so film age ratings (G, PG, R-13, R-16 and
        R-18) can be applied to your bookings. Valid ID is still checked at the
        cinema entrance.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-4">
        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Birthdate</span>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            max={todayString()}
            required
            className="w-full rounded border p-3"
          />
        </label>

        <label className="text-sm text-gray-600">
          <span className="mb-1 block">Phone number (optional, for text updates)</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            placeholder="09171234567"
            inputMode="numeric"
            maxLength={11}
            className="w-full rounded border p-3"
          />
        </label>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-red-700 p-3 text-white hover:bg-red-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save and continue"}
        </button>
      </form>
    </div>
  );
}