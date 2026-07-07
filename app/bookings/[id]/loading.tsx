// Instant loading UI so the user sees feedback the moment the seat-map
// redirects here — Next dev-mode compile of this route can take several
// seconds on first visit and otherwise leaves the previous page visible.
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      <div className="text-lg font-semibold">Verifying payment…</div>
      <div className="text-sm text-muted-foreground">
        Please don&apos;t close this page.
      </div>
    </div>
  );
}
