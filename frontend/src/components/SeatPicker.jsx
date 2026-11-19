export default function SeatPicker({ seats, selected, onToggle }) {
  const rows = [...new Set(seats.map((seat) => seat.row_label))];

  return (
    <div>
      <div className="mx-auto mb-6 w-3/4 rounded bg-neutral-950 py-2 text-center text-sm tracking-widest text-amber-400">
        SCREEN
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row} className="flex items-center justify-center gap-2">
            <span className="w-6 text-sm text-gray-500">{row}</span>

            {seats
              .filter((seat) => seat.row_label === row)
              .map((seat) => {
                const taken = Boolean(seat.is_taken);
                const isSelected = selected.includes(seat.id);

                let colors = "bg-gray-200 hover:bg-gray-300";
                if (taken) colors = "cursor-not-allowed bg-neutral-800 text-neutral-500";
                if (isSelected) colors = "bg-amber-400 text-black";

                return (
                  <button
                    key={seat.id}
                    type="button"
                    disabled={taken}
                    onClick={() => onToggle(seat.id)}
                    className={`h-9 w-9 rounded text-xs font-medium ${colors}`}
                  >
                    {seat.seat_number}
                  </button>
                );
              })}
          </div>
        ))}
      </div>

      <div className="mt-6 flex justify-center gap-5 text-sm text-gray-600">
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-gray-200"></span> Available
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-amber-400"></span> Selected
        </span>
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-neutral-800"></span> Taken
        </span>
      </div>
    </div>
  );
}