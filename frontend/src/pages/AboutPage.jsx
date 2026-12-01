import { Link } from "react-router-dom";

const AUDIENCES = [
  {
    title: "For moviegoers",
    points: [
      "Browse films and pick your exact seats",
      "Use promo codes and see every price before you pay",
      "Get a QR ticket by email and in your profile",
      "Keep your details and payment methods in one place"
    ]
  },
  {
    title: "For cinema staff",
    points: [
      "Counter cashiers sell tickets and apply discounts after checking an ID",
      "Snack bar cashiers sell snacks, merchandise, and combo deals",
      "Ushers check tickets in at the door with a scan",
      "Every role only sees the tools it needs"
    ]
  },
  {
    title: "For owners and admins",
    points: [
      "Manage films, showtimes, cinema halls, promos, and stock",
      "See sales on a dashboard with charts and reports",
      "Follow every important action in the activity log",
      "A superadmin looks after the admin accounts"
    ]
  }
];

const STEPS = [
  { title: "Choose", text: "Pick a film and a showtime that suits you." },
  { title: "Pick seats", text: "Select up to four seats on the seat map." },
  { title: "Pay", text: "Add a promo code if you have one, then confirm your payment." },
  { title: "Show your ticket", text: "Show your QR code to the usher at the entrance." }
];

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-5xl p-4 sm:p-6">
      <section className="py-8 text-center">
        <p className="text-xs tracking-[0.35em] text-amber-300">ABOUT US</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">PelikuLingap</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-300">
          A cinema management and online booking system made for independent theaters.
          It replaces paper records and scattered spreadsheets with one organized system
          that customers, cashiers, ushers, and owners can all use.
        </p>
      </section>

      <section className="rounded-xl bg-white p-6 shadow">
        <h2 className="text-2xl font-bold">Our aim</h2>
        <p className="mt-3 text-gray-300">
          We want a small cinema to run like a big one, without the cost and complexity
          of a large chain platform. Every part of the system is designed to be simple to
          learn and hard to misuse. Seats are never double booked, prices are always
          worked out on the server, and every important action is recorded.
        </p>
      </section>

      <section className="mt-8 grid gap-5 md:grid-cols-3">
        {AUDIENCES.map((group) => (
          <div key={group.title} className="rounded-xl border-t-4 border-amber-400 bg-white p-6 shadow">
            <h3 className="text-xl font-bold">{group.title}</h3>
            <ul className="mt-3 space-y-2 text-sm text-gray-300">
              {group.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <span className="text-amber-300">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="mb-5 text-center text-2xl font-bold">How booking works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <div key={step.title} className="rounded-xl bg-white p-5 shadow">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-700 font-bold text-white">
                {index + 1}
              </div>
              <h3 className="mt-3 font-bold">{step.title}</h3>
              <p className="mt-1 text-sm text-gray-400">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-xl bg-white p-6 shadow">
        <h2 className="text-2xl font-bold">Built with</h2>
        <p className="mt-3 text-gray-300">
          React and Tailwind CSS for the pages, Node.js and Express for the server, and a
          MySQL database for the records. Passwords are hashed, access is limited by role,
          and the layout adapts to computers, tablets, and phones.
        </p>
        <p className="mt-3 text-sm text-gray-400">
          The name comes from two Filipino words. Pelikula means film, and Lingap means
          care. PelikuLingap was built as a final project for a Web Development course.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="rounded bg-red-700 px-6 py-3 font-semibold text-white hover:bg-red-800">
          Browse films
        </Link>
        <Link
          to="/promos"
          className="rounded border border-amber-400 px-6 py-3 font-semibold text-amber-300 hover:bg-amber-400 hover:text-black"
        >
          See promos
        </Link>
        <Link to="/terms" className="rounded border px-6 py-3 text-gray-300 hover:text-white">
          Terms and conditions
        </Link>
      </div>
    </main>
  );
}