import { passwordChecks, passwordExtraProblem } from "../utils/passwordRules";

// A live list of the password rules. Met rules turn green.
export default function PasswordChecklist({ password }) {
  const checks = passwordChecks(password || "");
  const extra = password ? passwordExtraProblem(password) : null;

  return (
    <div className="text-xs">
      <ul className="grid gap-1 sm:grid-cols-2">
        {checks.map((check) => (
          <li key={check.label} className={check.ok ? "text-green-700" : "text-gray-500"}>
            {check.ok ? "✓" : "○"} {check.label}
          </li>
        ))}
      </ul>
      {extra && <p className="mt-1 text-red-600">{extra}</p>}
    </div>
  );
}