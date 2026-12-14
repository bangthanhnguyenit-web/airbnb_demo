import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
  const { user, token } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!user || !token) {
    return (
      <Navigate
        to={requireAdmin ? ROUTES.ADMIN_LOGIN : ROUTES.LOGIN}
        state={{ from: location.pathname }}
        replace
      />
    );
  }

  if (requireAdmin && user.role?.toUpperCase() !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#FF385C]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="text-2xl font-extrabold text-neutral-900">Không có quyền truy cập Admin</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Tài khoản hiện tại <strong>{user.email}</strong> đang có quyền{' '}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-bold">
            {user.role || 'USER'}
          </code>
          . Khu vực quản trị chỉ dành cho tài khoản <strong>ADMIN</strong>.
        </p>
        <p className="mt-3 rounded-xl bg-neutral-50 p-3.5 text-left text-xs leading-relaxed text-neutral-600">
          <strong>Cách vào trang Admin:</strong> Đăng nhập bằng tài khoản có quyền{' '}
          <code>ADMIN</code> (hoặc tạo/cập nhật <code>role: &quot;ADMIN&quot;</code> qua Swagger{' '}
          <code>POST /api/users</code> / <code>PUT /api/users/&#123;id&#125;</code>), sau đó bấm
          nút <strong>Quản trị</strong> trên thanh Header hoặc truy cập <code>/admin</code>.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to={ROUTES.ADMIN_LOGIN}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Đăng nhập trang Admin
          </Link>
          <Link
            to={ROUTES.ADMIN_REGISTER}
            className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
          >
            Đăng ký Admin mới
          </Link>
          <Link
            to={ROUTES.HOME}
            className="rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
