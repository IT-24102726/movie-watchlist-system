import { AlertCircle, Trash2 } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { safeText } from '../../utils/formatters';

/**
 * Confirmation modal for permanently deleting a movie entry.
 */
export default function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  movie = null,
  movieTitle,
  isDeleting = false,
  error = '',
}) {
  const displayTitle = safeText(
    movieTitle ?? movie?.title,
    'this movie'
  );

  function handleClose() {
    if (isDeleting) return;
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Delete movie"
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/20 text-primary">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-main">
              Are you sure you want to delete{' '}
              <span className="font-bold text-main">
                &ldquo;{displayTitle}&rdquo;
              </span>
              ?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              This action cannot be undone. Your rating, review, and watchlist
              metadata for this title will be permanently removed.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-primary/50 bg-primary/15 px-3.5 py-2.5 text-xs text-main"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            isLoading={isDeleting}
            aria-label={`Confirm delete ${displayTitle}`}
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
