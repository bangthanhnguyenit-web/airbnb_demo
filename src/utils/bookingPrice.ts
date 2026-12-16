import type { BookingItem, PaymentMethod } from '../types/booking';
import { hasDateOverlap } from './format';

export const BOOKING_TAX_RATE = 0.08;
export const CASH_DEPOSIT_RATE = 0.1;

export const calculateCashDepositUsd = (totalUsd: number): number =>
  totalUsd > 0 ? Math.max(1, Math.round(totalUsd * CASH_DEPOSIT_RATE)) : 0;

export interface PriceBreakdown {
  subtotalUsd: number;
  cleaningFeeUsd: number;
  serviceFeeUsd: number;
  longStayDiscountUsd: number;
  promoDiscountUsd: number;
  discountUsd: number;
  preTaxTotalUsd: number;
  taxUsd: number;
  totalUsd: number;
}

const PROMO_CODES: Record<string, { type: 'percent' | 'fixed'; value: number; label: string }> = {
  AIRBNB10: { type: 'percent', value: 0.1, label: 'Giảm 10% tiền phòng' },
  WELCOME15: { type: 'fixed', value: 15, label: 'Giảm $15 cho đơn đặt phòng' },
};

export const getPromoInfo = (code: string) => {
  const normalized = code.trim().toUpperCase();
  return PROMO_CODES[normalized] || null;
};

export const calculateBookingPrice = (
  nightlyPriceUsd: number,
  nights: number,
  promoCode = '',
): PriceBreakdown => {
  if (nights <= 0) {
    return {
      subtotalUsd: 0,
      cleaningFeeUsd: 0,
      serviceFeeUsd: 0,
      longStayDiscountUsd: 0,
      promoDiscountUsd: 0,
      discountUsd: 0,
      preTaxTotalUsd: 0,
      taxUsd: 0,
      totalUsd: 0,
    };
  }

  const subtotalUsd = nightlyPriceUsd * nights;
  const cleaningFeeUsd = Math.max(8, Math.round(nightlyPriceUsd * 0.15));
  const serviceFeeUsd = Math.round(subtotalUsd * 0.1);
  const longStayDiscountUsd = nights >= 5 ? Math.round(subtotalUsd * 0.05) : 0;

  const promo = getPromoInfo(promoCode);
  let promoDiscountUsd = 0;
  if (promo) {
    promoDiscountUsd =
      promo.type === 'percent'
        ? Math.round(subtotalUsd * promo.value)
        : Math.min(subtotalUsd, promo.value);
  }

  const discountUsd = longStayDiscountUsd + promoDiscountUsd;
  const preTaxTotalUsd = Math.max(1, subtotalUsd + cleaningFeeUsd + serviceFeeUsd - discountUsd);
  const taxUsd = Math.round(preTaxTotalUsd * BOOKING_TAX_RATE);
  const totalUsd = preTaxTotalUsd + taxUsd;

  return {
    subtotalUsd,
    cleaningFeeUsd,
    serviceFeeUsd,
    longStayDiscountUsd,
    promoDiscountUsd,
    discountUsd,
    preTaxTotalUsd,
    taxUsd,
    totalUsd,
  };
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  card: 'Thẻ Tín dụng / Ghi nợ',
  momo: 'Ví điện tử MoMo',
  bank: 'Chuyển khoản VietQR',
  cash: 'Thanh toán khi nhận phòng',
};

export interface BookingConflictSummary {
  ownConflict: BookingItem | null;
  otherConflictsCount: number;
}

export const findBookingConflicts = (
  bookings: BookingItem[],
  checkIn: string,
  checkOut: string,
  currentUserId?: number,
): BookingConflictSummary => {
  if (!checkIn || !checkOut) {
    return { ownConflict: null, otherConflictsCount: 0 };
  }

  let ownConflict: BookingItem | null = null;
  let otherConflictsCount = 0;

  for (const item of bookings) {
    if (!hasDateOverlap(checkIn, checkOut, item.ngayDen, item.ngayDi)) continue;
    if (currentUserId && item.maNguoiDung === currentUserId) {
      if (!ownConflict) ownConflict = item;
    } else {
      otherConflictsCount += 1;
    }
  }

  return { ownConflict, otherConflictsCount };
};
