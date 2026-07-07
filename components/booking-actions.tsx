"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, type ApiError } from "@/lib/api";

// Cancel action for a PENDING booking the user came back to (not fresh from
// checkout — that path renders BookingPoller). Releases the seat hold so the
// user can start over.
export function BookingActions({ bookingId }: { bookingId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      await api(`/bookings/${bookingId}/cancel`, { method: "POST" });
      toast.success("Booking cancelled — seats released");
      router.refresh();
    } catch (e) {
      const err = e as ApiError;
      toast.error(err?.detail || "Could not cancel");
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={cancel}
      disabled={busy}
      className="rounded border border-destructive px-4 py-2 text-sm text-destructive hover:bg-destructive/10 disabled:opacity-50"
    >
      {busy ? "Cancelling…" : "Cancel booking"}
    </button>
  );
}
