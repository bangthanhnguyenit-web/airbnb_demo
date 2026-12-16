import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BackToTopButton } from '../components/common/BackToTopButton';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { fetchAllLocations } from '../store/locationSlice';

export function MainLayout() {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const locations = useAppSelector((state) => state.location.locations);

  useEffect(() => {
    if (locations.length === 0) {
      void dispatch(fetchAllLocations());
    }
  }, [dispatch, locations.length]);

  const showSearchBar =
    pathname === ROUTES.HOME ||
    pathname === ROUTES.ROOMS ||
    pathname.startsWith(`${ROUTES.ROOMS}/`);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white">
      <Header showSearchBar={showSearchBar} />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
      <Footer />
      <BackToTopButton />
    </div>
  );
}
