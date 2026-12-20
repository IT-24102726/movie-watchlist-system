import { Bookmark, CheckCircle2, PlayCircle } from 'lucide-react';
import { MOVIE_STATUS } from '../../constants/movieFields';

const STATUS_CONFIG = {
  [MOVIE_STATUS.PLANNED]: {
    label: 'Planned',
    icon: Bookmark,
    classes: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
  },
  [MOVIE_STATUS.WATCHING]: {
    label: 'Watching',
    icon: PlayCircle,
    classes: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  },
  [MOVIE_STATUS.WATCHED]: {
    label: 'Watched',
    icon: CheckCircle2,
    classes: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  },
};

/**
 * Displays a clean pill badge with icon for PLANNED, WATCHING, or WATCHED status.
 */
export default function StatusBadge({ status, className = '' }) {
  const config =
    STATUS_CONFIG[status] || STATUS_CONFIG[MOVIE_STATUS.PLANNED];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${config.classes} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
