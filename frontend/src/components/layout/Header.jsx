import { Menu, Plus, Sparkles } from 'lucide-react';
import Button from '../ui/Button';

/**
 * Sticky top header displaying the mobile drawer toggle, dynamic page title,
 * "Ask AI" Concierge trigger, and persistent "+ Add movie" primary CTA.
 */
export default function Header({
  title,
  onOpenMobileMenu,
  onOpenAddModal,
  onToggleConcierge,
}) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-white/10 bg-[#101827]/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-surface/80 p-2 text-slate-400 transition-all duration-200 hover:bg-white/10 hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="truncate text-lg font-semibold tracking-tight text-main sm:text-xl">
          {title}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleConcierge}
          aria-label="Toggle NextReel Concierge AI assistant"
          className="inline-flex items-center gap-2 rounded-lg border border-[#E50914]/40 bg-[#243044] px-3 py-2 text-sm font-medium text-[#F9FAFB] transition-all duration-200 hover:bg-[#2d3b52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
        >
          <Sparkles className="h-4 w-4 text-[#E50914]" aria-hidden="true" />
          <span>Ask AI</span>
        </button>

        <Button
          variant="primary"
          size="md"
          onClick={onOpenAddModal}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add movie</span>
        </Button>
      </div>
    </header>
  );
}
