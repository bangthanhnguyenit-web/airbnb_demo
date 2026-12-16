import { useMemo, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import { AlertCircle, ArrowRight, Minus, Plus, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { BookingItem } from '../../types/booking';
import type { RoomItem } from '../../types/room';
import { calculateBookingPrice, findBookingConflicts } from '../../utils/bookingPrice';
import {
  calculateNights,
  formatDateDisplay,
  formatPrice,
} from '../../utils/format';
import { CurrencySwitch } from '../common/CurrencySwitch';

interface BookingCardProps {
  room: RoomItem;
  roomBookings: BookingItem[];
  averageRating: number;
  reviewCount: number;
}

export function BookingCard({
  room,
  roomBookings,
  averageRating,
  reviewCount,
}: BookingCardProps) {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);

  const today = dayjs().format('YYYY-MM-DD');
  const [checkIn, setCheckIn] = useState(dayjs().add(1, 'day').format('YYYY-MM-DD'));
  const [checkOut, setCheckOut] = useState(dayjs().add(3, 'day').format('YYYY-MM-DD'));
  const [guests, setGuests] = useState(1);

  const nights = useMemo(() => calculateNights(checkIn, checkOut), [checkIn, checkOut]);

  const { ownConflict, otherConflictsCount } = useMemo(() => {
    if (!checkIn || !checkOut || nights <= 0) {
      return { ownConflict: null, otherConflictsCount: 0 };
    }
    return findBookingConflicts(roomBookings, checkIn, checkOut, user?.id);
  }, [roomBookings, checkIn, checkOut, nights, user?.id]);

  const price = useMemo(
    () => calculateBookingPrice(room.giaTien, nights),
    [room.giaTien, nights],
  );

  const handleProceedToCheckout = (e: FormEvent) => {
    e.preventDefault();

    if (nights <= 0) {
      toast.error('Ngày trả phòng phải sau ngày nhận phòng ít nhất 1 đêm');
      return;
    }

    if (guests > room.khach) {
      toast.error(`Phòng chỉ chứa tối đa ${room.khach} khách`);
      return;
    }

    if (ownConflict) {
      toast.error(
        `Bạn đã đặt phòng này từ ${formatDateDisplay(ownConflict.ngayDen)} đến ${formatDateDisplay(ownConflict.ngayDi)}`,
      );
      return;
    }

    const params = new URLSearchParams({
      roomId: String(room.id),
      checkIn,
      checkOut,
      guests: String(guests),
    });
    const checkoutUrl = `${ROUTES.CHECKOUT}?${params.toString()}`;

    if (!user) {
      toast('Vui lòng đăng nhập để tiếp tục xác nhận & thanh toán');
      navigate(ROUTES.LOGIN, { state: { from: checkoutUrl } });
      return;
    }

    navigate(checkoutUrl);
  };

  return (
    <aside className="sticky top-28 rounded-2xl border border-neutral-200 bg-white p-6 airbnb-shadow">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-2xl font-bold text-neutral-950">
            {formatPrice(room.giaTien, currency)}
          </span>
          <span className="text-sm text-neutral-600"> / đêm</span>
          <div className="mt-0.5 text-xs font-semibold text-neutral-700">
            ★ {reviewCount > 0 ? averageRating.toFixed(1) : 'Mới'} ·{' '}
            <span className="font-normal text-neutral-500">{reviewCount} đánh giá</span>
          </div>
        </div>
        <CurrencySwitch compact />
      </div>

      <form onSubmit={handleProceedToCheckout} className="mt-5 space-y-4">
        <div className="overflow-hidden rounded-xl border border-neutral-300">
          <div className="grid grid-cols-2 border-b border-neutral-300">
            <div className="border-r border-neutral-300 p-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                Nhận phòng
              </label>
              <input
                type="date"
                value={checkIn}
                min={today}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  setCheckIn(nextIn);
                  if (checkOut && !dayjs(checkOut).isAfter(dayjs(nextIn))) {
                    setCheckOut(dayjs(nextIn).add(1, 'day').format('YYYY-MM-DD'));
                  }
                }}
                className="mt-1 w-full text-sm text-neutral-900 focus:outline-none"
                required
              />
            </div>
            <div className="p-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                Trả phòng
              </label>
              <input
                type="date"
                value={checkOut}
                min={dayjs(checkIn).add(1, 'day').format('YYYY-MM-DD')}
                onChange={(e) => setCheckOut(e.target.value)}
                className="mt-1 w-full text-sm text-neutral-900 focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-neutral-700">
                Khách (tối đa {room.khach})
              </span>
              <span className="text-sm font-medium text-neutral-900">{guests} khách</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={guests <= 1}
                onClick={() => setGuests((g) => Math.max(1, g - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={guests >= room.khach}
                onClick={() => setGuests((g) => Math.min(room.khach, g + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {ownConflict && (
          <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Bạn đã đặt phòng này trong khoảng ngày{' '}
              <strong>
                {formatDateDisplay(ownConflict.ngayDen)} – {formatDateDisplay(ownConflict.ngayDi)}
              </strong>
              . Vui lòng chọn ngày khác hoặc hủy đơn cũ trong hồ sơ.
            </span>
          </div>
        )}

        {!ownConflict && otherConflictsCount > 0 && (
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Có {otherConflictsCount} lịch đặt thử từ tài khoản khác trên dữ liệu mẫu CyberSoft —
              bạn vẫn có thể tiếp tục đặt phòng để trải nghiệm.
            </span>
          </div>
        )}

        <button
          type="submit"
          disabled={Boolean(ownConflict) || nights <= 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF385C] to-[#E31C5F] py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
        >
          <span>{user ? 'Đặt phòng' : 'Đăng nhập để đặt phòng'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          Bạn vẫn chưa bị trừ tiền ở bước này
        </p>

        {nights > 0 && (
          <div className="space-y-2.5 border-t border-neutral-200 pt-4 text-sm text-neutral-700">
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
                <span>Ưu đãi ở dài ngày (≥ 5 đêm)</span>
                <span>-{formatPrice(price.longStayDiscountUsd, currency)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Thuế (8%)</span>
              <span>{formatPrice(price.taxUsd, currency)}</span>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold text-neutral-950">
              <span>Tổng cộng (đã gồm thuế)</span>
              <span>{formatPrice(price.totalUsd, currency)}</span>
            </div>
          </div>
        )}
      </form>
    </aside>
  );
}
