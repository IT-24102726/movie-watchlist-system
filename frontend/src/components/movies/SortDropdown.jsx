export const SORT_OPTIONS = [
  { value: 'newestAdded', label: 'Newest Added' },
  { value: 'highestRated', label: 'Highest Rated' },
  { value: 'releaseYear', label: 'Release Year (Newest)' },
  { value: 'titleAsc', label: 'Title (A–Z)' },
];

/**
 * Reusable dark-themed sort selector styled identically to AllMoviesPage filter dropdowns.
 * @param {{ sortBy: string, onSortChange: (value: string) => void, className?: string }} props
 */
export default function SortDropdown({
  sortBy = 'newestAdded',
  onSortChange,
  className = '',
}) {
  return (
    <select
      value={sortBy}
      onChange={(event) => onSortChange?.(event.target.value)}
      aria-label="Sort movies"
      className={`rounded-lg border border-white/10 bg-surface px-3 py-2 text-sm text-[#F9FAFB] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${className}`}
    >
      {SORT_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
