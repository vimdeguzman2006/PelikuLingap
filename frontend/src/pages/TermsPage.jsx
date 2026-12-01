const SECTIONS = [
  {
    title: "Using PelikuLingap",
    text: [
      "By creating an account or booking a ticket, you agree to these terms. If you do not agree, please do not use the system. We may update these terms, and the latest version is always on this page."
    ]
  },
  {
    title: "Accounts and passwords",
    text: [
      "You must be at least 13 years old to create a customer account. Please give true information, because we use it to run your account and your bookings.",
      "Your password must have 8 to 16 characters with an uppercase letter, a lowercase letter, a digit, and a special character. Keep it private, because you are responsible for what happens under your account. Staff accounts are created and managed by the cinema, and they can be deactivated at any time."
    ]
  },
  {
    title: "Age ratings and ID",
    text: [
      "Films are rated G, PG, R-13, R-16, or R-18. When you book online, the system compares your birthdate with the rating on the show date.",
      "The birthdate is declared by you, so a valid ID may still be checked at the cinema entrance. A guest who cannot show proof of age may be refused entry to an age rated film, and that ticket is not refunded."
    ]
  },
  {
    title: "Bookings and tickets",
    text: [
      "You can book up to 4 seats at a time. After a successful online booking you receive a reference code and a QR code on screen, by email, and in your profile. Show it to the usher at the cinema entrance.",
      "Check in opens 1 hour before the show starts and closes when the show ends. Each ticket can be used once, so please do not share your QR code."
    ]
  },
  {
    title: "Payments",
    text: [
      "Payments in this version of the system are simulated, and no real money is charged. We save only the provider, a nickname, the last four digits, and the card expiry of a payment method. We never save a full card number or a security code."
    ]
  },
  {
    title: "Promos and discounts",
    text: [
      "Only one discount can be used on each booking. Promo codes work for online bookings, have an end date and use limits, and cannot be combined with promo priced showtimes.",
      "Senior citizen, PWD, and student discounts are given at the counter after the cashier checks a valid ID. The discount is taken off the ticket price before you pay, and the amount on your receipt is the amount you actually paid."
    ]
  },
  {
    title: "Cancellations, refunds, and rescheduling",
    text: [
      "All bookings are not refundable and cannot be cancelled online. A refund is given only if the cinema cancels a screening or cannot operate because of a technical problem or a closure.",
      "Cinema staff can cancel a booking with a recorded reason, but not after the screening has ended. To ask about rescheduling, contact customer service at least 24 hours before the showtime. Rescheduling depends on seat availability."
    ]
  },
  {
    title: "Snack bar and merchandise",
    text: [
      "Snacks, drinks, and merchandise are sold at the snack bar and are final once the sale is complete. A staff member may correct a mistake on the same day the sale was made. Combo deals are sold at the listed price, and the items in them cannot be exchanged."
    ]
  },
  {
    title: "Your information",
    text: [
      "We collect your name, email, birthdate, and an optional phone number to run your account and apply age ratings. Saved payment methods are masked. Important actions in the system are recorded in an activity log for security and accountability.",
      "Your information is used only for running the cinema system, and it is not sold."
    ]
  },
  {
    title: "Deleting your account",
    text: [
      "You can delete your account from your profile after your last booked show has ended. Your saved payment methods and phone number are erased, and you can no longer log in. Your past bookings and activity stay on record for the cinema.",
      "If you register again with the same email, your account and past bookings are restored."
    ]
  },
  {
    title: "Password recovery and emails",
    text: [
      "If you forget your password, you can ask for a 6 digit code by email. The code works for 10 minutes and allows 5 tries. We also email you booking confirmations and a notice when your password is changed. If you did not make the change, contact the cinema right away."
    ]
  },
  {
    title: "Contact",
    text: [
      "For questions, rescheduling, or refund requests, please contact the cinema's customer service at the counter."
    ]
  }
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6">
      <h1 className="text-3xl font-bold">Terms and Conditions</h1>
      <p className="mt-2 text-sm text-gray-400">Last updated November 2026</p>

      <div className="mt-6 space-y-4">
        {SECTIONS.map((section, index) => (
          <section key={section.title} className="rounded-xl bg-white p-5 shadow">
            <h2 className="mb-2 text-lg font-semibold">
              {index + 1}. {section.title}
            </h2>
            <div className="space-y-2 text-sm leading-6 text-gray-300">
              {section.text.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}