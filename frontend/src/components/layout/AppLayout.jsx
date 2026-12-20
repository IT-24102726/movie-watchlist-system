import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import AddEditMovieModal from '../movies/AddEditMovieModal';
import AiAssistantDrawer from '../ui/AiAssistantDrawer';
import { getPageTitle } from '../../constants/navigation';

/**
 * Persistent application shell wrapping all routes with Sidebar, Header,
 * global Add/Edit Movie modal state, and NextReel Concierge drawer.
 */
export default function AppLayout() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isConciergeOpen, setIsConciergeOpen] = useState(false);
  const [modalState, setModalState] = useState({
    isOpen: false,
    movie: null,
  });
  const [refreshToken, setRefreshToken] = useState(0);

  const pageTitle = getPageTitle(location.pathname);

  useEffect(() => {
    function handleGlobalShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsConciergeOpen((prev) => !prev);
      }
    }

    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  const openAddModal = useCallback((movie = null) => {
    setModalState({ isOpen: true, movie });
  }, []);

  const closeAddModal = useCallback(() => {
    setModalState({ isOpen: false, movie: null });
  }, []);

  const handleMovieSaved = useCallback(() => {
    setRefreshToken((prev) => prev + 1);
    window.dispatchEvent(new CustomEvent('movies:updated'));
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-canvas text-main">
      <Sidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        <Header
          title={pageTitle}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenAddModal={() => openAddModal(null)}
          onToggleConcierge={() => setIsConciergeOpen((prev) => !prev)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ openAddModal, refreshToken }} />
          </div>
        </main>
      </div>

      <AddEditMovieModal
        isOpen={modalState.isOpen}
        onClose={closeAddModal}
        movie={modalState.movie}
        onSuccess={handleMovieSaved}
      />

      <AiAssistantDrawer
        isOpen={isConciergeOpen}
        onClose={() => setIsConciergeOpen(false)}
        onDataUpdated={handleMovieSaved}
      />
    </div>
  );
}
