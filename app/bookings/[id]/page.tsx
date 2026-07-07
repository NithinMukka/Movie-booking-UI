import Link from "next/link";
import { serverFetch } from "@/lib/api-server";
import { BookingPoller } from "@/components/booking-poller";
import { BookingActions } from "@/components/booking-actions";
import type { Booking, ShowSummary } from "@/lib/types";

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ verifying?: string }>;
}) {
  const { id } = await params;
  const { verifying } = await searchParams;
  const booking = await serverFetch<Booking>(`/bookings/${id}`).catch(
    () => null,
  );
  const summary = booking
    ? await serverFetch<ShowSummary>(`/shows/${booking.show_id}/summary`).catch(
        () => null,
      )
    : null;
  const fmt = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });

  if (!booking) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Booking not found</h1>
        <Link href="/" className="underline">
          Back to home
        </Link>
      </div>
    );
  }

  // Fresh from checkout (?verifying=1): poll until backend flips off PENDING.
  // Otherwise a PENDING booking is a stale one the user came back to — offer
  // Cancel so they can release the hold and start over.
  if (booking.status === "PENDING" && verifying === "1") {
    return <BookingPoller initial={booking} />;
  }

  // Treat a PENDING booking whose hold has lapsed as effectively expired:
  // seats are already released (server computes effective status on the seat
  // map), so Cancel would be a no-op. Show "Expired" and hide the action.
  const holdExpired =
    booking.status === "PENDING" &&
    !!booking.hold_expires_at &&
    new Date(booking.hold_expires_at) < new Date();
  const confirmed = booking.status === "CONFIRMED";
  const pending = booking.status === "PENDING" && !holdExpired;
  const failed =
    booking.status === "FAILED" ||
    booking.status === "CANCELLED" ||
    booking.status === "EXPIRED" ||
    holdExpired;

  return (
    <div className="mx-auto max-w-md space-y-4 text-center">
      <div className="text-4xl">{confirmed ? "🎟️" : failed ? "❌" : "⏳"}</div>
      <h1 className="text-2xl font-semibold">
        {confirmed
          ? "Booking confirmed!"
          : holdExpired
            ? "Booking expired"
            : failed
              ? `Booking ${booking.status.toLowerCase()}`
              : "Awaiting payment"}
      </h1>
      {pending && (
        <p className="text-sm text-muted-foreground">
          This booking is still awaiting payment. Cancel it to release the seats
          and start over.
        </p>
      )}
      {holdExpired && (
        <p className="text-sm text-muted-foreground">
          The seat hold has lapsed — seats have been released. Pick again from
          the show page.
        </p>
      )}
      <div className="space-y-1 rounded border p-4 text-left">
        {summary && (
          <div className="mb-2 space-y-0.5 border-b pb-2">
            <div className="font-medium">{summary.movie_title}</div>
            <div className="text-sm text-muted-foreground">
              {summary.theatre_name}, {summary.theatre_city}
            </div>
            <div className="text-sm text-muted-foreground">
              {summary.screen_name} · {fmt(summary.start_time)}
              {summary.format ? ` · ${summary.format}` : ""}
              {summary.language ? ` · ${summary.language}` : ""}
            </div>
          </div>
        )}
        <div className="flex justify-between">
          <span>Booking ID</span>
          <span>#{booking.id}</span>
        </div>
        <div className="flex justify-between">
          <span>Status</span>
          <span>{holdExpired ? "EXPIRED" : booking.status}</span>
        </div>
        <div className="flex justify-between">
          <span>Total</span>
          <span>₹{booking.total_amount}</span>
        </div>
      </div>
      {pending && (
        <div className="flex justify-center">
          <BookingActions bookingId={booking.id} />
        </div>
      )}
      <div className="flex justify-center gap-4 text-sm">
        <Link href="/bookings" className="underline">
          My bookings
        </Link>
        <Link href="/" className="underline">
          Home
        </Link>
      </div>
    </div>
  );
}
