import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

/**
 * Reusable inline error alert banner with optional retry action.
 */
export default function ErrorBanner({
  title = 'Unable to load data',
  message,
  onRetry,
  className = '',
}) {
  if (!message) {
    return null;
  }

  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-semibold text-main">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
            {message}
          </p>
        </div>
      </div>

      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="shrink-0 self-start sm:self-center"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}
