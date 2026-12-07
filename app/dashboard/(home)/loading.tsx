// Shown instantly while the events list loads, so navigation feels like an app instead of a blank wait.
// Scoped to this route group on purpose: a loading boundary around the event pages stops
// Server Action redirects (e.g. Edit → Save) from completing in Next 15.
export default function DashboardLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-48 rounded-lg bg-slate-200" />
      <div className="mt-3 h-4 w-72 max-w-full rounded bg-slate-200/70" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded-2xl border border-slate-100 bg-white" />
        ))}
      </div>
    </div>
  );
}
