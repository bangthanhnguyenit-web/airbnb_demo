import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '../apis/authApi';
import { userApi } from '../apis/userApi';
import { GoogleLogo, GoogleSignInModal } from '../components/auth/GoogleSignInModal';
import { GOOGLE_CLIENT_ID } from '../constants/apiConfig';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { loginUser, logout, registerUser, setAuthSession } from '../store/authSlice';
import type { AuthResponseContent } from '../types/auth';
import { getErrorMessage } from '../utils/format';
import {
  deriveGoogleCredential,
  GoogleOAuthCancelledError,
  loadGoogleIdentityScript,
  requestGoogleUserProfile,
  type GoogleVerifiedProfile,
} from '../utils/googleOAuth';
import { storage } from '../utils/storage';
import {
  validateLoginForm,
  validateRegisterForm,
  type ValidationErrors,
} from '../utils/validation';

type AuthMode = 'login' | 'register';
type AuthAudience = 'user' | 'admin';

interface AuthPageProps {
  initialMode?: AuthMode;
  audience?: AuthAudience;
}

export function AuthPage({ initialMode = 'login', audience = 'user' }: AuthPageProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = useAppSelector((state) => state.auth.user);
  const authLoading = useAppSelector((state) => state.auth.loading);

  const isAdminPortal = audience === 'admin';
  const currentUserIsHost = Boolean(currentUser && storage.getHostProfile(currentUser.id));

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [adminRegisterLoading, setAdminRegisterLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleLinkProfile, setGoogleLinkProfile] = useState<GoogleVerifiedProfile | null>(null);

  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
  });
  const [loginErrors, setLoginErrors] = useState<ValidationErrors>({});

  const [registerForm, setRegisterForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    birthday: '2000-01-01',
    gender: true,
  });
  const [registerErrors, setRegisterErrors] = useState<ValidationErrors>({});

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!isAdminPortal) {
      void loadGoogleIdentityScript().catch(() => {});
    }
  }, [isAdminPortal]);

  const loading = authLoading || adminRegisterLoading;
  const loginRoute = isAdminPortal ? ROUTES.ADMIN_LOGIN : ROUTES.LOGIN;
  const registerRoute = isAdminPortal ? ROUTES.ADMIN_REGISTER : ROUTES.REGISTER;
  const defaultRedirect = isAdminPortal ? ROUTES.ADMIN : ROUTES.HOME;
  const redirectTo = (location.state as { from?: string } | null)?.from || defaultRedirect;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLoginErrors({});
    setRegisterErrors({});
    navigate(nextMode === 'login' ? loginRoute : registerRoute, {
      replace: true,
      state: location.state,
    });
  };

  const handleGoogleSignIn = async () => {
    if (isAdminPortal) return;

    try {
      setGoogleLoading(true);
      const profile = await requestGoogleUserProfile(GOOGLE_CLIENT_ID);
      const derivedPassword = deriveGoogleCredential(profile.email);

      let signedIn: AuthResponseContent | null = null;
      let blockedAdmin = false;

      try {
        const existing = await authApi.signIn({
          email: profile.email,
          password: derivedPassword,
        });
        if (existing.user.role?.toUpperCase() === 'ADMIN') {
          blockedAdmin = true;
        } else {
          signedIn = existing;
        }
      } catch {
        // Account not yet created via Google or uses custom password
      }

      if (blockedAdmin) {
        toast.error('Tài khoản Quản trị viên không được đăng nhập qua cổng Khách hàng.');
        return;
      }

      if (!signedIn) {
        try {
          await authApi.signUp({
            id: 0,
            name: profile.name,
            email: profile.email,
            password: derivedPassword,
            phone: '0900000000',
            birthday: '1998-01-01',
            gender: true,
            role: 'USER',
          });
          signedIn = await authApi.signIn({
            email: profile.email,
            password: derivedPassword,
          });
        } catch {
          setGoogleLinkProfile(profile);
          return;
        }
      }

      if (signedIn.user.role?.toUpperCase() === 'ADMIN') {
        toast.error('Tài khoản Quản trị viên không được đăng nhập qua cổng Khách hàng.');
        return;
      }

      const mergedUser = {
        ...signedIn.user,
        avatar: signedIn.user.avatar || profile.picture || undefined,
      };

      storage.saveGoogleAccount({
        email: profile.email,
        name: mergedUser.name || profile.name,
        avatar: mergedUser.avatar,
        linkedAt: new Date().toISOString(),
      });
      dispatch(setAuthSession({ user: mergedUser, token: signedIn.token }));
      toast.success(`Đã đăng nhập bằng Google (${mergedUser.name})!`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      if (error instanceof GoogleOAuthCancelledError) {
        toast(error.message);
      } else {
        toast.error(getErrorMessage(error, 'Đăng nhập Google thất bại'));
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors = validateLoginForm(loginForm.email, loginForm.password);
    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const result = await dispatch(
      loginUser({ email: loginForm.email.trim(), password: loginForm.password }),
    );
    if (loginUser.fulfilled.match(result)) {
      const signedInUser = result.payload.user;
      const hasHostProfile = Boolean(storage.getHostProfile(signedInUser.id));
      if (isAdminPortal && (signedInUser.role?.toUpperCase() !== 'ADMIN' || hasHostProfile)) {
        dispatch(logout());
        toast.error(
          hasHostProfile
            ? 'Tài khoản Chủ nhà (Host) chỉ được đăng nhà, trải nghiệm và dịch vụ — không được đăng nhập Admin!'
            : 'Tài khoản này không có quyền ADMIN. Vui lòng dùng tài khoản Quản trị!',
        );
        return;
      }
      toast.success(
        isAdminPortal
          ? `Đăng nhập Quản trị viên ${signedInUser.name} thành công!`
          : `Chào mừng ${signedInUser.name} quay trở lại!`,
      );
      navigate(redirectTo, { replace: true });
    } else {
      toast.error(String(result.payload || 'Email hoặc mật khẩu không chính xác'));
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors = validateRegisterForm(registerForm);
    setRegisterErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (isAdminPortal) {
      try {
        setAdminRegisterLoading(true);
        await userApi.create({
          id: 0,
          name: registerForm.name.trim(),
          email: registerForm.email.trim(),
          password: registerForm.password,
          phone: registerForm.phone.trim(),
          birthday: registerForm.birthday,
          gender: registerForm.gender,
          role: 'ADMIN',
        });
        toast.success('Đã tạo tài khoản Quản trị viên (ADMIN)! Vui lòng đăng nhập.');
        setLoginForm({ email: registerForm.email.trim(), password: '' });
        switchMode('login');
      } catch (error) {
        toast.error(getErrorMessage(error, 'Đăng ký tài khoản Admin thất bại'));
      } finally {
        setAdminRegisterLoading(false);
      }
      return;
    }

    const result = await dispatch(
      registerUser({
        id: 0,
        name: registerForm.name.trim(),
        email: registerForm.email.trim(),
        password: registerForm.password,
        phone: registerForm.phone.trim(),
        birthday: registerForm.birthday,
        gender: registerForm.gender,
        role: 'USER',
      }),
    );

    if (registerUser.fulfilled.match(result)) {
      toast.success('Đăng ký thành công! Vui lòng đăng nhập.');
      setLoginForm({ email: registerForm.email.trim(), password: '' });
      switchMode('login');
    } else {
      toast.error(String(result.payload || 'Đăng ký thất bại'));
    }
  };

  const accentBg = isAdminPortal
    ? 'bg-slate-900 hover:bg-slate-800'
    : 'bg-[#FF385C] hover:bg-[#E31C5F]';
  const accentText = isAdminPortal ? 'text-slate-900' : 'text-[#FF385C]';
  const accentFocus = isAdminPortal
    ? 'focus:border-slate-900 focus:ring-slate-200'
    : 'focus:border-[#FF385C] focus:ring-rose-200';

  if (isAdminPortal && currentUserIsHost) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 text-center">
        <div className="max-w-md rounded-3xl border border-neutral-200 bg-white p-8 shadow-xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-[#FF385C]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-neutral-900">
            Tài khoản Host không được phép truy cập Admin
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Chủ nhà (Host) chỉ được phép quản lý nhà cho thuê, trải nghiệm và dịch vụ trên cổng
            dành cho Host.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={ROUTES.HOSTING}
              className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
            >
              Về Trung tâm Chủ nhà
            </Link>
            <Link
              to={ROUTES.HOME}
              className="rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
            >
              Về trang chủ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen flex-col ${
        isAdminPortal ? 'bg-slate-950' : 'bg-neutral-50'
      }`}
    >
      {/* Top Minimal Bar */}
      <div className="flex items-center justify-between px-4 py-4 sm:px-8 lg:px-12">
        <Link
          to={ROUTES.HOME}
          className={`flex items-center gap-2 ${isAdminPortal ? 'text-white' : 'text-[#FF385C]'}`}
        >
          {isAdminPortal ? (
            <ShieldCheck className="h-7 w-7 text-[#FF385C]" />
          ) : (
            <svg viewBox="0 0 32 32" className="h-8 w-8 fill-current" aria-hidden="true">
              <path d="M16 1c2.008 0 3.463.963 4.751 3.269l.533 1.025c1.954 3.83 6.114 12.54 7.1 14.836l.145.353c.667 1.591.91 2.472.96 3.396l.01.415.001.228c0 4.062-2.877 6.478-6.357 6.478-2.224 0-4.556-1.258-6.709-3.386l-.257-.26-.172-.179h-.011l-.176.185c-2.044 2.1-4.267 3.42-6.414 3.615l-.28.019-.267.006C5.377 31 2.5 28.584 2.5 24.522l.005-.469c.026-.928.23-1.768.83-3.244l.216-.524c.966-2.298 6.083-12.989 7.707-16.034C12.537 1.963 13.992 1 16 1zm0 2c-1.239 0-2.053.539-2.987 2.21l-.523 1.008c-1.926 3.776-6.06 12.43-7.031 14.692l-.345.836c-.427 1.071-.573 1.655-.605 2.24l-.009.33v.206c0 2.938 2.023 4.478 4.357 4.478 1.67 0 3.443-1.08 5.21-2.997l.241-.269L16 23.828l1.692 1.906c1.825 2.008 3.658 3.166 5.451 3.26l.225.006c2.334 0 4.357-1.54 4.357-4.478l-.008-.395c-.04-.717-.199-1.34-.651-2.467l-.206-.505c-.971-2.262-5.105-10.916-7.03-14.692l-.524-1.008C18.053 3.539 17.239 3 16 3zm0 11.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" />
            </svg>
          )}
          <span className="text-xl font-extrabold tracking-tight">
            {isAdminPortal ? 'airbnb admin' : 'airbnb'}
          </span>
        </Link>

        <Link
          to={ROUTES.HOME}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-xs transition ${
            isAdminPortal
              ? 'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              : 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại trang chủ
        </Link>
      </div>

      {/* Centered Split Auth Card */}
      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 pb-10 pt-2 sm:px-6">
        <div className="grid w-full overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl md:grid-cols-12">
          {/* Left Visual Panel */}
          <div className="relative hidden md:col-span-5 md:block">
            <img
              src={
                isAdminPortal
                  ? 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80'
                  : mode === 'login'
                    ? 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80'
                    : 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=900&q=80'
              }
              alt={isAdminPortal ? 'Airbnb Admin Portal' : 'Airbnb'}
              className="h-full w-full object-cover"
            />
            <div
              className={`absolute inset-0 flex flex-col justify-end p-8 text-white ${
                isAdminPortal
                  ? 'bg-gradient-to-t from-slate-950/90 via-slate-900/55 to-slate-900/20'
                  : 'bg-gradient-to-t from-black/80 via-black/30 to-transparent'
              }`}
            >
              <span className="mb-2 inline-block w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                {isAdminPortal ? 'Admin Control Center' : 'Airbnb Member'}
              </span>
              <h2 className="text-2xl font-extrabold leading-snug">
                {isAdminPortal
                  ? 'Cổng Quản trị viên Airbnb'
                  : mode === 'login'
                    ? 'Chào mừng bạn quay trở lại'
                    : 'Bắt đầu hành trình khám phá mới'}
              </h2>
              <p className="mt-2 text-sm text-neutral-200">
                {isAdminPortal
                  ? 'Quản lý người dùng, phê duyệt hồ sơ Host, địa điểm, phòng cho thuê và đơn đặt phòng.'
                  : mode === 'login'
                    ? 'Đăng nhập để đặt phòng nhanh chóng, xem chuyến đi và quản lý danh sách yêu thích.'
                    : 'Tạo tài khoản miễn phí để trải nghiệm hàng trăm không gian lưu trú độc đáo.'}
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10 md:col-span-7">
            {/* Mode Switcher Tabs */}
            <div className="mb-6 grid grid-cols-2 rounded-2xl bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'login'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {isAdminPortal ? 'Đăng nhập Admin' : 'Đăng nhập'}
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'register'
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                {isAdminPortal ? 'Đăng ký Admin' : 'Đăng ký'}
              </button>
            </div>

            {mode === 'login' ? (
              <div>
                <h1 className="text-2xl font-extrabold text-neutral-900">
                  {isAdminPortal ? 'Đăng nhập Quản trị viên' : 'Đăng nhập tài khoản'}
                </h1>
                <p className="mt-1 text-sm text-neutral-500">
                  {isAdminPortal
                    ? 'Chỉ tài khoản có quyền ADMIN mới được phép truy cập hệ thống quản trị'
                    : 'Nhập email và mật khẩu để tiếp tục đặt phòng'}
                </p>

                <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-neutral-700">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 h-4 w-4 text-neutral-400" />
                      <input
                        type="email"
                        value={loginForm.email}
                        onChange={(e) =>
                          setLoginForm((prev) => ({ ...prev, email: e.target.value }))
                        }
                        placeholder={isAdminPortal ? 'admin@example.com' : 'name@example.com'}
                        className={`w-full rounded-xl border border-neutral-300 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 ${accentFocus}`}
                      />
                    </div>
                    {loginErrors.email && (
                      <p className="mt-1 text-xs text-rose-600">{loginErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-neutral-700">
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 h-4 w-4 text-neutral-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={loginForm.password}
                        onChange={(e) =>
                          setLoginForm((prev) => ({ ...prev, password: e.target.value }))
                        }
                        placeholder="Nhập mật khẩu"
                        className={`w-full rounded-xl border border-neutral-300 py-2.5 pl-10 pr-10 text-sm focus:outline-none focus:ring-2 ${accentFocus}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-700"
                        aria-label="Hiện/ẩn mật khẩu"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {loginErrors.password && (
                      <p className="mt-1 text-xs text-rose-600">{loginErrors.password}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`mt-2 w-full rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-50 ${accentBg}`}
                  >
                    {loading
                      ? 'Đang đăng nhập...'
                      : isAdminPortal
                        ? 'Đăng nhập vào Trang Quản trị'
                        : 'Đăng nhập'}
                  </button>
                </form>

                {!isAdminPortal && (
                  <div className="mt-5">
                    <div className="relative flex items-center justify-center">
                      <div className="w-full border-t border-neutral-200" />
                      <span className="bg-white px-3 text-xs font-medium text-neutral-400">
                        hoặc
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={loading || googleLoading}
                      onClick={() => void handleGoogleSignIn()}
                      className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-300 bg-white py-2.5 text-sm font-bold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
                    >
                      <GoogleLogo className="h-4 w-4" />
                      {googleLoading ? 'Đang kết nối Google...' : 'Tiếp tục với Google'}
                    </button>
                  </div>
                )}

                <p className="mt-6 text-center text-sm text-neutral-600">
                  Chưa có tài khoản{isAdminPortal ? ' Admin' : ''}?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`font-bold hover:underline ${accentText}`}
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-extrabold text-neutral-900">
                  {isAdminPortal ? 'Tạo tài khoản Quản trị viên' : 'Tạo tài khoản mới'}
                </h1>
                <p className="mt-1 text-sm text-neutral-500">
                  {isAdminPortal
                    ? 'Tài khoản được cấp quyền ADMIN để quản lý toàn hệ thống Airbnb'
                    : 'Điền thông tin cá nhân để đăng ký thành viên Airbnb'}
                </p>

                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5" noValidate>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Họ và tên
                    </label>
                    <div className="relative">
                      <UserIcon className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
                      <input
                        type="text"
                        value={registerForm.name}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        placeholder="Nguyễn Văn A"
                        className="w-full rounded-xl border border-neutral-300 py-2 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                    {registerErrors.name && (
                      <p className="mt-1 text-xs text-rose-600">{registerErrors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
                      <input
                        type="email"
                        value={registerForm.email}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({ ...prev, email: e.target.value }))
                        }
                        placeholder="email@example.com"
                        className="w-full rounded-xl border border-neutral-300 py-2 pl-10 pr-4 text-sm focus:border-neutral-900 focus:outline-none"
                      />
                    </div>
                    {registerErrors.email && (
                      <p className="mt-1 text-xs text-rose-600">{registerErrors.email}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Mật khẩu
                      </label>
                      <input
                        type="password"
                        value={registerForm.password}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({ ...prev, password: e.target.value }))
                        }
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                      />
                      {registerErrors.password && (
                        <p className="mt-1 text-xs text-rose-600">{registerErrors.password}</p>
                      )}
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Nhập lại mật khẩu
                      </label>
                      <input
                        type="password"
                        value={registerForm.confirmPassword}
                        onChange={(e) =>
                          setRegisterForm((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                          }))
                        }
                        placeholder="Xác nhận mật khẩu"
                        className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm focus:border-neutral-900 focus:outline-none"
                      />
                      {registerErrors.confirmPassword && (
                        <p className="mt-1 text-xs text-rose-600">
                          {registerErrors.confirmPassword}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Số điện thoại
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
                        <input
                          type="tel"
                          value={registerForm.phone}
                          onChange={(e) =>
                            setRegisterForm((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          placeholder="0901234567"
                          className="w-full rounded-xl border border-neutral-300 py-2 pl-10 pr-3 text-sm focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                      {registerErrors.phone && (
                        <p className="mt-1 text-xs text-rose-600">{registerErrors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Ngày sinh
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
                        <input
                          type="date"
                          value={registerForm.birthday}
                          onChange={(e) =>
                            setRegisterForm((prev) => ({ ...prev, birthday: e.target.value }))
                          }
                          className="w-full rounded-xl border border-neutral-300 py-2 pl-10 pr-3 text-sm focus:border-neutral-900 focus:outline-none"
                        />
                      </div>
                      {registerErrors.birthday && (
                        <p className="mt-1 text-xs text-rose-600">{registerErrors.birthday}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Giới tính
                    </label>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-2 text-sm text-neutral-700">
                        <input
                          type="radio"
                          checked={registerForm.gender === true}
                          onChange={() => setRegisterForm((prev) => ({ ...prev, gender: true }))}
                          className="accent-[#FF385C]"
                        />
                        Nam
                      </label>
                      <label className="flex items-center gap-2 text-sm text-neutral-700">
                        <input
                          type="radio"
                          checked={registerForm.gender === false}
                          onChange={() => setRegisterForm((prev) => ({ ...prev, gender: false }))}
                          className="accent-[#FF385C]"
                        />
                        Nữ
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`mt-2 w-full rounded-xl py-3 text-sm font-bold text-white transition disabled:opacity-50 ${accentBg}`}
                  >
                    {loading
                      ? 'Đang tạo tài khoản...'
                      : isAdminPortal
                        ? 'Đăng ký tài khoản Admin'
                        : 'Đăng ký'}
                  </button>
                </form>

                {!isAdminPortal && (
                  <div className="mt-4">
                    <div className="relative flex items-center justify-center">
                      <div className="w-full border-t border-neutral-200" />
                      <span className="bg-white px-3 text-xs font-medium text-neutral-400">
                        hoặc
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={loading || googleLoading}
                      onClick={() => void handleGoogleSignIn()}
                      className="mt-3.5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-300 bg-white py-2.5 text-sm font-bold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
                    >
                      <GoogleLogo className="h-4 w-4" />
                      {googleLoading ? 'Đang kết nối Google...' : 'Đăng ký nhanh bằng Google'}
                    </button>
                  </div>
                )}

                <p className="mt-5 text-center text-sm text-neutral-600">
                  Đã có tài khoản{isAdminPortal ? ' Admin' : ''}?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`font-bold hover:underline ${accentText}`}
                  >
                    Đăng nhập ngay
                  </button>
                </p>
              </div>
            )}

            {/* Back link only when already on Admin Auth portal */}
            {isAdminPortal && (
              <div className="mt-6 border-t border-neutral-100 pt-4 text-center text-xs text-neutral-500">
                <Link to={ROUTES.LOGIN} className="font-semibold text-neutral-700 hover:underline">
                  ← Chuyển sang trang Đăng nhập Khách hàng
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
      {!isAdminPortal && (
        <GoogleSignInModal
          open={Boolean(googleLinkProfile)}
          verifiedProfile={googleLinkProfile}
          onClose={() => setGoogleLinkProfile(null)}
          onSuccess={() => navigate(redirectTo, { replace: true })}
        />
      )}
    </div>
  );
}
