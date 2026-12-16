import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { ROUTES } from '../constants/routes';
import { AdminLayout } from '../layouts/AdminLayout';
import { MainLayout } from '../layouts/MainLayout';
import { AuthPage } from '../pages/AuthPage';
import { BecomeHostPage } from '../pages/BecomeHostPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ExperiencesPage } from '../pages/ExperiencesPage';
import { HomePage } from '../pages/HomePage';
import { HostingDashboardPage } from '../pages/HostingDashboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RoomDetailPage } from '../pages/RoomDetailPage';
import { RoomListPage } from '../pages/RoomListPage';
import { RoomReviewsPage } from '../pages/RoomReviewsPage';
import { ServicesPage } from '../pages/ServicesPage';
import { WishlistPage } from '../pages/WishlistPage';
import { AdminBookingsPage } from '../pages/admin/AdminBookingsPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminHostsPage } from '../pages/admin/AdminHostsPage';
import { AdminLocationsPage } from '../pages/admin/AdminLocationsPage';
import { AdminManagersPage } from '../pages/admin/AdminManagersPage';
import { AdminRoomsPage } from '../pages/admin/AdminRoomsPage';
import { AdminUsersPage } from '../pages/admin/AdminUsersPage';

export function AppRouter() {
  return (
    <Routes>
      {/* Standalone Auth Pages */}
      <Route path={ROUTES.LOGIN} element={<AuthPage initialMode="login" audience="user" />} />
      <Route
        path={ROUTES.REGISTER}
        element={<AuthPage initialMode="register" audience="user" />}
      />
      <Route
        path={ROUTES.ADMIN_LOGIN}
        element={<AuthPage initialMode="login" audience="admin" />}
      />
      <Route
        path={ROUTES.ADMIN_REGISTER}
        element={<AuthPage initialMode="register" audience="admin" />}
      />

      {/* Standalone Host Onboarding Page (no shared MainLayout Header/Footer) */}
      <Route path={ROUTES.BECOME_HOST} element={<BecomeHostPage />} />

      <Route element={<MainLayout />}>
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.ROOMS} element={<RoomListPage />} />
        <Route path={ROUTES.ROOMS_BY_LOCATION} element={<RoomListPage />} />
        <Route path={ROUTES.ROOM_DETAIL} element={<RoomDetailPage />} />
        <Route path={ROUTES.ROOM_REVIEWS} element={<RoomReviewsPage />} />
        <Route path={ROUTES.WISHLIST} element={<WishlistPage />} />
        <Route path={ROUTES.EXPERIENCES} element={<ExperiencesPage />} />
        <Route path={ROUTES.SERVICES} element={<ServicesPage />} />
        <Route
          path={ROUTES.HOSTING}
          element={
            <ProtectedRoute>
              <HostingDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.CHECKOUT}
          element={
            <ProtectedRoute>
              <CheckoutPage />
            </ProtectedRoute>
          }
        />
        <Route
          path={ROUTES.PROFILE}
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route
        path={ROUTES.ADMIN}
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="hosts" element={<AdminHostsPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="admins" element={<AdminManagersPage />} />
        <Route path="locations" element={<AdminLocationsPage />} />
        <Route path="rooms" element={<AdminRoomsPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
      </Route>
    </Routes>
  );
}
