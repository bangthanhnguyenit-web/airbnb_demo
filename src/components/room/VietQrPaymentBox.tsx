import { useMemo, useState } from 'react';
import { Copy, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../hooks/useAppSelector';
import { formatPrice, USD_TO_VND_RATE } from '../../utils/format';
import { buildVietQrImageUrl, resolveReceivingBankAccount } from '../../utils/vietqr';

interface VietQrPaymentBoxProps {
  roomId?: number;
  amountUsd: number;
  transferContent: string;
  title: string;
  description: string;
  confirmed: boolean;
  confirmLabel: string;
  badgeText?: string;
  tone?: 'neutral' | 'amber';
  stacked?: boolean;
  onToggleConfirmed: (next: boolean) => void;
}

/** Displays a scannable VietQR bank transfer card with account details, copy helpers, and confirmation. */
export function VietQrPaymentBox({
  roomId,
  amountUsd,
  transferContent,
  title,
  description,
  confirmed,
  confirmLabel,
  badgeText = 'VIETQR 24/7',
  tone = 'neutral',
  stacked = false,
  onToggleConfirmed,
}: VietQrPaymentBoxProps) {
  const currency = useAppSelector((state) => state.currency.code);
  const [failedQrUrl, setFailedQrUrl] = useState<string | null>(null);

  const bankAccount = useMemo(() => resolveReceivingBankAccount(roomId), [roomId]);
  const qrUrl = useMemo(
    () =>
      buildVietQrImageUrl({
        account: bankAccount,
        amountUsd,
        addInfo: transferContent,
      }),
    [bankAccount, amountUsd, transferContent],
  );
  const qrLoadError = failedQrUrl === qrUrl;

  const amountVnd = Math.max(1000, Math.round(amountUsd * USD_TO_VND_RATE));

  const copyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`Đã sao chép ${label}: ${value}`);
    } catch {
      toast.error('Không thể sao chép nội dung');
    }
  };

  const wrapperStyles =
    tone === 'amber'
      ? 'border-amber-200 bg-amber-50/75 text-amber-950'
      : 'border-neutral-200 bg-neutral-50 text-neutral-900';

  return (
    <div
      className={`mt-4 flex flex-col gap-5 rounded-2xl border p-5 ${
        stacked ? '' : 'sm:flex-row sm:items-center'
      } ${wrapperStyles}`}
    >
      <div className="flex w-40 shrink-0 flex-col items-center justify-center self-center rounded-2xl border border-neutral-200 bg-white p-2.5 text-center shadow-xs sm:self-start">
        {!qrLoadError ? (
          <img
            src={qrUrl}
            alt="Mã chuyển khoản VietQR"
            onError={() => setFailedQrUrl(qrUrl)}
            className="h-36 w-36 rounded-lg object-contain"
          />
        ) : (
          <div className="flex h-36 w-36 flex-col items-center justify-center">
            <QrCode className="h-24 w-24 text-neutral-900" />
          </div>
        )}
        <span className="mt-1 text-[10px] font-bold tracking-wider text-[#FF385C]">
          {badgeText}
        </span>
      </div>

      <div className="flex-1 space-y-2 text-xs">
        <p className="text-sm font-bold text-neutral-950">{title}</p>
        <p className="leading-relaxed text-neutral-700">{description}</p>

        <div className="space-y-1.5 rounded-xl border border-neutral-200/80 bg-white p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Ngân hàng:</span>
            <strong className="text-neutral-900">
              {bankAccount.bankName} ({bankAccount.bankCode})
            </strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Số tài khoản:</span>
            <div className="flex items-center gap-2">
              <strong className="font-mono text-neutral-900">{bankAccount.accountNo}</strong>
              <button
                type="button"
                onClick={() => void copyText(bankAccount.accountNo, 'số tài khoản')}
                className="inline-flex items-center gap-1 font-semibold text-[#FF385C] hover:underline"
              >
                <Copy className="h-3 w-3" /> Sao chép
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Chủ tài khoản:</span>
            <strong className="text-neutral-900">{bankAccount.accountName}</strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Số tiền chuyển:</span>
            <strong className="text-[#FF385C]">
              {formatPrice(amountUsd, currency)}
              {currency === 'USD'
                ? ` (${new Intl.NumberFormat('vi-VN').format(amountVnd)} ₫)`
                : ''}
            </strong>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-neutral-500">Nội dung CK:</span>
            <div className="flex items-center gap-2">
              <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono font-bold text-neutral-900">
                {transferContent}
              </code>
              <button
                type="button"
                onClick={() => void copyText(transferContent, 'nội dung')}
                className="inline-flex items-center gap-1 font-semibold text-[#FF385C] hover:underline"
              >
                <Copy className="h-3 w-3" /> Sao chép
              </button>
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 pt-1 font-semibold text-emerald-700">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => onToggleConfirmed(e.target.checked)}
            className="accent-emerald-600"
          />
          {confirmLabel}
        </label>
      </div>
    </div>
  );
}
