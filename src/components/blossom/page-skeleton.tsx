/** Shown instantly while a signed-in page streams in. */
export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="skeleton-shimmer h-4 w-28 rounded-full" />
        <div className="skeleton-shimmer h-9 w-72 max-w-full rounded-xl" />
        <div className="skeleton-shimmer h-4 w-96 max-w-full rounded-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl bg-white p-5 ring-1 ring-black/5">
            <div className="flex justify-between">
              <div className="skeleton-shimmer h-3 w-24 rounded-full" />
              <div className="skeleton-shimmer size-9 rounded-xl" />
            </div>
            <div className="skeleton-shimmer mt-4 h-8 w-28 rounded-lg" />
            <div className="skeleton-shimmer mt-3 h-3 w-36 rounded-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-black/5">
            <div className="skeleton-shimmer h-5 w-40 rounded-full" />
            {[0, 1, 2, 3].map((j) => (
              <div key={j} className="flex items-center gap-3">
                <div className="skeleton-shimmer size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton-shimmer h-3 w-1/2 rounded-full" />
                  <div className="skeleton-shimmer h-3 w-1/3 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
