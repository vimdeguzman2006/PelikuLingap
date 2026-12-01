import { useEffect, useRef, useState } from "react";
import CashierNav from "../components/CashierNav";
import api from "../services/api";
import { formatDate, formatTime } from "../utils/format";

const VERDICTS = {
  valid: { title: "VALID", box: "border-green-600 bg-green-100 text-green-800" },
  used: { title: "ALREADY USED", box: "border-red-600 bg-red-100 text-red-800" },
  cancelled: { title: "CANCELLED", box: "border-red-600 bg-red-100 text-red-800" },
  ended: { title: "SHOW ENDED", box: "border-red-600 bg-red-100 text-red-800" },
  too_early: { title: "TOO EARLY", box: "border-yellow-500 bg-yellow-100 text-yellow-800" },
  not_found: { title: "NOT FOUND", box: "border-red-600 bg-red-100 text-red-800" }
};

export default function CheckInPage() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const scannerRef = useRef(null);

  // Browsers only allow the camera on localhost or https
  const canScan = window.isSecureContext && Boolean(navigator.mediaDevices);

  async function stopScanner() {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    if (scanner) {
      try {
        await scanner.stop();
        scanner.clear();
      } catch (err) {
        // It was already stopped
      }
    }
  }

  async function lookup(text) {
    const clean = String(text || "").trim().toUpperCase();
    setCode(clean);
    setResult(null);
    setMessage("");
    setError("");
    if (!clean) return;

    try {
      setBusy(true);
      const response = await api.post("/checkin/lookup", { code: clean });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to check the ticket.");
    } finally {
      setBusy(false);
    }
  }

  async function admit() {
    try {
      setBusy(true);
      setError("");
      const response = await api.post("/checkin/admit", { code });
      setMessage(response.data.message);
      const again = await api.post("/checkin/lookup", { code, refresh: true });
      setResult(again.data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to check the ticket in.");
    } finally {
      setBusy(false);
    }
  }

  // Starts and stops the camera whenever "scanning" changes
  useEffect(() => {
    if (!scanning) return undefined;
    let cancelled = false;

    async function start() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode("qr-reader");
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (text) => {
            setScanning(false);
            lookup(text);
          },
          () => {}
        );
      } catch (err) {
        setScanError("Couldn't open the camera. Allow camera access, or type the code instead.");
        setScanning(false);
      }
    }

    start();
    return () => {
      cancelled = true;
      stopScanner();
    };
  }, [scanning]);

  function handleSubmit(event) {
    event.preventDefault();
    lookup(code);
  }

  const verdict = result ? VERDICTS[result.verdict] : null;

  return (
    <div>
      <CashierNav />
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="mb-4 text-3xl font-bold">Check-in</h1>

        <div className="rounded-lg bg-white p-6 shadow">
          <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Type or paste the ticket code"
              className="min-w-[200px] flex-1 rounded border p-3 font-mono"
            />
            <button
              type="submit"
              disabled={busy || !code}
              className="rounded bg-red-700 px-5 py-3 text-white hover:bg-red-800 disabled:opacity-50"
            >
              Check
            </button>
          </form>

          <div className="mt-4">
            {canScan ? (
              scanning ? (
                <button
                  type="button"
                  onClick={() => setScanning(false)}
                  className="rounded bg-gray-500 px-4 py-2 text-white"
                >
                  Stop camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setScanError("");
                    setScanning(true);
                  }}
                  className="rounded bg-gray-200 px-4 py-2 hover:bg-gray-300"
                >
                  Scan with camera
                </button>
              )
            ) : (
              <p className="text-xs text-gray-500">
                The camera needs a secure connection (localhost or https), so type the
                code on this device.
              </p>
            )}
            {scanError && <p className="mt-2 text-sm text-red-600">{scanError}</p>}
          </div>

          {scanning && <div id="qr-reader" className="mt-4 max-w-sm overflow-hidden rounded" />}
        </div>

        {error && <p className="mt-4 text-red-600">{error}</p>}

        {verdict && (
          <div className={`mt-6 rounded-lg border-2 p-6 ${verdict.box}`}>
            <p className="text-3xl font-bold">{verdict.title}</p>
            <p className="mt-1 text-lg">{result.message}</p>

            {result.ticket && (
              <div className="mt-4 space-y-1 text-sm text-gray-800">
                <p className="text-lg font-bold">
                  {result.ticket.title}{" "}
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                    {result.ticket.rating}
                  </span>
                </p>
                <p>Customer: <strong>{result.ticket.customer_name}</strong></p>
                <p>
                  {formatDate(result.ticket.show_date)} • {formatTime(result.ticket.show_time)} •{" "}
                  {result.ticket.hall_name}
                </p>
                <p>Seats: <strong>{result.ticket.seats || "-"}</strong></p>
                <p className="font-mono text-xs">{result.ticket.reference_code}</p>
              </div>
            )}

            {result.id_note && (
              <p className="mt-4 rounded border border-amber-500 bg-amber-100 p-3 font-semibold text-amber-800">
                {result.id_note}
              </p>
            )}

            {result.verdict === "valid" && (
              <button
                onClick={admit}
                disabled={busy}
                className="mt-5 rounded bg-green-600 px-6 py-3 text-lg font-semibold text-white hover:bg-green-700 disabled:opacity-50"
              >
                {busy ? "Saving..." : "Let them in"}
              </button>
            )}
            {message && <p className="mt-4 font-semibold text-green-700">{message}</p>}
          </div>
        )}
      </main>
    </div>
  );
}