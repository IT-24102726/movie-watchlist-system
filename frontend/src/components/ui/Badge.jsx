const VARIANT_CLASSES = {
  neutral: 'border-white/10 bg-canvas text-slate-400',
  primary: 'border-primary/40 bg-primary/15 text-main',
  rating: 'border-rating/30 bg-rating/10 text-rating',
  success: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  info: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
  warning: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
};

/**
 * Compact pill badge primitive for statuses, genres, and metadata tags.
 */
export default function Badge({
  variant = 'neutral',
  className = '',
  children,
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClass} ${className}`}
    >
      {children}
    </span>
  );
}
