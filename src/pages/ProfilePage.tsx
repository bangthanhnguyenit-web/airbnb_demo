import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import dayjs from 'dayjs';
import {
  Calendar,
  Camera,
  CheckCircle2,
  Edit3,
  Mail,
  Pencil,
  Phone,
  Receipt,
  Shield,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { bookingApi } from '../apis/bookingApi';
import { roomApi } from '../apis/roomApi';
import { userApi } from '../apis/userApi';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { BookingReceiptView } from '../components/room/BookingReceiptView';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { refreshUserProfile, updateStoredUser } from '../store/authSlice';
import { fetchUserBookings } from '../store/bookingSlice';
import type { ActivityBooking } from '../types/activity';
import type { BookingItem, PaymentReceipt } from '../types/booking';
import type { RoomItem } from '../types/room';
import { calculateBookingPrice, PAYMENT_METHOD_LABELS } from '../utils/bookingPrice';
import {
  calculateNights,
  formatDateDisplay,
  formatDateInput,
  formatPrice,
  getErrorMessage,
} from '../utils/format';
import { formatPhoneDisplay, formatUserRoleLabel, isPlaceholderPhone } from '../utils/hostSync';
import { storage } from '../utils/storage';

type TripTab = 'all' | 'upcoming' | 'past' | 'activities';

export function ProfilePage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);
  const { userBookings, loading: bookingsLoading } = useAppSelector((state) => state.booking);

  const [roomsById, setRoomsById] = useState<Record<number, RoomItem>>({});
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [tripTab, setTripTab] = useState<TripTab>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentReceipt | null>(null);
  const [activityBookings, setActivityBookings] = useState<ActivityBooking[]>(() =>
    storage.getActivityBookings(user?.id),
  );
  const receiptsMap = useMemo(() => storage.getPaymentReceipts(), []);
  const bookingStatuses = useMemo(() => storage.getBookingStatuses(), []);

  const [editingBooking, setEditingBooking] = useState<BookingItem | null>(null);
  const [bookingForm, setBookingForm] = useState({
    ngayDen: '',
    ngayDi: '',
    soLuongKhach: 1,
  });
  const [savingBooking, setSavingBooking] = useState(false);

  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    birthday: formatDateInput(user?.birthday),
    gender: user?.gender ?? true,
  });

  const loadBookingsAndRooms = useCallback(async () => {
    if (!user?.id) return;
    const action = await dispatch(fetchUserBookings(user.id));
    if (fetchUserBookings.fulfilled.match(action)) {
      const uniqueRoomIds = Array.from(new Set(action.payload.map((b) => b.maPhong)));
      const results = await Promise.allSettled(uniqueRoomIds.map((id) => roomApi.getById(id)));
      const map: Record<number, RoomItem> = {};
      results.forEach((res) => {
        if (res.status === 'fulfilled' && res.value) {
          map[res.value.id] = res.value;
        }
      });
      setRoomsById(map);
    }
  }, [dispatch, user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    void dispatch(refreshUserProfile(user.id));
    void loadBookingsAndRooms();
  }, [dispatch, user?.id, loadBookingsAndRooms]);

  const filteredBookings = useMemo(() => {
    const today = dayjs().startOf('day');
    const sorted = [...userBookings].sort((a, b) => b.id - a.id);
    if (tripTab === 'upcoming') {
      return sorted.filter((b) => !dayjs(b.ngayDi).isBefore(today, 'day'));
    }
    if (tripTab === 'past') {
      return sorted.filter((b) => dayjs(b.ngayDi).isBefore(today, 'day'));
    }
    return sorted;
  }, [userBookings, tripTab]);

  const openEditModal = () => {
    if (!user) return;
    setEditForm({
      name: user.name || '',
      email: user.email || '',
      phone: isPlaceholderPhone(user.phone) ? '' : user.phone,
      birthday: formatDateInput(user.birthday),
      gender: user.gender ?? true,
    });
    setEditModalOpen(true);
  };

  const openBookingEditModal = (booking: BookingItem) => {
    setEditingBooking(booking);
    setBookingForm({
      ngayDen: formatDateInput(booking.ngayDen),
      ngayDi: formatDateInput(booking.ngayDi),
      soLuongKhach: booking.soLuongKhach,
    });
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const updatedUser = await userApi.uploadAvatar(file);
      dispatch(updateStoredUser(updatedUser));
      toast.success('Đã cập nhật ảnh đại diện!');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Upload ảnh đại diện thất bại'));
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setSavingProfile(true);
      const updated = await userApi.update(user.id, {
        id: user.id,
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        birthday: editForm.birthday,
        gender: editForm.gender,
        role: user.role || 'USER',
      });
      dispatch(updateStoredUser(updated));
      const existingHostProfile = storage.getHostProfile(user.id);
      if (existingHostProfile) {
        storage.saveHostProfile({
          ...existingHostProfile,
          fullName: updated.name || existingHostProfile.fullName,
          email: updated.email || existingHostProfile.email,
          phone: isPlaceholderPhone(updated.phone) ? '' : updated.phone.trim(),
          syncedToServer: true,
        });
      }
      toast.success('Đã cập nhật thông tin cá nhân');
      setEditModalOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Cập nhật hồ sơ thất bại'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveBookingEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingBooking || !user) return;
    if (calculateNights(bookingForm.ngayDen, bookingForm.ngayDi) <= 0) {
      toast.error('Ngày trả phòng phải sau ngày nhận phòng');
      return;
    }
    try {
      setSavingBooking(true);
      await bookingApi.update(editingBooking.id, {
        id: editingBooking.id,
        maPhong: editingBooking.maPhong,
        maNguoiDung: user.id,
        ngayDen: new Date(bookingForm.ngayDen).toISOString(),
        ngayDi: new Date(bookingForm.ngayDi).toISOString(),
        soLuongKhach: bookingForm.soLuongKhach,
      });
      toast.success('Đã cập nhật lịch đặt phòng');
      setEditingBooking(null);
      void loadBookingsAndRooms();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể cập nhật đặt phòng'));
    } finally {
      setSavingBooking(false);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!window.confirm('Bạn có chắc muốn hủy đặt phòng này?')) return;
    try {
      await bookingApi.remove(bookingId);
      toast.success('Đã hủy đặt phòng');
      void loadBookingsAndRooms();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể hủy đặt phòng'));
    }
  };

  const handleCancelActivityBooking = (id: string) => {
    if (!window.confirm('Bạn có chắc muốn hủy lịch đặt này?')) return;
    storage.removeActivityBooking(id);
    setActivityBookings(storage.getActivityBookings(user?.id));
    toast.success('Đã hủy lịch đặt');
  };

  if (!user) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Profile Card */}
        <aside className="lg:col-span-4">
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 airbnb-shadow">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-28 w-28 rounded-full border-4 border-rose-50 object-cover"
                  />
                ) : (
                  <div className="flex h-28 w-28 items-center justify-center rounded-full bg-neutral-800 text-3xl font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}

                <label className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-md transition hover:bg-neutral-50">
                  <Camera className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={uploadingAvatar}
                    className="hidden"
                  />
                </label>
              </div>

              {uploadingAvatar && (
                <span className="mt-2 text-xs text-[#FF385C]">Đang tải ảnh lên...</span>
              )}

              <h1 className="mt-4 text-xl font-extrabold text-neutral-900">{user.name}</h1>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-0.5 text-xs font-bold text-[#FF385C]">
                <Shield className="h-3.5 w-3.5" />
                {formatUserRoleLabel(user.role)}
              </span>
            </div>

            <div className="mt-6 space-y-3 border-t border-neutral-200 pt-5 text-sm text-neutral-700">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-neutral-400" />
                <span className="truncate">{user.email}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-neutral-400" />
                <span>{formatPhoneDisplay(user.phone)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-neutral-400" />
                <span>Sinh nhật: {formatDateDisplay(user.birthday)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <UserIcon className="h-4 w-4 text-neutral-400" />
                <span>Giới tính: {user.gender ? 'Nam' : 'Nữ'}</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-xs font-semibold">Đã xác minh danh tính</span>
              </div>
            </div>

            <button
              type="button"
              onClick={openEditModal}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-900 py-2.5 text-sm font-bold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
            >
              <Edit3 className="h-4 w-4" />
              Chỉnh sửa hồ sơ
            </button>
          </div>
        </aside>

        {/* Right Booked Rooms */}
        <section className="lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-neutral-900">Chuyến đi của bạn</h2>
              <p className="mt-1 text-sm text-neutral-500">
                Quản lý các phòng đã đặt ({userBookings.length})
              </p>
            </div>
            <Link
              to={ROUTES.ROOMS}
              className="rounded-xl bg-[#FF385C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E31C5F]"
            >
              Đặt thêm phòng
            </Link>
          </div>

          <div className="mb-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
            {[
              { id: 'all', label: 'Tất cả phòng' },
              { id: 'upcoming', label: 'Sắp tới' },
              { id: 'past', label: 'Đã qua' },
              { id: 'activities', label: `Trải nghiệm & Dịch vụ (${activityBookings.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTripTab(tab.id as TripTab)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  tripTab === tab.id
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {tripTab === 'activities' ? (
            activityBookings.length === 0 ? (
              <EmptyState
                title="Chưa đặt trải nghiệm hoặc dịch vụ nào"
                description="Khám phá các trải nghiệm bản địa và dịch vụ tận nơi trên Airbnb."
                action={
                  <Link
                    to={ROUTES.EXPERIENCES}
                    className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Khám phá trải nghiệm
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {activityBookings.map((act) => (
                  <div
                    key={act.id}
                    className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:flex-row"
                  >
                    <ImageWithFallback
                      src={act.image}
                      alt={act.title}
                      className="h-32 w-full shrink-0 rounded-xl object-cover sm:w-44"
                    />
                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-neutral-900">{act.title}</h3>
                          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-[#FF385C]">
                            {act.kind === 'experience' ? 'Trải nghiệm' : 'Dịch vụ'}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-neutral-600">
                          {act.city} · Ngày <strong>{formatDateDisplay(act.date)}</strong> lúc{' '}
                          <strong>{act.timeSlot}</strong>
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {act.guests} khách
                          {act.packageName ? ` · ${act.packageName}` : ''} ·{' '}
                          {act.paymentMethodLabel} ·{' '}
                          <strong className="text-neutral-900">
                            {formatPrice(act.totalUsd, currency)}
                          </strong>
                        </p>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleCancelActivityBooking(act.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Hủy lịch
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : bookingsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 animate-pulse rounded-2xl bg-neutral-200" />
              ))}
            </div>
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              title="Chưa có chuyến đi nào ở mục này"
              description="Hãy khám phá hàng trăm chỗ ở tuyệt vời trên Airbnb và lên kế hoạch cho kỳ nghỉ tiếp theo."
              action={
                <Link
                  to={ROUTES.ROOMS}
                  className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Khám phá phòng ngay
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking) => {
                const room = roomsById[booking.maPhong];
                const nights = calculateNights(booking.ngayDen, booking.ngayDi);
                const isPast = dayjs(booking.ngayDi).isBefore(dayjs().startOf('day'), 'day');
                const receipt = receiptsMap[booking.id];
                const hostApproved = bookingStatuses[booking.id] === 'confirmed';

                return (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 transition hover:shadow-md sm:flex-row"
                  >
                    <Link
                      to={`/room/${booking.maPhong}`}
                      className="h-36 w-full shrink-0 overflow-hidden rounded-xl bg-neutral-100 sm:w-48"
                    >
                      <ImageWithFallback
                        src={room?.hinhAnh}
                        alt={room?.tenPhong || `Phòng #${booking.maPhong}`}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/room/${booking.maPhong}`}
                            className="text-lg font-bold text-neutral-900 hover:text-[#FF385C]"
                          >
                            {room?.tenPhong || `Phòng mã #${booking.maPhong}`}
                          </Link>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              isPast
                                ? 'bg-neutral-100 text-neutral-600'
                                : hostApproved
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {isPast
                              ? 'Đã hoàn thành'
                              : hostApproved
                                ? `Host đã xác nhận · #${booking.id}`
                                : `Chờ Host xác nhận · #${booking.id}`}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm text-neutral-600">
                          Thời gian: <strong>{formatDateDisplay(booking.ngayDen)}</strong> →{' '}
                          <strong>{formatDateDisplay(booking.ngayDi)}</strong>
                          {nights > 0 ? ` (${nights} đêm)` : ''}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          Số khách: {booking.soLuongKhach} khách
                          {room
                            ? ` · Tổng dự kiến ${formatPrice(
                                receipt?.totalUsd ??
                                  calculateBookingPrice(room.giaTien, Math.max(1, nights))
                                    .totalUsd,
                                currency,
                              )}`
                            : ''}
                        </p>
                        {receipt && (
                          <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <Receipt className="h-3 w-3" />
                            {receipt.paymentMethod === 'cash'
                              ? receipt.paidNowUsd > 0
                                ? `Đã cọc 10% (${formatPrice(receipt.paidNowUsd, currency)}) · Trả phần còn lại khi nhận phòng`
                                : 'Thanh toán khi nhận phòng'
                              : receipt.paymentSchedule === 'partial'
                                ? `Đã cọc 50% · ${PAYMENT_METHOD_LABELS[receipt.paymentMethod]}`
                                : `Đã thanh toán · ${PAYMENT_METHOD_LABELS[receipt.paymentMethod]}`}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                        {receipt && (
                          <button
                            type="button"
                            onClick={() => setSelectedReceipt(receipt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Xem hóa đơn
                          </button>
                        )}
                        <Link
                          to={`/room/${booking.maPhong}`}
                          className="rounded-lg border border-neutral-300 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                        >
                          Xem phòng
                        </Link>
                        {!isPast && (
                          <button
                            type="button"
                            onClick={() => openBookingEditModal(booking)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Đổi ngày
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hủy
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">Cập nhật thông tin cá nhân</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Họ tên</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm focus:border-[#FF385C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Email</label>
                <input
                  type="email"
                  required
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm focus:border-[#FF385C] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm focus:border-[#FF385C] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ngày sinh
                  </label>
                  <input
                    type="date"
                    value={editForm.birthday}
                    onChange={(e) => setEditForm((f) => ({ ...f, birthday: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-[#FF385C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Giới tính
                  </label>
                  <select
                    value={editForm.gender ? 'true' : 'false'}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, gender: e.target.value === 'true' }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm focus:border-[#FF385C] focus:outline-none"
                  >
                    <option value="true">Nam</option>
                    <option value="false">Nữ</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-[#FF385C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#E31C5F] disabled:opacity-50"
                >
                  {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">
                Cập nhật đặt phòng #{editingBooking.id}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="rounded-full p-1 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBookingEdit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ngày đến
                  </label>
                  <input
                    type="date"
                    required
                    value={bookingForm.ngayDen}
                    onChange={(e) =>
                      setBookingForm((f) => ({ ...f, ngayDen: e.target.value }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ngày đi
                  </label>
                  <input
                    type="date"
                    required
                    value={bookingForm.ngayDi}
                    onChange={(e) =>
                      setBookingForm((f) => ({ ...f, ngayDi: e.target.value }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Số lượng khách
                </label>
                <input
                  type="number"
                  min={1}
                  max={roomsById[editingBooking.maPhong]?.khach || 16}
                  required
                  value={bookingForm.soLuongKhach}
                  onChange={(e) =>
                    setBookingForm((f) => ({ ...f, soLuongKhach: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingBooking}
                  className="rounded-xl bg-[#FF385C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#E31C5F]"
                >
                  {savingBooking ? 'Đang lưu...' : 'Cập nhật'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Receipt Modal */}
      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedReceipt(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-2 print:hidden">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <BookingReceiptView receipt={selectedReceipt} />
          </div>
        </div>
      )}
    </div>
  );
}
