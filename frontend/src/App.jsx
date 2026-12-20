import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import Skeleton from './components/ui/Skeleton';
import AppLayout from './components/layout/AppLayout';
import DashboardPage from './pages/DashboardPage';
import AllMoviesPage from './pages/AllMoviesPage';
import WatchlistPage from './pages/WatchlistPage';
import WatchedPage from './pages/WatchedPage';
import FavoritesPage from './pages/FavoritesPage';
import MovieDetailsPage from './pages/MovieDetailsPage';
import NotFound from './pages/NotFound';

const StatisticsPage = lazy(() => import('./pages/StatisticsPage'));

function RouteLoader() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/movies" element={<AllMoviesPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/watched" element={<WatchedPage />} />
              <Route path="/favorites" element={<FavoritesPage />} />
              <Route path="/movies/:id" element={<MovieDetailsPage />} />
              <Route
                path="/statistics"
                element={
                  <Suspense fallback={<RouteLoader />}>
                    <StatisticsPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
