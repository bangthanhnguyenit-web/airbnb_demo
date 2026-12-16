export type BookingApprovalStatus = 'pending' | 'confirmed';

export interface BookingItem {
  id: number;
  maPhong: number;
  ngayDen: string;
  ngayDi: string;
  soLuongKhach: number;
  maNguoiDung: number;
}

export interface BookingPayload {
  id?: number;
  maPhong: number;
  ngayDen: string;
  ngayDi: string;
  soLuongKhach: number;
  maNguoiDung: number;
}

export type PaymentMethod = 'card' | 'momo' | 'bank' | 'cash';
export type PaymentSchedule = 'full' | 'partial' | 'deposit10';

export interface PaymentReceipt {
  bookingId: number;
  transactionCode: string;
  roomId: number;
  roomName: string;
  roomImage?: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  paymentMethod: PaymentMethod;
  paymentSchedule: PaymentSchedule;
  subtotalUsd: number;
  cleaningFeeUsd: number;
  serviceFeeUsd: number;
  discountUsd: number;
  taxUsd?: number;
  totalUsd: number;
  paidNowUsd: number;
  remainingUsd: number;
  promoCode?: string;
  arrivalTime?: string;
  noteToHost?: string;
  createdAt: string;
}
