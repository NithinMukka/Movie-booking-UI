"use client";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Booking } from "@/lib/types";

// While the booking is PENDING (payment verify in flight), poll /bookings/:id
// until the backend flips it to CONFIRMED / FAILED / EXPIRED. The confirmation
// page mounts this only when the initial server-fetched status is PENDING.
export function BookingPoller({ initial }: { initial: Booking }) {
  const { data: booking } = useQuery({
    queryKey: ["booking", initial.id],
    queryFn: () => api<Booking>(`/bookings/${initial.id}`),
    initialData: initial,
    refetchInterval: (q) =>
      q.state.data?.status === "PENDING" ? 1500 : false,
  });

  const pending = booking.status === "PENDING";
  const confirmed = booking.status === "CONFIRMED";
  const failed =
    booking.status === "FAILED" ||
    booking.status === "CANCELLED" ||
    booking.status === "EXPIRED";

  return (
    <div className="mx-auto max-w-md space-y-4 text-center">
      <div className="text-4xl">
        {confirmed ? "🎟️" : failed ? "❌" : "⏳"}
      </div>
      <h1 className="text-2xl font-semibold">
        {confirmed
          ? "Booking confirmed!"
          : failed
            ? `Booking ${booking.status.toLowerCase()}`
            : "Verifying payment…"}
      </h1>
      {pending && (
        <p className="text-sm text-muted-foreground">
          Please don&apos;t close this page.
        </p>
      )}
      <div className="space-y-1 rounded border p-4 text-left">
        <div className="flex justify-between">
          <span>Booking ID</span>
          <span>#{booking.id}</span>
        </div>
        <div className="flex justify-between">
          <span>Status</span>
          <span>{booking.status}</span>
        </div>
        <div className="flex justify-between">
          <span>Total</span>
          <span>₹{booking.total_amount}</span>
        </div>
      </div>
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
