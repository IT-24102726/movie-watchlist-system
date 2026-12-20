import {
  LayoutDashboard,
  Film,
  Bookmark,
  CheckCircle2,
  Heart,
  BarChart3,
} from 'lucide-react';

export const NAV_ITEMS = [
  {
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    end: true,
  },
  {
    label: 'All movies',
    path: '/movies',
    icon: Film,
    end: true,
  },
  {
    label: 'Watchlist',
    path: '/watchlist',
    icon: Bookmark,
    end: true,
  },
  {
    label: 'Watched',
    path: '/watched',
    icon: CheckCircle2,
    end: true,
  },
  {
    label: 'Favorites',
    path: '/favorites',
    icon: Heart,
    end: true,
  },
  {
    label: 'Statistics',
    path: '/statistics',
    icon: BarChart3,
    end: true,
  },
];

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/movies': 'All movies',
  '/watchlist': 'Watchlist',
  '/watched': 'Watched',
  '/favorites': 'Favorites',
  '/statistics': 'Statistics',
};

/**
 * Resolves the header page title for the active route pathname.
 * @param {string} pathname
 * @returns {string}
 */
export function getPageTitle(pathname) {
  if (ROUTE_TITLES[pathname]) {
    return ROUTE_TITLES[pathname];
  }

  if (pathname.startsWith('/movies/')) {
    return 'Movie details';
  }

  return 'NextReel';
}
