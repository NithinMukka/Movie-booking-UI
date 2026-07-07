// Hand-mirrored from the FastAPI Pydantic schemas. `lib/api-types.ts` is the
// openapi-typescript generated source-of-truth; switch these aliases to
// `components["schemas"][...]` once the naming is confirmed to match.

export type User = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export type Movie = {
  id: number;
  title: string;
  description: string;
  duration_mins: number;
  genre?: string | null;
  certification?: string | null;
  release_date?: string | null;
  rating?: string | null;
  poster_url?: string | null;
  banner_url?: string | null;
};

export type ShowPriceItem = { seat_type: string; price: string };

export type ShowSummary = {
  show_id: number;
  movie_title: string;
  movie_poster_url?: string | null;
  theatre_name: string;
  theatre_city: string;
  screen_name: string;
  start_time: string;
  language?: string | null;
  format?: string | null;
};

export type Show = {
  id: number;
  movie_id: number;
  screen_id: number;
  start_time: string;
  price: string;
  language?: string | null;
  format?: string | null;
  pricing: ShowPriceItem[];
};

export type ShowSeat = {
  id: number;
  seat_id: number;
  row: string;
  number: number;
  seat_type: string;
  status: "AVAILABLE" | "HELD" | "BOOKED";
  price: string;
};

export type Theatre = { id: number; name: string; city: string };

export type Hold = {
  show_seat_ids: number[];
  held_until: string;
};

export type Checkout = {
  booking_id: number;
  order_id: string;
  amount: string;
  currency: string;
  razorpay_key_id: string;
  status: string;
};

export type Booking = {
  id: number;
  user_id: number;
  show_id: number;
  total_amount: string;
  status: string;
  hold_expires_at?: string | null;
};
