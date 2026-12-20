/**
 * Generic pulsing skeleton primitive for loading states.
 */
export function Skeleton({ className = 'h-4 w-full' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-white/10 ${className}`}
    />
  );
}

/**
 * Placeholder skeleton matching the vertical MovieCard layout.
 */
export function MovieCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-surface">
      <Skeleton className="aspect-[2/3] w-full rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="border-t border-white/10 pt-3">
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/**
 * Responsive grid of MovieCardSkeleton placeholders.
 */
export function MovieGridSkeleton({ count = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }, (_, idx) => (
        <MovieCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export default Skeleton;
