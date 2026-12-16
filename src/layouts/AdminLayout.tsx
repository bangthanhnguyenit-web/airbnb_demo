import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BedDouble,
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BackToTopButton } from '../components/common/BackToTopButton';
import { CurrencySwitch } from '../components/common/CurrencySwitch';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { logout } from '../store/authSlice';
import { syncAllHostProfilesFromServer } from '../utils/hostSync';
import { HOST_PROFILES_CHANGED_EVENT, storage } from '../utils/storage';

const ADMIN_NAV_GROUPS = [
  {
    title: 'Hệ thống',
    items: [{ to: ROUTES.ADMIN, label: 'Tổng quan', icon: LayoutDashboard, end: true }],
  },
  {
    title: 'Tài khoản & Đối tác',
    items: [
      { to: ROUTES.ADMIN_USERS, label: 'Quản lý Khách hàng', icon: Users, end: false },
      { to: ROUTES.ADMIN_HOSTS, label: 'Quản lý Host', icon: UserCheck, end: false },
      { to: ROUTES.ADMIN_ADMINS, label: 'Quản lý Admin', icon: ShieldCheck, end: false },
    ],
  },
  {
    title: 'Kinh doanh lưu trú',
    items: [
      { to: ROUTES.ADMIN_LOCATIONS, label: 'Quản lý vị trí', icon: MapPin, end: false },
      { to: ROUTES.ADMIN_ROOMS, label: 'Quản lý phòng', icon: BedDouble, end: false },
      { to: ROUTES.ADMIN_BOOKINGS, label: 'Quản lý đặt phòng', icon: CalendarCheck2, end: false },
    ],
  },
];

export function AdminLayout() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [pendingHostsCount, setPendingHostsCount] = useState(
    () => storage.getAllHostProfiles().filter((p) => p.status === 'pending').length,
  );

  useEffect(() => {
    const syncLocal = () => {
      setPendingHostsCount(
        storage.getAllHostProfiles().filter((p) => p.status === 'pending').length,
      );
    };
    const syncServer = () => {
      void syncAllHostProfilesFromServer(false).then((list) => {
        setPendingHostsCount(list.filter((p) => p.status === 'pending').length);
      });
    };

    syncServer();
    window.addEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocal);
    window.addEventListener('storage', syncLocal);
    window.addEventListener('focus', syncServer);
    return () => {
      window.removeEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocal);
      window.removeEventListener('storage', syncLocal);
      window.removeEventListener('focus', syncServer);
    };
  }, []);

  const handleConfirmLogout = () => {
    dispatch(logout());
    setLogoutModalOpen(false);
    toast.success('Đã đăng xuất tài khoản thành công');
    navigate(ROUTES.ADMIN_LOGIN);
  };

  return (
    <div className="flex min-h-screen bg-neutral-100">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-neutral-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <Link to={ROUTES.HOME} className="flex items-center gap-2 text-rose-600">
            <span className="text-lg font-extrabold tracking-tight">airbnb admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-4">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isHostNav = item.to === ROUTES.ADMIN_HOSTS;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        isActive
                          ? 'bg-rose-50 text-rose-600'
                          : 'text-neutral-700 hover:bg-neutral-100'
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {isHostNav && pendingHostsCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                        {pendingHostsCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="space-y-2 border-t border-neutral-200 p-4">
          <Link
            to={ROUTES.HOME}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Về trang chủ
          </Link>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-neutral-200 p-2 text-neutral-700 lg:hidden"
            aria-label="Mở menu quản trị"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-sm font-medium text-neutral-500">
            Hệ thống quản lý dữ liệu Airbnb CyberSoft
          </div>
          <div className="flex items-center gap-3">
            <CurrencySwitch compact />
            <span className="hidden text-sm font-semibold text-neutral-800 sm:inline">
              {user?.name || 'Admin'}
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">
              {user?.name?.charAt(0).toUpperCase() || 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
      <BackToTopButton />
    </div>
  );
}
