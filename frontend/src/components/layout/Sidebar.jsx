import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { Film, X } from 'lucide-react';
import { NAV_ITEMS } from '../../constants/navigation';

/**
 * Fixed 240px left sidebar on desktop and collapsible slide-out drawer on mobile/tablet.
 */
export default function Sidebar({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm transition-opacity duration-200 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-white/10 bg-surface transition-transform duration-200 ease-out lg:z-30 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          <NavLink
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-main shadow-sm">
              <Film className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-lg font-extrabold tracking-tight">
              <span className="text-[#F9FAFB]">Next</span>
              <span className="text-[#E50914]">Reel</span>
            </span>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-all duration-200 hover:bg-white/10 hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map(({ label, path, icon: Icon, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                  isActive
                    ? 'bg-primary/15 text-main'
                    : 'text-slate-400 hover:bg-white/5 hover:text-main'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full transition-all duration-200 ${
                      isActive ? 'bg-primary' : 'bg-transparent'
                    }`}
                  />
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                      isActive
                        ? 'text-primary'
                        : 'text-slate-400 group-hover:text-main'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-4 py-4">
          <p className="text-xs font-semibold text-main">Personal Cinema Log</p>
          <p className="mt-0.5 text-xs text-slate-400">
            Watchlist &amp; Review Manager
          </p>
        </div>
      </aside>
    </>
  );
}
