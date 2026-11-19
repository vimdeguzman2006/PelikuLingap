export default function TermsPage() {
  return (
    <div className="mx-auto my-8 max-w-3xl rounded-lg bg-white p-8 shadow">
      <h1 className="mb-2 text-3xl font-bold">Terms and Conditions</h1>
      <p className="mb-6 text-sm text-gray-500">PelikuLingap Movie Theater</p>

      <div className="space-y-5 text-gray-700">
        <section>
          <h2 className="mb-1 text-lg font-semibold">1. Accounts</h2>
          <p>
            You are responsible for your account and password. Provide accurate
            information when you register, and do not share your login with others.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">2. Reservations</h2>
          <p>
            Seats are held once your reservation is confirmed. Each seat can be
            booked by one person per showtime. Please arrive at least 15 minutes
            before the show starts.
          </p>
        </section>
                <section>
          <h2 className="mb-1 text-lg font-semibold">3. Cancellations, Refunds, and Rescheduling</h2>
          <p>
            All bookings are non-refundable and cannot be cancelled online. A refund
            is given only if the theater cancels a screening, or cannot operate
            because of a technical problem or closure. To ask about rescheduling,
            contact customer service at least 24 hours before the showtime.
            Rescheduling depends on seat availability.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">4. Ratings and Conduct</h2>
          <p>
            Customers must follow the film rating of the movie they watch. The
            theater may refuse entry to anyone who does not follow theater rules.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">5. Privacy and Activity Records</h2>
          <p>
            We store your name, email, and booking history to run the service.
            Actions in the system, such as logins, bookings, and cancellations,
            are recorded in activity logs for security and accountability.
          </p>
        </section>
        <section>
          <h2 className="mb-1 text-lg font-semibold">6. Changes</h2>
          <p>
            Showtimes, prices, and films may change without prior notice. By
            creating an account, you agree to these terms.
          </p>
        </section>
      </div>
    </div>
  );
}