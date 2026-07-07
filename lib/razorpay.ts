// Lazy loader + one-shot opener for Razorpay Checkout.
type PaymentFailedResponse = {
  error: {
    code?: string;
    description?: string;
    reason?: string;
    source?: string;
    step?: string;
    metadata?: { order_id?: string; payment_id?: string };
  };
};

type RazorpayOptions = {
  key: string;
  amount: number; // paise
  currency: string;
  order_id: string;
  name?: string;
  description?: string;
  handler: (r: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  modal?: { ondismiss?: () => void };
  prefill?: { email?: string; name?: string };
  onFailure?: (r: PaymentFailedResponse) => void;
  // Set by openCheckout below — kept in the type so Razorpay's own docs option
  // is visible (retry.enabled=false disables the built-in retry screen and
  // auto-closes the widget on payment failure).
  retry?: { enabled?: boolean };
};

type RazorpayInstance = {
  open: () => void;
  close: () => void;
  on: (event: string, cb: (r: PaymentFailedResponse) => void) => void;
};

declare global {
  interface Window {
    Razorpay: new (opts: RazorpayOptions) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

function load(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load Razorpay"));
    document.head.appendChild(s);
  });
  return loading;
}

export async function openCheckout(opts: RazorpayOptions): Promise<void> {
  await load();
  const { onFailure, ...rest } = opts;
  // retry.enabled=false is Razorpay's own switch for "close the widget on
  // payment failure instead of showing a retry screen". Calling rzp.close()
  // from the payment.failed handler doesn't reliably work in sandbox; this does.
  const rzpOpts: RazorpayOptions = { ...rest, retry: { enabled: false } };
  const rzp = new window.Razorpay(rzpOpts);
  // 'payment.failed' fires when Razorpay reports the payment attempt failed
  // (bad card, user chose failure in sandbox). Distinct from modal.ondismiss,
  // which fires when the user closes the widget without completing an attempt.
  if (onFailure) rzp.on("payment.failed", onFailure);
  rzp.open();
}
