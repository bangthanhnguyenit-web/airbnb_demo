import { useState, type FormEvent } from 'react';
import { CheckCircle2, Lock, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { authApi } from '../../apis/authApi';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { setAuthSession } from '../../store/authSlice';
import { getErrorMessage } from '../../utils/format';
import type { GoogleVerifiedProfile } from '../../utils/googleOAuth';
import { storage } from '../../utils/storage';

interface GoogleSignInModalProps {
  open: boolean;
  verifiedProfile: GoogleVerifiedProfile | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function GoogleLogo({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.72-2.46 1.15-4.22 1.15-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.2 7.21 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.01c-.25-.74-.39-1.53-.39-2.34s.14-1.6.39-2.34V6.19H1.02C.37 7.49 0 8.95 0 10.5c0 1.55.37 3.01 1.02 4.31l4.01-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.4.62 4.66 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.02 6.86l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75z"
      />
    </svg>
  );
}

/** Modal shown only when a Google-verified email already belongs to a manual password account on CyberSoft. */
export function GoogleSignInModal({
  open,
  verifiedProfile,
  onClose,
  onSuccess,
}: GoogleSignInModalProps) {
  const dispatch = useAppDispatch();
  const [existingPassword, setExistingPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open || !verifiedProfile) return null;

  const handleLinkSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!existingPassword.trim()) {
      toast.error('Vui lòng nhập mật khẩu của tài khoản hiện có');
      return;
    }

    try {
      setSubmitting(true);
      const signedIn = await authApi.signIn({
        email: verifiedProfile.email,
        password: existingPassword,
      });

      if (signedIn.user.role?.toUpperCase() === 'ADMIN') {
        toast.error('Tài khoản Quản trị viên không được đăng nhập qua cổng Khách hàng.');
        return;
      }

      const mergedUser = {
        ...signedIn.user,
        avatar: signedIn.user.avatar || verifiedProfile.picture || undefined,
      };

      storage.saveGoogleAccount({
        email: verifiedProfile.email,
        name: mergedUser.name || verifiedProfile.name,
        avatar: mergedUser.avatar,
        linkedAt: new Date().toISOString(),
      });
      dispatch(setAuthSession({ user: mergedUser, token: signedIn.token }));
      toast.success(`Đã liên kết & đăng nhập bằng Google (${mergedUser.name})!`);
      setExistingPassword('');
      onClose();
      onSuccess();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Mật khẩu không chính xác'));
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <GoogleLogo className="h-5 w-5" />
            <span className="text-sm font-bold text-neutral-800">Liên kết tài khoản Google</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            {verifiedProfile.picture ? (
              <img
                src={verifiedProfile.picture}
                alt={verifiedProfile.name}
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#4285F4] text-sm font-bold text-white">
                {verifiedProfile.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-bold text-neutral-900">
                  {verifiedProfile.name}
                </p>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              </div>
              <p className="truncate text-xs text-neutral-600">{verifiedProfile.email}</p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-neutral-600">
            Email này đã được đăng ký mật khẩu thủ công trên hệ thống trước đó. Nhập mật khẩu cũ
            để xác nhận quyền sở hữu và hoàn tất đăng nhập:
          </p>

          <form onSubmit={handleLinkSubmit} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-neutral-700">
                Mật khẩu tài khoản hiện có *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
                <input
                  type="password"
                  required
                  value={existingPassword}
                  onChange={(e) => setExistingPassword(e.target.value)}
                  placeholder="Nhập mật khẩu đã đăng ký"
                  className="w-full rounded-xl border border-neutral-300 py-2 pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1A73E8] py-2.5 text-sm font-bold text-white transition hover:bg-[#1557B0] disabled:opacity-50"
            >
              <GoogleLogo className="h-4 w-4 rounded-full bg-white p-0.5" />
              {submitting ? 'Đang xác thực...' : 'Xác nhận & Đăng nhập'}
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}
