import { serverFetch } from "@/lib/api-server";
import type { ShowSeat, ShowSummary } from "@/lib/types";
import { SeatMap } from "@/components/seat-map";

export default async function ShowPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const showId = Number(id);
  // Fetch seats and the header context in parallel — the user asked for
  // "which movie / theatre am I picking seats for" to be visible on this page.
  const [seats, summary] = await Promise.all([
    serverFetch<ShowSeat[]>(`/shows/${showId}/seats/`),
    serverFetch<ShowSummary>(`/shows/${showId}/summary`).catch(() => null),
  ]);
  const when = summary
    ? new Date(summary.start_time).toLocaleString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  return (
    <div className="space-y-4">
      {summary && (
        <div className="rounded border p-4">
          <h1 className="text-xl font-semibold">{summary.movie_title}</h1>
          <div className="text-sm text-muted-foreground">
            {summary.theatre_name}, {summary.theatre_city} · {summary.screen_name}
          </div>
          <div className="text-sm text-muted-foreground">
            {when}
            {summary.language ? ` · ${summary.language}` : ""}
            {summary.format ? ` · ${summary.format}` : ""}
          </div>
        </div>
      )}
      <h2 className="text-lg font-semibold">Select your seats</h2>
      <SeatMap showId={showId} initialSeats={seats} />
    </div>
  );
}
