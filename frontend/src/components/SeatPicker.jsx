import { Fragment } from "react";

// A seat map shaped like a real cinema: curved screen, row letters, a walkway, and chair seats
export default function SeatPicker({ seats, selected, onToggle }) {
  const rows = [...new Set(seats.map((seat) => seat.row_label))];
  const seatsInRow = (row) => seats.filter((seat) => seat.row_label === row);

  // Wider halls get a walkway down the middle
  const perRow = rows.length > 0 ? seatsInRow(rows[0]).length : 0;
  const walkwayAfter = perRow > 6 ? Math.ceil(perRow / 2) : 0;

  const seatBase =
    "flex h-7 w-7 items-center justify-center rounded-t-xl rounded-b-md border-b-[5px] " +
    "text-[10px] font-semibold transition sm:h-9 sm:w-9 sm:text-xs";

  const seatStyle = {
    available:
      "cursor-pointer border-b-[#4a4a58] bg-[#2d2d37] text-gray-300 hover:-translate-y-0.5 hover:bg-[#3d3d4a]",
    selected:
      "scale-110 border-b-amber-700 bg-amber-400 text-black shadow-[0_0_14px_rgba(212,175,55,0.8)]",
    taken: "cursor-not-allowed border-b-[#101014] bg-[#17171c] text-neutral-600"
  };

  return (
    <div>
      {/* Screen */}
      <div className="mx-auto mb-8 w-3/4 max-w-md">
        <div
          className="h-2 rounded-[50%] bg-gradient-to-r from-transparent via-amber-300 to-transparent"
          style={{ boxShadow: "0 14px 40px 8px rgba(240, 215, 122, 0.3)" }}
        />
        <p className="mt-3 text-center text-[10px] tracking-[0.6em] text-amber-300/80">
          SCREEN
        </p>
      </div>

      {/* Seats. The wrapper scrolls sideways on small screens. */}
      <div className="overflow-x-auto pb-3">
        <div className="mx-auto w-max space-y-1.5 sm:space-y-2">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-1 sm:gap-1.5">
              <span className="w-5 text-center text-xs font-semibold text-gray-400">{row}</span>

              {seatsInRow(row).map((seat, index) => {
                const taken = Boolean(seat.is_taken);
                const isSelected = selected.includes(seat.id);

                let style = seatStyle.available;
                if (taken) style = seatStyle.taken;
                if (isSelected) style = seatStyle.selected;

                const label = `Row ${row}, seat ${seat.seat_number}${taken ? ", taken" : ""}`;

                return (
                  <Fragment key={seat.id}>
                    <button
                      type="button"
                      disabled={taken}
                      onClick={() => onToggle(seat.id)}
                      title={label}
                      aria-label={label}
                      aria-pressed={isSelected}
                      className={`${seatBase} ${style}`}
                    >
                      {taken ? "×" : seat.seat_number}
                    </button>
                    {index + 1 === walkwayAfter && (
                      <span className="w-3 sm:w-6" aria-hidden="true" />
                    )}
                  </Fragment>
                );
              })}

              <span className="w-5 text-center text-xs font-semibold text-gray-400">{row}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-gray-400">
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-sm border-b-[3px] border-b-[#4a4a58] bg-[#2d2d37]" />
          Available
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-sm border-b-[3px] border-b-amber-700 bg-amber-400" />
          Selected
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-t-md rounded-b-sm border-b-[3px] border-b-[#101014] bg-[#17171c]" />
          Taken
        </span>
      </div>
    </div>
  );
}