import Link from "next/link";
import { serverFetch } from "@/lib/api-server";
import type { Booking } from "@/lib/types";

export default async function MyBookingsPage() {
  const bookings = await serverFetch<Booking[]>("/bookings/").catch(
    () => [] as Booking[],
  );
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">My bookings</h1>
      {bookings.length === 0 ? (
        <p className="text-muted-foreground">You have no bookings yet.</p>
      ) : (
        <ul className="space-y-2">
          {bookings.map((b) => (
            <li key={b.id}>
              <Link
                href={`/bookings/${b.id}`}
                className="block rounded border p-3 transition hover:bg-muted"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">Booking #{b.id}</span>
                  <span className="text-sm text-muted-foreground">
                    {b.status}
                  </span>
                </div>
                <div className="text-sm text-muted-foreground">
                  ₹{b.total_amount}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
