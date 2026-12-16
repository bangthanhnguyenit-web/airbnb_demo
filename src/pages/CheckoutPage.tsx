import { useEffect, useMemo, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  Check,
  Copy,
  CreditCard,
  Home,
  Lock,
  QrCode,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { bookingApi } from '../apis/bookingApi';
import { locationApi } from '../apis/locationApi';
import { roomApi } from '../apis/roomApi';
import { CurrencySwitch } from '../components/common/CurrencySwitch';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { PolicyModal, type PolicySectionItem } from '../components/common/PolicyModal';
import { BookingReceiptView } from '../components/room/BookingReceiptView';
import { VietQrPaymentBox } from '../components/room/VietQrPaymentBox';
import { ROUTES } from '../constants/routes';
import { useAppSelector } from '../hooks/useAppSelector';
import type {
  BookingItem,
  PaymentMethod,
  PaymentReceipt,
  PaymentSchedule,
} from '../types/booking';
import type { LocationItem } from '../types/location';
import type { RoomItem } from '../types/room';
import {
  calculateBookingPrice,
  calculateCashDepositUsd,
  findBookingConflicts,
  getPromoInfo,
} from '../utils/bookingPrice';
import {
  calculateNights,
  formatDateDisplay,
  formatPrice,
  getErrorMessage,
} from '../utils/format';
import { storage } from '../utils/storage';

const formatCardNumberInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiryInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

type CheckoutPolicySectionId = 'rules' | 'cancellation' | 'payment';

const CHECKOUT_POLICY_SECTIONS: PolicySectionItem[] = [
  {
    id: 'rules',
    title: '1. Nội quy nhà & Quy tắc lưu trú',
    icon: Home,
    accent: 'bg-rose-50 text-[#FF385C]',
    items: [
      'Thời gian nhận phòng tiêu chuẩn từ 14:00 – 22:00; trả phòng trước 12:00 trưa (trừ khi có thỏa thuận khác với Chủ nhà).',
      'Tuân thủ đúng số lượng khách đã đăng ký, không tổ chức tiệc ồn ào sau 22:00 làm ảnh hưởng khu dân cư.',
      'Không hút thuốc trong phòng kín, giữ gìn tài sản và báo ngay cho Chủ nhà nếu phát sinh sự cố.',
    ],
  },
  {
    id: 'cancellation',
    title: '2. Chính sách hoàn hủy & Bảo vệ AirCover',
    icon: CalendarDays,
    accent: 'bg-amber-50 text-amber-600',
    items: [
      'Miễn phí hủy 100% trong vòng 48 giờ sau khi đặt phòng (áp dụng khi ngày nhận phòng còn cách ít nhất 7 ngày).',
      'Sau thời hạn 48 giờ, hoàn lại 50% tiền phòng nếu khách hủy trước ngày nhận phòng tối thiểu 7 ngày.',
      'Nếu chỗ ở không đúng mô tả hoặc phát sinh vấn đề nghiêm trọng khi nhận phòng, AirCover hỗ trợ hoàn tiền 100% hoặc đổi phòng tương đương.',
    ],
  },
  {
    id: 'payment',
    title: '3. Điều khoản thanh toán của Airbnb',
    icon: ShieldCheck,
    accent: 'bg-emerald-50 text-emerald-700',
    items: [
      'Khách có thể chọn thanh toán toàn bộ 100%, đặt cọc 50%, hoặc chọn Trả khi nhận phòng (cọc 10% để giữ chỗ và thanh toán 90% còn lại khi nhận phòng).',
      'Mọi giao dịch, hóa đơn và lịch sử thay đổi/hủy đơn được ghi nhận minh bạch tại mục Chuyến đi của bạn trong Hồ sơ cá nhân.',
    ],
  },
];

export function CheckoutPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);

  const roomId = Number(searchParams.get('roomId') || 0);
  const initialCheckIn =
    searchParams.get('checkIn') || dayjs().add(1, 'day').format('YYYY-MM-DD');
  const initialCheckOut =
    searchParams.get('checkOut') || dayjs().add(3, 'day').format('YYYY-MM-DD');
  const initialGuests = Math.max(1, Number(searchParams.get('guests') || 1));

  const [room, setRoom] = useState<RoomItem | null>(null);
  const [location, setLocation] = useState<LocationItem | null>(null);
  const [roomBookings, setRoomBookings] = useState<BookingItem[]>([]);
  const [loadingRoom, setLoadingRoom] = useState(true);

  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState(initialGuests);
  const [editingDates, setEditingDates] = useState(false);
  const [editingGuests, setEditingGuests] = useState(false);

  const [paymentSchedule, setPaymentSchedule] = useState<PaymentSchedule>('full');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');

  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState(user?.name || '');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [qrConfirmed, setQrConfirmed] = useState(false);

  const [arrivalTime, setArrivalTime] = useState('14:00 - 16:00');
  const [noteToHost, setNoteToHost] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [policySectionId, setPolicySectionId] = useState<CheckoutPolicySectionId | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const openPolicyModal = (sectionId: CheckoutPolicySectionId) => {
    setPolicySectionId(sectionId);
    setPolicyModalOpen(true);
  };
  const [completedReceipt, setCompletedReceipt] = useState<PaymentReceipt | null>(null);

  useEffect(() => {
    if (!roomId) {
      setLoadingRoom(false);
      return;
    }

    let active = true;
    const loadCheckoutData = async () => {
      try {
        setLoadingRoom(true);
        const [roomData, bookings] = await Promise.all([
          roomApi.getById(roomId),
          bookingApi.getAll(),
        ]);
        if (!active) return;
        setRoom(roomData);
        setRoomBookings(bookings.filter((b) => b.maPhong === roomId));
        if (roomData.maViTri) {
          locationApi
            .getById(roomData.maViTri)
            .then((loc) => {
              if (active) setLocation(loc);
            })
            .catch(() => {
              if (active) setLocation(null);
            });
        }
      } catch {
        if (active) setRoom(null);
      } finally {
        if (active) setLoadingRoom(false);
      }
    };

    void loadCheckoutData();
    return () => {
      active = false;
    };
  }, [roomId]);

  const nights = useMemo(() => calculateNights(checkIn, checkOut), [checkIn, checkOut]);

  const { ownConflict, otherConflictsCount } = useMemo(() => {
    if (!checkIn || !checkOut || nights <= 0) {
      return { ownConflict: null, otherConflictsCount: 0 };
    }
    return findBookingConflicts(roomBookings, checkIn, checkOut, user?.id);
  }, [roomBookings, checkIn, checkOut, nights, user?.id]);

  const price = useMemo(
    () => calculateBookingPrice(room?.giaTien || 0, nights, appliedPromo),
    [room?.giaTien, nights, appliedPromo],
  );

  const paidNowUsd = useMemo(() => {
    if (paymentMethod === 'cash') return calculateCashDepositUsd(price.totalUsd);
    if (paymentSchedule === 'partial') return Math.ceil(price.totalUsd / 2);
    return price.totalUsd;
  }, [paymentMethod, paymentSchedule, price.totalUsd]);

  const remainingUsd = Math.max(0, price.totalUsd - paidNowUsd);

  const syncQueryParams = (nextIn: string, nextOut: string, nextGuests: number) => {
    setSearchParams(
      {
        roomId: String(roomId),
        checkIn: nextIn,
        checkOut: nextOut,
        guests: String(nextGuests),
      },
      { replace: true },
    );
  };

  const handleApplyPromo = () => {
    const info = getPromoInfo(promoInput);
    if (!info) {
      toast.error('Mã ưu đãi không hợp lệ. Thử: AIRBNB10 hoặc WELCOME15');
      return;
    }
    setAppliedPromo(promoInput.trim().toUpperCase());
    toast.success(`Đã áp dụng mã: ${info.label}`);
  };

  const handleCopyTransferContent = async () => {
    const prefix = paymentMethod === 'cash' ? 'COC10' : 'AIRBNB';
    const content = `${prefix} P${roomId} U${user?.id || 0}`;
    try {
      await navigator.clipboard.writeText(content);
      toast.success(`Đã sao chép: ${content}`);
    } catch {
      toast.error('Không thể sao chép nội dung');
    }
  };

  const validatePaymentDetails = (): string | null => {
    if (nights <= 0) return 'Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm';
    if (room && guests > room.khach) return `Phòng chỉ chứa tối đa ${room.khach} khách`;
    if (ownConflict) {
      return `Bạn đã đặt phòng này từ ${formatDateDisplay(ownConflict.ngayDen)} đến ${formatDateDisplay(ownConflict.ngayDi)}`;
    }
    if (!agreedTerms) return 'Vui lòng đồng ý với điều khoản và chính sách hủy phòng';

    if (paymentMethod === 'card') {
      const cardDigits = cardNumber.replace(/\s/g, '');
      if (cardDigits.length < 16) return 'Vui lòng nhập đủ 16 chữ số thẻ';
      if (!cardHolder.trim()) return 'Vui lòng nhập tên chủ thẻ';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        return 'Ngày hết hạn thẻ phải theo định dạng MM/YY';
      }
      if (cardCvv.trim().length < 3) return 'Mã CVV phải gồm 3–4 chữ số';
    }

    if ((paymentMethod === 'momo' || paymentMethod === 'bank') && !qrConfirmed) {
      return 'Vui lòng xác nhận bạn đã quét mã hoặc hoàn tất chuyển khoản';
    }

    if (paymentMethod === 'cash' && !qrConfirmed) {
      return 'Vui lòng xác nhận đã chuyển khoản cọc 10% giữ chỗ trước khi hoàn tất';
    }

    return null;
  };

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !room) return;

    const validationError = validatePaymentDetails();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      setSubmitting(true);

      // Re-check live bookings for the current user right before creating
      const latestBookings = await bookingApi.getAll();
      const { ownConflict: latestOwnConflict } = findBookingConflicts(
        latestBookings.filter((b) => b.maPhong === room.id),
        checkIn,
        checkOut,
        user.id,
      );
      if (latestOwnConflict) {
        setRoomBookings(latestBookings.filter((b) => b.maPhong === room.id));
        toast.error('Bạn đã có đơn đặt phòng trùng khoảng ngày này!');
        return;
      }

      const created = await bookingApi.create({
        id: 0,
        maPhong: room.id,
        ngayDen: new Date(checkIn).toISOString(),
        ngayDi: new Date(checkOut).toISOString(),
        soLuongKhach: guests,
        maNguoiDung: user.id,
      });

      const receipt: PaymentReceipt = {
        bookingId: created.id,
        transactionCode: `TXN-${Date.now().toString().slice(-6)}`,
        roomId: room.id,
        roomName: room.tenPhong,
        roomImage: room.hinhAnh,
        checkIn: created.ngayDen,
        checkOut: created.ngayDi,
        nights,
        guests,
        paymentMethod,
        paymentSchedule: paymentMethod === 'cash' ? 'deposit10' : paymentSchedule,
        subtotalUsd: price.subtotalUsd,
        cleaningFeeUsd: price.cleaningFeeUsd,
        serviceFeeUsd: price.serviceFeeUsd,
        discountUsd: price.discountUsd,
        taxUsd: price.taxUsd,
        totalUsd: price.totalUsd,
        paidNowUsd,
        remainingUsd,
        promoCode: appliedPromo || undefined,
        arrivalTime,
        noteToHost: noteToHost.trim() || undefined,
        createdAt: new Date().toISOString(),
      };

      storage.savePaymentReceipt(receipt);
      setCompletedReceipt(receipt);
      toast.success('Đặt phòng và thanh toán thành công!');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Thanh toán và đặt phòng thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingRoom) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse space-y-6 px-4 py-12 sm:px-8">
        <div className="h-8 w-64 rounded bg-neutral-200" />
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="h-96 rounded-2xl bg-neutral-200 lg:col-span-7" />
          <div className="h-80 rounded-2xl bg-neutral-200 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Không tìm thấy thông tin đặt phòng"
          description="Vui lòng chọn một phòng hợp lệ trước khi chuyển sang bước thanh toán."
          action={
            <Link
              to={ROUTES.ROOMS}
              className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white"
            >
              Khám phá phòng ngay
            </Link>
          }
        />
      </div>
    );
  }

  if (completedReceipt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-8">
        <BookingReceiptView receipt={completedReceipt} />

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
          <Link
            to={ROUTES.PROFILE}
            className="rounded-xl bg-[#FF385C] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#E31C5F]"
          >
            Xem chuyến đi của tôi
          </Link>
          <Link
            to={ROUTES.HOME}
            className="rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
          >
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const today = dayjs().format('YYYY-MM-DD');
  const transferPrefix = paymentMethod === 'cash' ? 'COC10' : 'AIRBNB';
  const transferContent = `${transferPrefix} P${roomId} U${user?.id || 0}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <div className="mb-8 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(`/room/${room.id}`)}
          aria-label="Quay lại chi tiết phòng"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 text-neutral-800 hover:bg-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
            Xác nhận và thanh toán
          </h1>
          <p className="text-xs text-neutral-500">
            Hoàn tất thông tin chuyến đi và thanh toán an toàn
          </p>
        </div>
      </div>

      <form onSubmit={handleConfirmBooking} className="grid gap-10 lg:grid-cols-12">
        {/* Left Column: Trip & Payment Steps */}
        <div className="space-y-8 lg:col-span-7">
          {/* 1. Chuyến đi của bạn */}
          <section className="border-b border-neutral-200 pb-6">
            <h2 className="text-lg font-bold text-neutral-900">1. Chuyến đi của bạn</h2>

            <div className="mt-4 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Ngày</p>
                  <p className="text-sm text-neutral-600">
                    {formatDateDisplay(checkIn)} – {formatDateDisplay(checkOut)} ({nights} đêm)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDates((v) => !v)}
                  className="text-sm font-bold text-neutral-900 underline"
                >
                  {editingDates ? 'Xong' : 'Chỉnh sửa'}
                </button>
              </div>

              {editingDates && (
                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-600">
                      Nhận phòng
                    </label>
                    <input
                      type="date"
                      min={today}
                      value={checkIn}
                      onChange={(e) => {
                        const val = e.target.value;
                        const nextOut =
                          checkOut && dayjs(checkOut).isAfter(dayjs(val))
                            ? checkOut
                            : dayjs(val).add(1, 'day').format('YYYY-MM-DD');
                        setCheckIn(val);
                        setCheckOut(nextOut);
                        syncQueryParams(val, nextOut, guests);
                      }}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-600">
                      Trả phòng
                    </label>
                    <input
                      type="date"
                      min={dayjs(checkIn).add(1, 'day').format('YYYY-MM-DD')}
                      value={checkOut}
                      onChange={(e) => {
                        setCheckOut(e.target.value);
                        syncQueryParams(checkIn, e.target.value, guests);
                      }}
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              {ownConflict && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Bạn đã có đơn đặt phòng này từ{' '}
                    {formatDateDisplay(ownConflict.ngayDen)} –{' '}
                    {formatDateDisplay(ownConflict.ngayDi)}. Vui lòng đổi ngày khác.
                  </span>
                </div>
              )}

              {!ownConflict && otherConflictsCount > 0 && (
                <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Có {otherConflictsCount} lượt đặt thử từ tài khoản khác trên dữ liệu mẫu — bạn
                    vẫn có thể xác nhận thanh toán bình thường.
                  </span>
                </div>
              )}

              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Khách</p>
                  <p className="text-sm text-neutral-600">
                    {guests} khách (tối đa {room.khach} khách)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingGuests((v) => !v)}
                  className="text-sm font-bold text-neutral-900 underline"
                >
                  {editingGuests ? 'Xong' : 'Chỉnh sửa'}
                </button>
              </div>

              {editingGuests && (
                <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <span className="text-sm font-semibold">Số lượng khách</span>
                  <input
                    type="number"
                    min={1}
                    max={room.khach}
                    value={guests}
                    onChange={(e) => {
                      const val = Math.min(room.khach, Math.max(1, Number(e.target.value) || 1));
                      setGuests(val);
                      syncQueryParams(checkIn, checkOut, val);
                    }}
                    className="w-24 rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-center text-sm font-bold"
                  />
                </div>
              )}
            </div>
          </section>

          {/* 2. Chọn cách thanh toán (Toàn bộ vs 50%) */}
          {paymentMethod !== 'cash' && (
            <section className="border-b border-neutral-200 pb-6">
              <h2 className="text-lg font-bold text-neutral-900">2. Chọn cách thanh toán</h2>
              <div className="mt-4 space-y-3">
                <label
                  className={`flex cursor-pointer items-start justify-between gap-4 rounded-2xl border p-4 transition ${
                    paymentSchedule === 'full'
                      ? 'border-neutral-900 bg-neutral-50'
                      : 'border-neutral-300 hover:border-neutral-500'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">Trả toàn bộ</p>
                    <p className="text-xs text-neutral-500">
                      Thanh toán 100% giá trị đơn ngay hôm nay.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-neutral-900">
                      {formatPrice(price.totalUsd, currency)}
                    </span>
                    <input
                      type="radio"
                      name="paymentSchedule"
                      checked={paymentSchedule === 'full'}
                      onChange={() => setPaymentSchedule('full')}
                      className="accent-neutral-900"
                    />
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start justify-between gap-4 rounded-2xl border p-4 transition ${
                    paymentSchedule === 'partial'
                      ? 'border-neutral-900 bg-neutral-50'
                      : 'border-neutral-300 hover:border-neutral-500'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-neutral-900">Trả trước một phần (50%)</p>
                    <p className="text-xs text-neutral-500">
                      Đặt cọc 50% ngay hôm nay, phần còn lại thanh toán trước khi nhận phòng.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-neutral-900">
                      {formatPrice(Math.ceil(price.totalUsd / 2), currency)}
                    </span>
                    <input
                      type="radio"
                      name="paymentSchedule"
                      checked={paymentSchedule === 'partial'}
                      onChange={() => setPaymentSchedule('partial')}
                      className="accent-neutral-900"
                    />
                  </div>
                </label>
              </div>
            </section>
          )}

          {/* 3. Mã ưu đãi */}
          <section className="border-b border-neutral-200 pb-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900">
              <Tag className="h-5 w-5 text-[#FF385C]" /> 3. Mã ưu đãi
            </h2>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Nhập mã (vd: AIRBNB10 hoặc WELCOME15)"
                className="flex-1 rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm uppercase focus:border-neutral-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-neutral-800"
              >
                Áp dụng
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
              {['AIRBNB10', 'WELCOME15'].map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setPromoInput(code);
                    setAppliedPromo(code);
                    toast.success(`Đã áp dụng mã ${code}`);
                  }}
                  className={`rounded-full border px-3 py-1 font-semibold transition ${
                    appliedPromo === code
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  {code}
                </button>
              ))}
              {appliedPromo && (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo('');
                    setPromoInput('');
                  }}
                  className="text-rose-600 underline"
                >
                  Gỡ mã
                </button>
              )}
            </div>
          </section>

          {/* 4. Phương thức thanh toán */}
          <section className="border-b border-neutral-200 pb-6">
            <h2 className="text-lg font-bold text-neutral-900">4. Thanh toán bằng</h2>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { id: 'card', label: 'Thẻ Visa / Master', icon: CreditCard },
                { id: 'momo', label: 'Ví MoMo QR', icon: QrCode },
                { id: 'bank', label: 'VietQR Ngân hàng', icon: Building2 },
                { id: 'cash', label: 'Trả khi nhận phòng', icon: Banknote },
              ].map((method) => {
                const Icon = method.icon;
                const active = paymentMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(method.id as PaymentMethod);
                      setQrConfirmed(false);
                    }}
                    className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left text-xs font-bold transition ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{method.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'card' && (
              <div className="mt-4 space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Số thẻ
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="4532 1234 5678 9012"
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Ngày hết hạn
                    </label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                      placeholder="MM/YY"
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Mã CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="123"
                      className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Tên in trên thẻ
                  </label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                    placeholder="NGUYEN VAN A"
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm uppercase"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'momo' && (
              <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 sm:flex-row sm:items-center">
                <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-2xl border border-neutral-200 bg-white p-2 text-center shadow-xs">
                  <QrCode className="h-20 w-20 text-neutral-900" />
                  <span className="mt-1 text-[10px] font-bold text-[#FF385C]">MOMO QR</span>
                </div>
                <div className="flex-1 space-y-2 text-sm">
                  <p className="font-bold text-neutral-900">Quét mã qua ứng dụng MoMo</p>
                  <p className="text-xs text-neutral-600">
                    Số tiền cần thanh toán:{' '}
                    <strong className="text-neutral-950">
                      {formatPrice(paidNowUsd, currency)}
                    </strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1 font-mono font-semibold text-neutral-800">
                      {transferContent}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyTransferContent}
                      className="inline-flex items-center gap-1 font-semibold text-[#FF385C] hover:underline"
                    >
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </button>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-semibold text-emerald-700">
                    <input
                      type="checkbox"
                      checked={qrConfirmed}
                      onChange={(e) => setQrConfirmed(e.target.checked)}
                      className="accent-emerald-600"
                    />
                    Tôi đã quét mã / hoàn tất thanh toán MoMo
                  </label>
                </div>
              </div>
            )}

            {paymentMethod === 'bank' && (
              <VietQrPaymentBox
                roomId={room.id}
                amountUsd={paidNowUsd}
                transferContent={transferContent}
                title="Chuyển khoản ngân hàng qua mã VietQR 24/7"
                description="Mở ứng dụng ngân hàng bất kỳ, quét mã VietQR để tự động điền đúng số tài khoản, số tiền VND và nội dung chuyển khoản."
                confirmed={qrConfirmed}
                confirmLabel="Tôi đã quét VietQR / hoàn tất chuyển khoản"
                onToggleConfirmed={setQrConfirmed}
              />
            )}

            {paymentMethod === 'cash' && (
              <VietQrPaymentBox
                roomId={room.id}
                amountUsd={paidNowUsd}
                transferContent={transferContent}
                title="Đặt cọc 10% giữ chỗ qua VietQR — Trả 90% còn lại khi nhận phòng"
                description={`Quét mã VietQR để chuyển khoản đặt cọc 10% (${formatPrice(paidNowUsd, currency)}). Phần còn lại ${formatPrice(remainingUsd, currency)} thanh toán trực tiếp khi nhận phòng.`}
                confirmed={qrConfirmed}
                confirmLabel="Tôi đã chuyển khoản đặt cọc 10% giữ chỗ"
                badgeText="CỌC 10% VIETQR"
                tone="amber"
                onToggleConfirmed={setQrConfirmed}
              />
            )}
          </section>

          {/* 5. Thông tin cho Chủ nhà */}
          <section className="border-b border-neutral-200 pb-6">
            <h2 className="text-lg font-bold text-neutral-900">5. Thông tin nhận phòng</h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Giờ nhận phòng dự kiến
                </label>
                <select
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                >
                  <option value="14:00 - 16:00">14:00 – 16:00</option>
                  <option value="16:00 - 18:00">16:00 – 18:00</option>
                  <option value="18:00 - 20:00">18:00 – 20:00</option>
                  <option value="Sau 20:00">Sau 20:00</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Lời nhắn hoặc yêu cầu đặc biệt cho chủ nhà (không bắt buộc)
                </label>
                <textarea
                  rows={3}
                  value={noteToHost}
                  onChange={(e) => setNoteToHost(e.target.value)}
                  placeholder="Ví dụ: Chúng tôi sẽ đến muộn một chút, cần hướng dẫn tự nhận phòng..."
                  className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                />
              </div>
            </div>
          </section>

          {/* 6. Chính sách hủy & Điều khoản */}
          <section className="space-y-4">
            <div className="rounded-2xl bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
              <strong className="text-neutral-900">Chính sách hủy:</strong> Hủy miễn phí trong vòng
              48 giờ sau khi đặt phòng. Sau đó, hoàn 50% tiền phòng nếu hủy trước ngày nhận phòng ít
              nhất 7 ngày.{' '}
              <button
                type="button"
                onClick={() => openPolicyModal('cancellation')}
                className="font-bold text-[#FF385C] underline underline-offset-2 hover:text-[#E31C5F]"
              >
                Tìm hiểu thêm
              </button>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-neutral-700">
              <input
                id="checkout-terms-agree"
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 cursor-pointer accent-[#FF385C]"
              />
              <label htmlFor="checkout-terms-agree" className="cursor-pointer leading-relaxed">
                Tôi đồng ý với{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    openPolicyModal('rules');
                  }}
                  className="inline font-bold text-[#FF385C] underline underline-offset-2 hover:text-[#E31C5F]"
                >
                  Nội quy nhà
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    openPolicyModal('cancellation');
                  }}
                  className="inline font-bold text-[#FF385C] underline underline-offset-2 hover:text-[#E31C5F]"
                >
                  Chính sách hoàn hủy
                </button>{' '}
                và{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    openPolicyModal('payment');
                  }}
                  className="inline font-bold text-[#FF385C] underline underline-offset-2 hover:text-[#E31C5F]"
                >
                  Điều khoản thanh toán của Airbnb
                </button>
                .
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || Boolean(ownConflict) || nights <= 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF385C] to-[#E31C5F] py-4 text-base font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {submitting
                ? 'Đang xác thực & xử lý thanh toán...'
                : paymentMethod === 'cash'
                  ? `Xác nhận cọc 10% giữ phòng • ${formatPrice(paidNowUsd, currency)}`
                  : `Xác nhận và thanh toán • ${formatPrice(paidNowUsd, currency)}`}
            </button>
          </section>
        </div>

        {/* Right Column: Sticky Price Summary */}
        <div className="lg:col-span-5">
          <aside className="sticky top-28 rounded-3xl border border-neutral-200 bg-white p-6 airbnb-shadow">
            <div className="flex gap-4 border-b border-neutral-200 pb-5">
              <ImageWithFallback
                src={room.hinhAnh}
                alt={room.tenPhong}
                className="h-24 w-28 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-500">
                  {location ? `${location.tenViTri}, ${location.tinhThanh}` : 'Chỗ ở Airbnb'}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-sm font-bold text-neutral-900">
                  {room.tenPhong}
                </h3>
                <p className="mt-1.5 text-xs text-neutral-600">
                  {room.khach} khách · {room.phongNgu} PN · {room.giuong} giường
                </p>
              </div>
            </div>

            <div className="border-b border-neutral-200 py-4 text-xs text-neutral-600">
              <span className="flex items-center gap-1.5 font-bold text-neutral-900">
                <ShieldCheck className="h-4 w-4 text-[#FF385C]" />
                Được bảo vệ bởi AirCover
              </span>
              <p className="mt-1">Đảm bảo hoàn tiền 100% nếu chỗ ở không đúng như mô tả.</p>
            </div>

            <div className="space-y-2.5 pt-5 text-sm text-neutral-700">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-neutral-950">Chi tiết giá</h4>
                <CurrencySwitch compact />
              </div>
              <div className="flex justify-between">
                <span>
                  {formatPrice(room.giaTien, currency)} x {nights} đêm
                </span>
                <span>{formatPrice(price.subtotalUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Phí vệ sinh</span>
                <span>{formatPrice(price.cleaningFeeUsd, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Phí dịch vụ Airbnb</span>
                <span>{formatPrice(price.serviceFeeUsd, currency)}</span>
              </div>
              {price.longStayDiscountUsd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Ưu đãi ở dài ngày (5%)</span>
                  <span>-{formatPrice(price.longStayDiscountUsd, currency)}</span>
                </div>
              )}
              {price.promoDiscountUsd > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Mã ưu đãi ({appliedPromo})</span>
                  <span>-{formatPrice(price.promoDiscountUsd, currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Thuế (8%)</span>
                <span>{formatPrice(price.taxUsd, currency)}</span>
              </div>

              <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold text-neutral-950">
                <span>Tổng cộng (đã gồm thuế · {currency})</span>
                <span>{formatPrice(price.totalUsd, currency)}</span>
              </div>

              {(paymentMethod === 'cash' || paymentSchedule === 'partial') && (
                <div className="space-y-1 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                  <div className="flex justify-between font-bold">
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" />{' '}
                      {paymentMethod === 'cash'
                        ? 'Đặt cọc giữ chỗ hôm nay (10%)'
                        : 'Thanh toán hôm nay (50%)'}
                    </span>
                    <span>{formatPrice(paidNowUsd, currency)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      {paymentMethod === 'cash'
                        ? 'Còn lại khi nhận phòng (90%)'
                        : 'Còn lại trước khi nhận phòng'}
                    </span>
                    <span>{formatPrice(remainingUsd, currency)}</span>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </form>

      <PolicyModal
        open={policyModalOpen}
        eyebrow="Chính sách đặt phòng Airbnb"
        title="Nội quy nhà, Chính sách hoàn hủy & Điều khoản thanh toán"
        sections={CHECKOUT_POLICY_SECTIONS}
        highlightedSectionId={policySectionId}
        agreeLabel="Tôi đồng ý và tiếp tục"
        onClose={() => setPolicyModalOpen(false)}
        onAgree={() => setAgreedTerms(true)}
      />
    </div>
  );
}
