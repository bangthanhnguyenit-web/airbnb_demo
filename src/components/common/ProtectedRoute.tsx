import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';
import { isHostRole, parseHostStatusFromRole } from '../../utils/hostSync';
import { storage } from '../../utils/storage';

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

  const hostProfile = storage.getHostProfile(user.id);
  const hostStatus = hostProfile?.status || parseHostStatusFromRole(user.role);
  const isHostAccount = Boolean(hostProfile || isHostRole(user.role));

  if (requireAdmin && (user.role?.toUpperCase() !== 'ADMIN' || isHostAccount)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#FF385C]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="text-2xl font-extrabold text-neutral-900">Không có quyền truy cập Admin</h2>
        <p className="mt-2 text-sm text-neutral-600">
          {isHostAccount
            ? 'Tài khoản Chủ nhà (Host) chỉ được phép quản lý nhà cho thuê, trải nghiệm và dịch vụ — không được truy cập hệ thống quản trị Admin.'
            : 'Khu vực quản trị chỉ dành riêng cho Quản trị viên. Tài khoản Khách hàng và Chủ nhà không có quyền truy cập.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {hostStatus === 'approved' && (
            <Link
              to={ROUTES.HOSTING}
              className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
            >
              Về Trung tâm Chủ nhà
            </Link>
          )}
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
