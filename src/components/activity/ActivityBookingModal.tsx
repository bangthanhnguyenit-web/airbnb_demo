import { useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  Star,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';
import type { ActivityItem } from '../../types/activity';
import { formatPrice } from '../../utils/format';
import { storage } from '../../utils/storage';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface ActivityBookingModalProps {
  item: ActivityItem | null;
  onClose: () => void;
}

const TIME_SLOTS = ['08:30', '10:30', '14:00', '17:30', '19:30'];

const PAYMENT_OPTIONS = [
  { id: 'card', label: 'Thẻ Visa / Mastercard' },
  { id: 'momo', label: 'Ví điện tử MoMo' },
  { id: 'cash', label: 'Thanh toán trực tiếp' },
];

export function ActivityBookingModal({ item, onClose }: ActivityBookingModalProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);

  const [date, setDate] = useState(dayjs().add(2, 'day').format('YYYY-MM-DD'));
  const [timeSlot, setTimeSlot] = useState('08:30');
  const [guests, setGuests] = useState(2);
  const [selectedPkgId, setSelectedPkgId] = useState(item?.packages?.[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_OPTIONS[0].label);

  if (!item) return null;

  const activePackage =
    item.packages?.find((p) => p.id === selectedPkgId) || item.packages?.[0];
  const unitPriceUsd = activePackage ? activePackage.priceUsd : item.priceUsd;
  const totalUsd = item.kind === 'experience' ? unitPriceUsd * guests : unitPriceUsd;

  const handleBook = (e: FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast('Vui lòng đăng nhập để đặt lịch');
      navigate(ROUTES.LOGIN, { state: { from: location.pathname } });
      return;
    }

    storage.saveActivityBooking({
      id: `ACT-${Date.now().toString().slice(-6)}`,
      userId: user.id,
      activityId: item.id,
      kind: item.kind,
      title: item.title,
      city: item.city,
      image: item.image,
      date,
      timeSlot,
      guests,
      packageName: activePackage?.name,
      totalUsd,
      paymentMethodLabel: paymentMethod,
      createdAt: new Date().toISOString(),
    });

    toast.success(
      item.kind === 'experience'
        ? 'Đã đặt trải nghiệm thành công!'
        : 'Đã đặt dịch vụ thành công!',
    );
    onClose();
    navigate(ROUTES.PROFILE);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-64 w-full bg-neutral-100 sm:h-72">
          <ImageWithFallback
            src={item.image}
            alt={item.title}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow-md hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
          {item.badge && (
            <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-neutral-900 shadow-sm">
              {item.badge}
            </span>
          )}
        </div>

        <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-12">
          {/* Left Details */}
          <div className="space-y-5 md:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#FF385C]">
                <span>{item.category}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-neutral-600">
                  <MapPin className="h-3.5 w-3.5" /> {item.city}
                </span>
              </div>
              <h2 className="mt-1.5 text-xl font-extrabold text-neutral-950">{item.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-600">
                <span className="inline-flex items-center gap-1 font-bold text-neutral-900">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {item.rating} ({item.reviewCount} đánh giá)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> {item.duration}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> Tối đa {item.maxGuests} khách
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-neutral-50 p-4">
              <p className="text-sm font-bold text-neutral-900">
                Người tổ chức: {item.hostName}
              </p>
              <p className="text-xs text-neutral-500">{item.hostTitle}</p>
            </div>

            <div>
              <h3 className="mb-2.5 text-sm font-bold text-neutral-900">Điểm nổi bật & Bao gồm</h3>
              <ul className="space-y-2">
                {item.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2 text-sm text-neutral-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Booking Form */}
          <form
            onSubmit={handleBook}
            className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 md:col-span-5"
          >
            <div>
              <span className="text-2xl font-extrabold text-neutral-950">
                {formatPrice(unitPriceUsd, currency)}
              </span>
              <span className="text-xs text-neutral-500">
                {item.kind === 'experience' ? ' / khách' : ' / gói dịch vụ'}
              </span>
            </div>

            {item.packages && item.packages.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-neutral-700">
                  Chọn gói dịch vụ
                </label>
                <div className="space-y-2">
                  {item.packages.map((pkg) => {
                    const active = (activePackage?.id || '') === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPkgId(pkg.id)}
                        className={`w-full rounded-xl border p-2.5 text-left transition ${
                          active
                            ? 'border-neutral-900 bg-white shadow-xs'
                            : 'border-neutral-200 bg-white/70 hover:border-neutral-400'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-neutral-900">
                          <span>{pkg.name}</span>
                          <span>{formatPrice(pkg.priceUsd, currency)}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-neutral-500">{pkg.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">Ngày</label>
                <input
                  type="date"
                  min={dayjs().format('YYYY-MM-DD')}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-neutral-700">Khung giờ</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-300 bg-white px-3 py-2">
              <span className="text-xs font-bold text-neutral-700">Số khách</span>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={guests <= 1}
                  onClick={() => setGuests((g) => Math.max(1, g - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 disabled:opacity-40"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="text-xs font-bold">{guests}</span>
                <button
                  type="button"
                  disabled={guests >= item.maxGuests}
                  onClick={() => setGuests((g) => Math.min(item.maxGuests, g + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-neutral-300 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-neutral-700">
                <CreditCard className="h-3.5 w-3.5" /> Thanh toán qua
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 bg-white px-2.5 py-2 text-xs"
              >
                {PAYMENT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.label}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 pt-3 text-sm font-extrabold text-neutral-950">
              <span>Tổng thanh toán</span>
              <span>{formatPrice(totalUsd, currency)}</span>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-[#FF385C] to-[#E31C5F] py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
            >
              {user
                ? item.kind === 'experience'
                  ? 'Đặt trải nghiệm ngay'
                  : 'Đặt dịch vụ ngay'
                : 'Đăng nhập để đặt'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
