import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Film,
  Plus,
  Star,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getStatistics } from '../api/movies';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Skeleton from '../components/ui/Skeleton';
import { MOVIE_STATUS } from '../constants/movieFields';
import { formatWatchTime } from '../utils/formatters';

const GENRE_COLORS = [
  '#E50914',
  '#FACC15',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#FB923C',
  '#94A3B8',
];

function unwrapStats(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.statistics && typeof payload.statistics === 'object') {
    return payload.statistics;
  }
  if (payload.data && typeof payload.data === 'object') {
    return payload.data;
  }
  return payload;
}

function normalizeGenreData(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        name: String(item.genre || item.name || item.label || 'Other'),
        count: Number(item.count ?? item.value ?? 0),
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw)
      .map(([name, count]) => ({
        name,
        count: Number(count || 0),
      }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);
  }
  return [];
}

function normalizeMonthlyData(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map((item) => ({
      month: String(item.month || item.label || item.date || ''),
      count: Number(item.count ?? item.watched ?? item.value ?? 0),
    }));
  }
  if (typeof raw === 'object') {
    return Object.entries(raw).map(([month, count]) => ({
      month,
      count: Number(count || 0),
    }));
  }
  return [];
}

function ChartTooltip({ active, payload, label, unit = 'movies' }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0];
  const title = label || item.name || item.payload?.name || '';
  const value = item.value ?? 0;

  return (
    <div
      style={{
        backgroundColor: '#243044',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        color: '#F9FAFB',
      }}
      className="rounded-lg px-3 py-2 text-xs shadow-xl"
    >
      {title && <p className="font-semibold text-main">{title}</p>}
      <p className="mt-0.5 text-slate-300">
        {value} {value === 1 ? unit.replace(/s$/, '') : unit}
      </p>
    </div>
  );
}

export default function StatisticsPage() {
  const { openAddModal, refreshToken } = useOutletContext();

  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatistics = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');

    try {
      const result = await getStatistics({ signal });
      setStats(unwrapStats(result));
    } catch (err) {
      if (err?.code === 'ABORTED') return;
      setError(err?.message || 'Unable to load statistics from the local API.');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadStatistics(controller.signal);
    return () => controller.abort();
  }, [loadStatistics, refreshToken]);

  const parsed = useMemo(() => {
    const s = stats || {};
    const statusSource = s.statusBreakdown || s.byStatus || s.statusCounts || {};

    const plannedCount = Number(
      statusSource[MOVIE_STATUS.PLANNED] ??
        statusSource.planned ??
        s.plannedCount ??
        0
    );
    const watchingCount = Number(
      statusSource[MOVIE_STATUS.WATCHING] ??
        statusSource.watching ??
        s.watchingCount ??
        0
    );
    const watchedCount = Number(
      s.watchedCount ??
        s.moviesWatched ??
        statusSource[MOVIE_STATUS.WATCHED] ??
        statusSource.watched ??
        0
    );

    const totalMovies = Number(
      s.totalMovies ?? plannedCount + watchingCount + watchedCount
    );

    const rawAvg = s.averageRating;
    const averageRating =
      rawAvg !== null &&
      rawAvg !== undefined &&
      Number.isFinite(Number(rawAvg)) &&
      Number(rawAvg) > 0
        ? Number(rawAvg).toFixed(1)
        : null;

    const totalWatchTime = formatWatchTime(
      s.totalWatchTimeMinutes ?? s.totalWatchTime ?? s.totalDuration ?? 0
    );

    const genreData = normalizeGenreData(
      s.genreDistribution || s.genres || s.byGenre
    );
    const monthlyData = normalizeMonthlyData(
      s.monthlyActivity ||
        s.viewingActivity ||
        s.monthlyWatched ||
        s.watchedByMonth ||
        s.activity
    );

    return {
      totalMovies,
      watchedCount,
      plannedCount,
      watchingCount,
      averageRating,
      totalWatchTime,
      genreData,
      monthlyData,
    };
  }, [stats]);

  const kpiCards = [
    {
      label: 'Total Movies',
      value: parsed.totalMovies,
      icon: Film,
      accent: 'text-main',
    },
    {
      label: 'Movies Watched',
      value: parsed.watchedCount,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Average Rating',
      value: parsed.averageRating ? `${parsed.averageRating} / 10` : '—',
      icon: Star,
      accent: 'text-rating',
      isRating: true,
    },
    {
      label: 'Total Watch Time',
      value: parsed.totalWatchTime,
      icon: Clock,
      accent: 'text-sky-400',
    },
  ];

  const statusTotal =
    parsed.plannedCount + parsed.watchingCount + parsed.watchedCount;

  const statusSegments = [
    {
      key: MOVIE_STATUS.PLANNED,
      label: 'Planned',
      count: parsed.plannedCount,
      barColor: 'bg-sky-400',
      dotColor: 'bg-sky-400',
    },
    {
      key: MOVIE_STATUS.WATCHING,
      label: 'Watching',
      count: parsed.watchingCount,
      barColor: 'bg-amber-400',
      dotColor: 'bg-amber-400',
    },
    {
      key: MOVIE_STATUS.WATCHED,
      label: 'Watched',
      count: parsed.watchedCount,
      barColor: 'bg-emerald-400',
      dotColor: 'bg-emerald-400',
    },
  ];

  const hasChartData =
    parsed.genreData.length > 0 ||
    parsed.monthlyData.length > 0 ||
    parsed.totalMovies > 0;

  return (
    <div className="space-y-6">
      {error && (
        <ErrorBanner
          title="Unable to load statistics"
          message={error}
          onRetry={() => loadStatistics()}
        />
      )}

      {/* Top KPI Summary Row */}
      <section aria-label="Key viewing statistics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-white/10 bg-surface p-5 transition-all duration-200 hover:border-white/20"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {card.label}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${card.accent} ${
                      card.isRating ? 'fill-rating' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
                {isLoading ? (
                  <Skeleton className="mt-3 h-8 w-28" />
                ) : (
                  <p
                    className={`mt-2 text-2xl font-bold tracking-tight ${
                      card.isRating ? 'text-rating' : 'text-main'
                    }`}
                  >
                    {card.value}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-surface p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-6 h-64 w-full rounded-xl" />
          </div>
          <div className="rounded-2xl border border-white/10 bg-surface p-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-6 h-64 w-full rounded-xl" />
          </div>
        </div>
      ) : !hasChartData ? (
        <EmptyState
          icon={BarChart3}
          title="No viewing statistics available yet"
          description="Add movies and mark titles as Watched with ratings and durations to unlock your genre breakdown and monthly viewing trends."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/movies"
                className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-canvas px-4 py-2 text-sm font-semibold text-main transition-all duration-200 hover:border-white/20 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                Go to All Movies
              </Link>
              <Button variant="primary" onClick={() => openAddModal(null)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add movie</span>
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* Status Breakdown Visual Split */}
          <section className="rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-main">
                Status Breakdown
              </h2>
              <span className="text-xs text-slate-400">
                {statusTotal} {statusTotal === 1 ? 'title' : 'titles'} tracked
              </span>
            </div>

            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-canvas">
              {statusTotal > 0 ? (
                statusSegments.map((seg) => {
                  const pct = (seg.count / statusTotal) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={seg.key}
                      style={{ width: `${pct}%` }}
                      className={`${seg.barColor} transition-all duration-300`}
                      title={`${seg.label}: ${seg.count}`}
                    />
                  );
                })
              ) : (
                <div className="h-full w-full bg-white/5" />
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {statusSegments.map((seg) => {
                const pct =
                  statusTotal > 0
                    ? Math.round((seg.count / statusTotal) * 100)
                    : 0;
                return (
                  <div
                    key={seg.key}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-canvas/60 px-4 py-2.5"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-300">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${seg.dotColor}`}
                        aria-hidden="true"
                      />
                      {seg.label}
                    </span>
                    <span className="text-sm font-semibold text-main">
                      {seg.count}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Genre Distribution Donut Chart */}
            <section className="flex flex-col rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-main">
                  Genre Distribution
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Movie counts across your collection genres
                </p>
              </div>

              {parsed.genreData.length > 0 ? (
                <div className="mt-4 flex flex-1 flex-col items-center gap-4 sm:flex-row">
                  <div className="h-64 w-full min-w-0 sm:w-3/5">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={parsed.genreData}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="54%"
                          outerRadius="82%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {parsed.genreData.map((entry, idx) => (
                            <Cell
                              key={entry.name}
                              fill={GENRE_COLORS[idx % GENRE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip unit="movies" />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <ul className="w-full space-y-2 sm:w-2/5">
                    {parsed.genreData.slice(0, 7).map((entry, idx) => (
                      <li
                        key={entry.name}
                        className="flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2 text-slate-300">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                GENRE_COLORS[idx % GENRE_COLORS.length],
                            }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{entry.name}</span>
                        </span>
                        <span className="font-semibold text-main">
                          {entry.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center py-16 text-center text-sm text-slate-400">
                  No genre metadata recorded yet.
                </div>
              )}
            </section>

            {/* Viewing Activity Over Time Bar Chart */}
            <section className="flex flex-col rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-main">
                  Viewing Activity Over Time
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Movies completed per month based on watchedDate
                </p>
              </div>

              {parsed.monthlyData.length > 0 ? (
                <div className="mt-4 h-64 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={parsed.monthlyData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255, 255, 255, 0.08)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: '#94A3B8', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#94A3B8', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(255, 255, 255, 0.04)' }}
                        content={<ChartTooltip unit="movies watched" />}
                      />
                      <Bar
                        dataKey="count"
                        fill="#E50914"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={44}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex flex-1 items-center justify-center py-16 text-center text-sm text-slate-400">
                  Mark movies as Watched with a watched date to see monthly activity.
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
