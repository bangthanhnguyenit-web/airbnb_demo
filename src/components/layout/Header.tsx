import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  Compass,
  Heart,
  Home,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { logout, updateStoredUser } from '../../store/authSlice';
import { parseHostStatusFromRole, syncMyHostProfileFromServer } from '../../utils/hostSync';
import { HOST_PROFILES_CHANGED_EVENT, storage } from '../../utils/storage';
import { CurrencySwitch } from '../common/CurrencySwitch';
import { AirbnbMark } from '../common/AirbnbMark';
import { LogoutConfirmModal } from '../common/LogoutConfirmModal';
import { SearchBar } from './SearchBar';

interface HeaderProps {
  showSearchBar?: boolean;
}

export function Header({ showSearchBar = true }: HeaderProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state) => state.auth);
  const wishlistCount = useAppSelector((state) => state.wishlist.roomIds.length);

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [hostStatus, setHostStatus] = useState(
    () => storage.getHostProfile(user?.id)?.status || parseHostStatusFromRole(user?.role),
  );
  const menuRef = useRef<HTMLDivElement>(null);
  const userRef = useRef(user);
  userRef.current = user;

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isApprovedHost = Boolean(!isAdmin && hostStatus === 'approved');
  const isPendingHost = Boolean(!isAdmin && hostStatus === 'pending');

  const hostButtonLabel = isApprovedHost
    ? 'Quản lý nhà & dịch vụ'
    : isPendingHost
      ? 'Host (Chờ duyệt)'
      : 'Trở thành host';
  const hostButtonRoute = isApprovedHost ? ROUTES.HOSTING : ROUTES.BECOME_HOST;

  useEffect(() => {
    const syncLocalStatus = () => {
      const current = userRef.current;
      setHostStatus(
        storage.getHostProfile(current?.id)?.status || parseHostStatusFromRole(current?.role),
      );
    };

    syncLocalStatus();
    const current = userRef.current;
    if (current && current.role?.toUpperCase() !== 'ADMIN') {
      void syncMyHostProfileFromServer(current).then(({ hostProfile, updatedUser }) => {
        if (hostProfile) setHostStatus(hostProfile.status);
        if (updatedUser) dispatch(updateStoredUser(updatedUser));
      });
    }

    window.addEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocalStatus);
    window.addEventListener('storage', syncLocalStatus);
    return () => {
      window.removeEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocalStatus);
      window.removeEventListener('storage', syncLocalStatus);
    };
  }, [user?.id, user?.role, dispatch]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleConfirmLogout = () => {
    dispatch(logout());
    setLogoutModalOpen(false);
    toast.success('Đã đăng xuất tài khoản thành công');
    navigate(ROUTES.HOME);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-[#FAFAFA]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 pb-2.5 pt-3.5 sm:px-8 lg:px-12">
        {/* Brand Logo */}
        <Link to={ROUTES.HOME} className="flex items-center gap-1.5 text-[#FF385C]">
          <AirbnbMark className="h-8 w-8" />
          <span className="text-[22px] font-extrabold tracking-tight">airbnb</span>
        </Link>

        {/* Center Category Tabs */}
        <nav className="hidden items-center gap-7 md:flex">
          <NavLink
            to={ROUTES.HOME}
            end
            className={({ isActive }) =>
              `relative flex items-center gap-2 pb-2 text-sm font-semibold transition ${
                isActive
                  ? 'text-neutral-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:rounded-full after:bg-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`
            }
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-50 text-[#FF385C]">
              <Home className="h-4 w-4" />
            </span>
            Nơi lưu trú
          </NavLink>

          <NavLink
            to={ROUTES.EXPERIENCES}
            className={({ isActive }) =>
              `relative flex items-center gap-2 pb-2 text-sm font-semibold transition ${
                isActive
                  ? 'text-neutral-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:rounded-full after:bg-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`
            }
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Compass className="h-4 w-4" />
            </span>
            Trải nghiệm
            <span className="rounded-full bg-[#3B4C6B] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
              Mới
            </span>
          </NavLink>

          <NavLink
            to={ROUTES.SERVICES}
            className={({ isActive }) =>
              `relative flex items-center gap-2 pb-2 text-sm font-semibold transition ${
                isActive
                  ? 'text-neutral-950 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:rounded-full after:bg-neutral-950'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`
            }
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Bell className="h-4 w-4" />
            </span>
            Dịch vụ
            <span className="rounded-full bg-[#3B4C6B] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
              Mới
            </span>
          </NavLink>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {!isAdmin && (
            <Link
              to={hostButtonRoute}
              className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-200/60 sm:inline-block"
            >
              {hostButtonLabel}
            </Link>
          )}

          <Link
            to={ROUTES.WISHLIST}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-neutral-200/60 text-neutral-800 transition hover:bg-neutral-200"
            aria-label="Danh sách yêu thích"
            title="Danh sách yêu thích"
          >
            <Heart className="h-4 w-4" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF385C] px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Link>

          <CurrencySwitch />

          {/* Profile / Hamburger Pill */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1.5 pl-3 pr-1.5 shadow-xs transition hover:shadow-md"
              aria-label="Menu tài khoản"
            >
              <Menu className="h-4 w-4 text-neutral-700" />
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-xs font-bold text-white">
                  {user?.name ? user.name.charAt(0).toUpperCase() : <UserIcon className="h-4 w-4" />}
                </div>
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-neutral-200 bg-white py-2 shadow-xl">
                {user ? (
                  <>
                    <div className="border-b border-neutral-100 px-4 py-2.5">
                      <p className="truncate text-sm font-bold text-neutral-900">{user.name}</p>
                      <p className="truncate text-xs text-neutral-500">{user.email}</p>
                    </div>
                    <Link
                      to={ROUTES.PROFILE}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      <Briefcase className="h-4 w-4" />
                      Chuyến đi & Hồ sơ cá nhân
                    </Link>
                    <Link
                      to={ROUTES.WISHLIST}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      <Heart className="h-4 w-4" />
                      Danh sách yêu thích ({wishlistCount})
                    </Link>
                    {!isAdmin && (
                      <Link
                        to={hostButtonRoute}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        <Sparkles className="h-4 w-4" />
                        {isApprovedHost
                          ? 'Bảng điều khiển Host'
                          : isPendingHost
                            ? 'Hồ sơ Host (Chờ duyệt)'
                            : 'Đăng ký trở thành Host'}
                      </Link>
                    )}
                    <div className="my-1 border-t border-neutral-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setLogoutModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to={ROUTES.LOGIN}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50"
                    >
                      <LogIn className="h-4 w-4" />
                      Đăng nhập
                    </Link>
                    <Link
                      to={ROUTES.REGISTER}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      <UserPlus className="h-4 w-4" />
                      Đăng ký tài khoản
                    </Link>
                    <div className="my-1 border-t border-neutral-100" />
                    {!isAdmin && (
                      <Link
                        to={hostButtonRoute}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                      >
                        <Sparkles className="h-4 w-4" />
                        {isApprovedHost
                          ? 'Bảng điều khiển Host'
                          : isPendingHost
                            ? 'Hồ sơ Host (Chờ duyệt)'
                            : 'Đăng ký trở thành Host'}
                      </Link>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showSearchBar && (
        <div className="px-4 pb-4 pt-1 sm:px-8 lg:px-12">
          <SearchBar />
        </div>
      )}

      <LogoutConfirmModal
        open={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </header>
  );
}
