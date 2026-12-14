import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  Compass,
  Globe,
  Heart,
  Home,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { logout } from '../../store/authSlice';
import { storage } from '../../utils/storage';
import { CurrencyModal } from '../common/CurrencyModal';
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
  const currency = useAppSelector((state) => state.currency.code);

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const hostProfile = storage.getHostProfile(user?.id);
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isApprovedHost = Boolean(!isAdmin && hostProfile?.status === 'approved');
  const isPendingHost = Boolean(!isAdmin && hostProfile?.status === 'pending');

  const hostButtonLabel = isApprovedHost
    ? 'Đăng bài / Quản lý phòng'
    : isPendingHost
      ? 'Host (Chờ duyệt)'
      : 'Trở thành host';
  const hostButtonRoute = isApprovedHost ? ROUTES.HOSTING : ROUTES.BECOME_HOST;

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
          <svg viewBox="0 0 32 32" className="h-8 w-8 fill-current" aria-hidden="true">
            <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.267 3.42-6.414 3.615l-.28.019-.267.006C5.377 31 2.5 28.584 2.5 24.522l.005-.469c.026-.928.23-1.768.83-3.244l.216-.524c.966-2.298 6.083-12.989 7.707-16.034C12.537 1.963 13.992 1 16 1zm0 2c-1.239 0-2.053.539-2.987 2.21l-.523 1.008c-1.926 3.776-6.06 12.43-7.031 14.692l-.345.836c-.427 1.071-.573 1.655-.605 2.24l-.009.33v.206c0 2.938 2.023 4.478 4.357 4.478 1.67 0 3.443-1.08 5.21-2.997l.241-.269L16 23.828l1.692 1.906c1.825 2.008 3.658 3.166 5.451 3.26l.225.006c2.334 0 4.357-1.54 4.357-4.478l-.008-.395c-.04-.717-.199-1.34-.651-2.467l-.206-.505c-.971-2.262-5.105-10.916-7.03-14.692l-.524-1.008C18.053 3.539 17.239 3 16 3zm0 11.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" />
          </svg>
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
          {isAdmin ? (
            <Link
              to={ROUTES.ADMIN}
              className="hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-200/60 sm:inline-flex"
            >
              <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
              Quản trị
            </Link>
          ) : (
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

          <button
            type="button"
            onClick={() => setCurrencyModalOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-neutral-200/60 px-3 text-xs font-bold text-neutral-800 transition hover:bg-neutral-200"
            title="Chọn ngôn ngữ và tiền tệ"
            aria-label="Chọn ngôn ngữ và tiền tệ"
          >
            <Globe className="h-4 w-4" />
            <span className="hidden sm:inline">{currency}</span>
          </button>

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
                    {user.role?.toUpperCase() === 'ADMIN' && (
                      <Link
                        to={ROUTES.ADMIN}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#FF385C] hover:bg-rose-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Trang quản trị Admin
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
                    <Link
                      to={ROUTES.ADMIN_LOGIN}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
                      Đăng nhập / Đăng ký Admin
                    </Link>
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

      <CurrencyModal open={currencyModalOpen} onClose={() => setCurrencyModalOpen(false)} />
    </header>
  );
}
