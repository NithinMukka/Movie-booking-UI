import Link from "next/link";
import { serverFetch } from "@/lib/api-server";
import type { Booking, ShowSummary } from "@/lib/types";

export default async function MyBookingsPage() {
  const bookings = await serverFetch<Booking[]>("/bookings/").catch(
    () => [] as Booking[],
  );
  const summaries = await Promise.all(
    bookings.map((b) =>
      serverFetch<ShowSummary>(`/shows/${b.show_id}/summary`).catch(
        () => null,
      ),
    ),
  );

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {bookings.length === 0 ? (
        <p className="text-muted-foreground">You have no bookings yet.</p>
      ) : (
        <ul className="space-y-2">
          {bookings.map((b, i) => {
            const s = summaries[i];
            return (
              <li key={b.id}>
                <Link
                  href={`/bookings/${b.id}`}
                  className="block rounded border p-3 transition hover:bg-muted"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {s ? s.movie_title : `Booking #${b.id}`}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {b.status}
                    </span>
                  </div>
                  {s && (
                    <div className="text-sm text-muted-foreground">
                      {s.theatre_name}, {s.theatre_city} · {s.screen_name} ·{" "}
                      {fmt(s.start_time)}
                    </div>
                  )}
                  <div className="text-sm text-muted-foreground">
                    #{b.id} · ₹{b.total_amount}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
