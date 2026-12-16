import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Copy, ExternalLink, QrCode, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  buildVietQrImageUrl,
  createHostVietQrAccount,
  isValidBankAccount,
  sanitizeBankAccountInput,
} from '../../utils/vietqr';

interface HostVietQrPreviewProps {
  bankName: string;
  bankAccount: string;
  accountHolder?: string;
  compact?: boolean;
  title?: string;
  subtitle?: string;
}

/** Live auto-generated VietQR preview card from Host bank selection and account number. */
export function HostVietQrPreview({
  bankName,
  bankAccount,
  accountHolder,
  compact = false,
  title = 'Mã VietQR nhận thanh toán tự động',
  subtitle = 'Mã QR được tạo tức thì từ ngân hàng và số tài khoản bạn vừa nhập để khách quét khi đặt phòng.',
}: HostVietQrPreviewProps) {
  const cleanedAccount = sanitizeBankAccountInput(bankAccount);
  const valid = isValidBankAccount(cleanedAccount);

  const [debouncedAccount, setDebouncedAccount] = useState(cleanedAccount);
  const [failedQrUrl, setFailedQrUrl] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedAccount(cleanedAccount), 220);
    return () => window.clearTimeout(timer);
  }, [cleanedAccount]);

  const activeAccountNo = isValidBankAccount(debouncedAccount) ? debouncedAccount : cleanedAccount;
  const isUpdating = valid && debouncedAccount !== cleanedAccount;

  const accountInfo = useMemo(
    () =>
      createHostVietQrAccount({
        bankName,
        accountNo: activeAccountNo,
        accountName: accountHolder,
      }),
    [bankName, activeAccountNo, accountHolder],
  );

  const qrUrl = useMemo(() => {
    if (!valid) return '';
    return buildVietQrImageUrl({
      account: accountInfo,
      addInfo: 'THANH TOAN DAT PHONG AIRBNB',
    });
  }, [accountInfo, valid]);

  const qrError = Boolean(qrUrl) && failedQrUrl === qrUrl;

  const copyAccountNo = async () => {
    if (!cleanedAccount) return;
    try {
      await navigator.clipboard.writeText(cleanedAccount);
      toast.success(`Đã sao chép STK: ${cleanedAccount}`);
    } catch {
      toast.error('Không thể sao chép số tài khoản');
    }
  };

  if (!valid) {
    return (
      <div
        className={`flex items-center gap-3 rounded-2xl border border-dashed border-neutral-300 bg-neutral-50/80 ${
          compact ? 'p-3 text-xs' : 'p-4 text-xs sm:p-5'
        }`}
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-neutral-400 shadow-xs">
          <QrCode className="h-6 w-6" />
        </div>
        <div>
          <p className="font-bold text-neutral-800">Tự động sinh mã VietQR</p>
          <p className="mt-0.5 text-neutral-500">
            Nhập đủ 6–20 chữ số tài khoản và chọn ngân hàng để hệ thống tự động tạo mã QR nhận
            tiền.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 ${
        compact ? 'p-3.5 sm:flex-row sm:items-center' : 'p-4 sm:flex-row sm:items-center sm:p-5'
      }`}
    >
      <div
        className={`flex shrink-0 flex-col items-center justify-center self-center rounded-2xl border border-emerald-200 bg-white p-2 text-center shadow-xs ${
          compact ? 'w-28' : 'w-36'
        }`}
      >
        {!qrError ? (
          <img
            src={qrUrl}
            alt={`Mã VietQR ${accountInfo.bankName} ${accountInfo.accountNo}`}
            onError={() => setFailedQrUrl(qrUrl)}
            className={`${compact ? 'h-24 w-24' : 'h-32 w-32'} rounded-lg object-contain transition ${
              isUpdating ? 'opacity-60' : 'opacity-100'
            }`}
          />
        ) : (
          <div
            className={`${compact ? 'h-24 w-24' : 'h-32 w-32'} flex items-center justify-center`}
          >
            <QrCode className="h-16 w-16 text-neutral-800" />
          </div>
        )}
        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold tracking-wider text-emerald-700">
          <Sparkles className="h-2.5 w-2.5" /> VIETQR LIVE
        </span>
      </div>

      <div className="flex-1 space-y-1.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-sm font-bold text-neutral-950">{title}</p>
        </div>
        {!compact && <p className="leading-relaxed text-neutral-600">{subtitle}</p>}

        <div className="space-y-1 rounded-xl border border-emerald-200/80 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Ngân hàng:</span>
            <strong className="text-neutral-900">
              {accountInfo.bankName} ({accountInfo.bankCode})
            </strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Số tài khoản:</span>
            <div className="flex items-center gap-2">
              <strong className="font-mono text-neutral-900">{accountInfo.accountNo}</strong>
              <button
                type="button"
                onClick={() => void copyAccountNo()}
                className="inline-flex items-center gap-1 font-semibold text-[#FF385C] hover:underline"
              >
                <Copy className="h-3 w-3" /> Sao chép
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Chủ tài khoản:</span>
            <strong className="text-neutral-900">{accountInfo.accountName}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-neutral-500">
          <span>
            {isUpdating
              ? 'Đang cập nhật mã QR...'
              : 'Hỗ trợ quét trực tiếp bằng app ngân hàng Việt Nam'}
          </span>
          <a
            href={qrUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-neutral-800 hover:text-[#FF385C] hover:underline"
          >
            Mở ảnh QR <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}
