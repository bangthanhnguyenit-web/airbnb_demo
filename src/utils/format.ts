import dayjs from 'dayjs';
import type { CurrencyCode } from '../store/currencySlice';

const USD_TO_VND_RATE = 25000;

export const formatCurrencyUsd = (amount: number): string => {
  if (!Number.isFinite(amount)) return '$0';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatPrice = (amountUsd: number, currency: CurrencyCode = 'USD'): string => {
  if (!Number.isFinite(amountUsd)) return currency === 'VND' ? '0 ₫' : '$0';
  if (currency === 'VND') {
    const vnd = Math.round(amountUsd * USD_TO_VND_RATE);
    return `${new Intl.NumberFormat('vi-VN').format(vnd)} ₫`;
  }
  return formatCurrencyUsd(amountUsd);
};

export const formatDateDisplay = (dateStr?: string): string => {
  if (!dateStr) return 'Chưa cập nhật';
  const parsed = dayjs(dateStr);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY') : dateStr;
};

export const formatShortDateVi = (dateStr?: string): string => {
  if (!dateStr) return '';
  const parsed = dayjs(dateStr);
  return parsed.isValid() ? `${parsed.date()} thg ${parsed.month() + 1}` : '';
};

export const formatDateInput = (dateStr?: string): string => {
  if (!dateStr) return '';
  const parsed = dayjs(dateStr);
  return parsed.isValid() ? parsed.format('YYYY-MM-DD') : '';
};

export const calculateNights = (checkIn: string, checkOut: string): number => {
  if (!checkIn || !checkOut) return 0;
  const diff = dayjs(checkOut).startOf('day').diff(dayjs(checkIn).startOf('day'), 'day');
  return diff > 0 ? diff : 0;
};

export const hasDateOverlap = (
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean => {
  const a1 = dayjs(startA).startOf('day').valueOf();
  const a2 = dayjs(endA).startOf('day').valueOf();
  const b1 = dayjs(startB).startOf('day').valueOf();
  const b2 = dayjs(endB).startOf('day').valueOf();
  return a1 < b2 && b1 < a2;
};

export const getErrorMessage = (error: unknown, fallback = 'Đã xảy ra lỗi, vui lòng thử lại'): string => {
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object') {
    const errObj = error as {
      response?: { data?: { content?: string; message?: string } };
      message?: string;
    };
    return (
      errObj.response?.data?.content ||
      errObj.response?.data?.message ||
      errObj.message ||
      fallback
    );
  }
  return fallback;
};
