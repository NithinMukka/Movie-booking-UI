"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api, type ApiError } from "@/lib/api";
import { openCheckout } from "@/lib/razorpay";
import type { ShowSeat, Checkout } from "@/lib/types";

type Props = { showId: number; initialSeats: ShowSeat[] };

// sessionStorage keys — restore only when we're coming back from the login
// detour, NOT on natural back-navigation. Otherwise the seat looks selected
// only to this browser while everyone else sees it AVAILABLE (misleading).
const selKey = (showId: number) => `seatmap:${showId}:selected`;
const restoreKey = (showId: number) => `seatmap:${showId}:restore`;

export function SeatMap({ showId, initialSeats }: Props) {
  const router = useRouter();
  const [seats, setSeats] = useState(initialSeats);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  // True from the moment Razorpay's success handler fires until this component
  // unmounts (i.e. the redirect completes). Renders a full-screen blocking
  // overlay so the user can't wander during the /pay verify + Next dev-mode
  // compile of the /bookings/[id] route.
  const [verifying, setVerifying] = useState(false);

  // Consume-once restore: only fires if the login flow set the restore flag.
  // Any other remount (natural back-nav) skips restore, so the seat only looks
  // selected when it was genuinely part of an in-flight checkout.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(restoreKey(showId)) !== "1") return;
    sessionStorage.removeItem(restoreKey(showId));
    const raw = sessionStorage.getItem(selKey(showId));
    sessionStorage.removeItem(selKey(showId));
    if (!raw) return;
    try {
      const ids: number[] = JSON.parse(raw);
      const available = new Set(
        initialSeats.filter((s) => s.status === "AVAILABLE").map((s) => s.seat_id),
      );
      const restored = new Set(ids.filter((id) => available.has(id)));
      if (restored.size > 0) setSelected(restored);
    } catch {
      /* corrupt storage — ignore */
    }
  }, [showId, initialSeats]);

  const rows = Array.from(new Set(seats.map((s) => s.row))).sort();
  const inRow = (r: string) =>
    seats.filter((s) => s.row === r).sort((a, b) => a.number - b.number);
  const total = seats
    .filter((s) => selected.has(s.seat_id))
    .reduce((sum, s) => sum + parseFloat(s.price), 0);

  const toggle = (s: ShowSeat) => {
    if (s.status !== "AVAILABLE") return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(s.seat_id)) next.delete(s.seat_id);
      else next.add(s.seat_id);
      return next;
    });
  };

  const refreshSeats = async () => {
    try {
      setSeats(await api<ShowSeat[]>(`/shows/${showId}/seats/`));
      setSelected(new Set());
    } catch {
      /* ignore */
    }
  };

  const checkout = async () => {
    if (selected.size === 0) return;
    setBusy(true);
    try {
      // Merged endpoint: holds the seats + creates the PENDING booking + creates
      // the Razorpay order in a single round-trip. Replaces the old /hold +
      // /bookings/ pair which forced two remote-Postgres round-trips back-to-back.
      const order = await api<Checkout>(`/shows/${showId}/checkout`, {
        method: "POST",
        body: JSON.stringify({ seat_ids: [...selected] }),
      });

      // On payment.failed / dismiss: release the hold via /cancel so the seats
      // free up immediately (instead of waiting for the 10-min hold to lapse).
      // Await the cancel BEFORE refreshing seats — otherwise refresh sees the
      // pre-cancel state and shows HELD for a beat.
      let released = false;
      const releaseAndNotify = async (msg: string) => {
        if (released) return;
        released = true;
        try {
          await api(`/bookings/${order.booking_id}/cancel`, { method: "POST" });
        } catch { /* ignore */ }
        toast(msg);
        setBusy(false);
        refreshSeats();
      };

      await openCheckout({
        key: order.razorpay_key_id,
        amount: Math.round(parseFloat(order.amount) * 100),
        currency: order.currency,
        order_id: order.order_id,
        name: "Movie Booking",
        description: `Booking #${order.booking_id}`,
        // Redirect-first: kick off the verify POST but don't await it. The
        // confirmation page polls until status flips off PENDING. Keeps the
        // user pinned on the confirmation page and hides the verify latency
        // behind a spinner rather than a frozen show page.
        handler: (resp) => {
          setVerifying(true);
          api(`/bookings/${order.booking_id}/pay`, {
            method: "POST",
            body: JSON.stringify(resp),
          }).catch(() => {
            /* status will surface on the confirmation page via polling */
          });
          router.push(`/bookings/${order.booking_id}?verifying=1`);
        },
        onFailure: () => releaseAndNotify("Payment failed — seats released"),
        modal: {
          ondismiss: () => releaseAndNotify("Payment cancelled — seats released"),
        },
      });
    } catch (e) {
      const err = e as ApiError;
      // 401 → save current selection and route to login. Reading uses the
      // restore flag so only this login-return path re-selects; a natural
      // back-nav visit won't (which was the "black-but-not-actually-held" bug).
      if (err?.status === 401) {
        sessionStorage.setItem(selKey(showId), JSON.stringify([...selected]));
        sessionStorage.setItem(restoreKey(showId), "1");
        toast("Please log in to continue");
        router.push(`/login?next=/shows/${showId}`);
        return;
      }
      toast.error(err?.detail || "Something went wrong");
      await refreshSeats();
    } finally {
      setBusy(false);
    }
  };

  const cls = (s: ShowSeat) => {
    if (selected.has(s.seat_id))
      return "bg-primary text-primary-foreground border-primary";
    if (s.status === "BOOKED")
      return "bg-muted text-muted-foreground cursor-not-allowed opacity-60";
    if (s.status === "HELD")
      return "bg-yellow-100 text-yellow-900 cursor-not-allowed";
    return "bg-background hover:bg-muted";
  };

  return (
    <div className="space-y-4">
      {verifying && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/95 backdrop-blur-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <div className="text-lg font-semibold">Verifying payment…</div>
          <div className="text-sm text-muted-foreground">
            Please don&apos;t close this page.
          </div>
        </div>
      )}
      <div className="rounded border p-4">
        <div className="mb-4 text-center text-xs text-muted-foreground">
          ─── SCREEN ───
        </div>
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row} className="flex justify-center gap-1.5">
              <span className="grid w-6 place-items-center text-xs text-muted-foreground">
                {row}
              </span>
              {inRow(row).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggle(s)}
                  disabled={s.status !== "AVAILABLE"}
                  title={`${s.row}${s.number} • ${s.seat_type} • ₹${s.price}`}
                  className={`h-8 w-8 rounded border text-xs ${cls(s)}`}
                >
                  {s.number}
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-center gap-4 text-xs text-muted-foreground">
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded border bg-background align-middle" />
            Available
          </span>
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded border bg-primary align-middle" />
            Selected
          </span>
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded border bg-yellow-100 align-middle" />
            Held
          </span>
          <span>
            <span className="mr-1 inline-block h-3 w-3 rounded border bg-muted align-middle" />
            Booked
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between rounded border p-4">
        <div>
          <div className="text-sm text-muted-foreground">
            {selected.size} seat{selected.size === 1 ? "" : "s"} selected
          </div>
          <div className="text-lg font-semibold">₹{total.toFixed(2)}</div>
        </div>
        <button
          type="button"
          onClick={checkout}
          disabled={busy || selected.size === 0}
          className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Processing…" : "Continue to payment"}
        </button>
      </div>
    </div>
  );
}
