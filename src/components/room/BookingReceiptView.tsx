import { CheckCircle2, Printer, Receipt } from 'lucide-react';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { PaymentReceipt } from '../../types/booking';
import { PAYMENT_METHOD_LABELS } from '../../utils/bookingPrice';
import { formatDateDisplay, formatPrice } from '../../utils/format';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface BookingReceiptViewProps {
  receipt: PaymentReceipt;
}

export function BookingReceiptView({ receipt }: BookingReceiptViewProps) {
  const currency = useAppSelector((state) => state.currency.code);

  const paymentStatusLabel =
    receipt.paymentMethod === 'cash'
      ? receipt.paidNowUsd > 0
        ? 'Đã đặt cọc 10% giữ chỗ'
        : 'Thanh toán khi nhận phòng'
      : receipt.paymentSchedule === 'partial'
        ? 'Đã đặt cọc 50%'
        : 'Đã thanh toán 100%';

  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              {paymentStatusLabel}
            </p>
            <h2 className="text-xl font-extrabold text-neutral-950">
              Xác nhận đặt phòng #{receipt.bookingId}
            </h2>
            <p className="text-xs text-neutral-500">
              Mã giao dịch: <strong>{receipt.transactionCode}</strong> ·{' '}
              {formatDateDisplay(receipt.createdAt)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 print:hidden"
        >
          <Printer className="h-4 w-4" />
          In biên nhận
        </button>
      </div>

      <div className="mt-6 flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center">
        <ImageWithFallback
          src={receipt.roomImage}
          alt={receipt.roomName}
          className="h-24 w-32 shrink-0 rounded-xl object-cover"
        />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-neutral-900">{receipt.roomName}</h3>
          <p className="text-sm text-neutral-600">
            Nhận phòng: <strong>{formatDateDisplay(receipt.checkIn)}</strong> · Trả phòng:{' '}
            <strong>{formatDateDisplay(receipt.checkOut)}</strong> ({receipt.nights} đêm)
          </p>
          <p className="text-xs text-neutral-500">
            Số lượng khách: {receipt.guests} khách · Phương thức:{' '}
            <strong>{PAYMENT_METHOD_LABELS[receipt.paymentMethod]}</strong>
          </p>
          {receipt.arrivalTime && (
            <p className="text-xs text-neutral-500">
              Giờ nhận phòng dự kiến: <strong>{receipt.arrivalTime}</strong>
            </p>
          )}
          {receipt.noteToHost && (
            <p className="text-xs text-neutral-500">Lời nhắn: &ldquo;{receipt.noteToHost}&rdquo;</p>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-2.5 text-sm">
        <div className="flex items-center gap-2 font-bold text-neutral-900">
          <Receipt className="h-4 w-4 text-[#FF385C]" />
          Chi tiết thanh toán
        </div>
        <div className="flex justify-between text-neutral-600">
          <span>Tiền phòng ({receipt.nights} đêm)</span>
          <span>{formatPrice(receipt.subtotalUsd, currency)}</span>
        </div>
        <div className="flex justify-between text-neutral-600">
          <span>Phí vệ sinh</span>
          <span>{formatPrice(receipt.cleaningFeeUsd, currency)}</span>
        </div>
        <div className="flex justify-between text-neutral-600">
          <span>Phí dịch vụ Airbnb</span>
          <span>{formatPrice(receipt.serviceFeeUsd, currency)}</span>
        </div>
        {receipt.discountUsd > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>
              Giảm giá ưu đãi{receipt.promoCode ? ` (${receipt.promoCode})` : ''}
            </span>
            <span>-{formatPrice(receipt.discountUsd, currency)}</span>
          </div>
        )}
        {typeof receipt.taxUsd === 'number' && receipt.taxUsd > 0 && (
          <div className="flex justify-between text-neutral-600">
            <span>Thuế (8%)</span>
            <span>{formatPrice(receipt.taxUsd, currency)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-neutral-200 pt-3 font-bold text-neutral-950">
          <span>Tổng giá trị đơn (đã gồm thuế)</span>
          <span>{formatPrice(receipt.totalUsd, currency)}</span>
        </div>
        <div className="flex justify-between text-emerald-700 font-bold">
          <span>Đã thanh toán</span>
          <span>{formatPrice(receipt.paidNowUsd, currency)}</span>
        </div>
        {receipt.remainingUsd > 0 && (
          <div className="flex justify-between text-amber-700 font-semibold">
            <span>
              {receipt.paymentMethod === 'cash'
                ? 'Còn lại (thanh toán khi nhận phòng)'
                : 'Còn lại (thanh toán trước khi nhận phòng)'}
            </span>
            <span>{formatPrice(receipt.remainingUsd, currency)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
