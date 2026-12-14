import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../constants/routes';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-extrabold text-rose-600">404</p>
      <h1 className="mt-3 text-2xl font-bold text-neutral-900">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-md text-sm text-neutral-500">
        Đường dẫn bạn truy cập không tồn tại hoặc đã bị thay đổi.
      </p>
      <Link
        to={ROUTES.HOME}
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay về trang chủ
      </Link>
    </div>
  );
}

