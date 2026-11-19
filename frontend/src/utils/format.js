// "14:00:00" -> "2:00 PM"
export function formatTime(time) {
  const [h, m] = time.split(":");
  const hour = Number(h);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${m} ${suffix}`;
}

// "2026-11-17" -> "Tue, Nov 17"
export function formatDate(dateString) {
  return new Date(dateString + "T00:00:00").toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

export function formatPeso(amount) {
  return `₱${Number(amount).toLocaleString("en-PH", {
    minimumFractionDigits: 2
  })}`;
}

// Today's date as "2026-11-17" in your own timezone
export function todayString() {
  return new Date().toLocaleDateString("en-CA");
}