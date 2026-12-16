import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarDays,
  Clock,
  DoorOpen,
  Expand,
  Heart,
  MapPin,
  Share2,
  ShieldCheck,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { bookingApi } from '../apis/bookingApi';
import { commentApi } from '../apis/commentApi';
import { locationApi } from '../apis/locationApi';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { AmenityBadge } from '../components/room/AmenityBadge';
import { BookingCard } from '../components/room/BookingCard';
import { CommentSection } from '../components/room/CommentSection';
import { ROOM_ACCESS_LABELS } from '../constants/hostOnboarding';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { clearSelectedRoom, fetchRoomById } from '../store/roomSlice';
import { toggleWishlist } from '../store/wishlistSlice';
import type { BookingItem } from '../types/booking';
import type { CommentItem } from '../types/comment';
import type { LocationItem } from '../types/location';
import { getRoomAmenities } from '../utils/amenities';
import { formatDateDisplay } from '../utils/format';
import { storage } from '../utils/storage';

export function RoomDetailPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const dispatch = useAppDispatch();

  const { selectedRoom: room, loading, error } = useAppSelector((state) => state.room);
  const currentUser = useAppSelector((state) => state.auth.user);
  const isSaved = useAppSelector((state) => state.wishlist.roomIds.includes(roomId));

  const [location, setLocation] = useState<LocationItem | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [roomBookings, setRoomBookings] = useState<BookingItem[]>([]);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);

  const loadComments = useCallback(async () => {
    if (!Number.isFinite(roomId)) return;
    try {
      const data = await commentApi.getByRoom(roomId);
      setComments(Array.isArray(data) ? data : []);
    } catch {
      setComments([]);
    }
  }, [roomId]);

  const loadRoomBookings = useCallback(async () => {
    if (!Number.isFinite(roomId)) return;
    try {
      const all = await bookingApi.getAll();
      setRoomBookings(all.filter((item) => item.maPhong === roomId));
    } catch {
      setRoomBookings([]);
    }
  }, [roomId]);

  useEffect(() => {
    if (!Number.isFinite(roomId)) return;
    void dispatch(fetchRoomById(roomId));
    void loadComments();
    void loadRoomBookings();
    return () => {
      dispatch(clearSelectedRoom());
    };
  }, [dispatch, roomId, loadComments, loadRoomBookings]);

  useEffect(() => {
    if (!room?.maViTri) return;
    let active = true;
    locationApi
      .getById(room.maViTri)
      .then((loc) => {
        if (active) setLocation(loc);
      })
      .catch(() => {
        if (active) setLocation(null);
      });
    return () => {
      active = false;
    };
  }, [room?.maViTri]);

  const averageRating = useMemo(() => {
    if (comments.length === 0) return 0;
    const sum = comments.reduce((acc, item) => acc + (item.saoBinhLuan || 5), 0);
    return sum / comments.length;
  }, [comments]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Đã sao chép liên kết phòng!');
    } catch {
      toast.error('Không thể sao chép liên kết');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl animate-pulse space-y-6 px-4 py-10 sm:px-6">
        <div className="h-8 w-1/2 rounded bg-neutral-200" />
        <div className="aspect-[16/9] max-h-[460px] w-full rounded-3xl bg-neutral-200" />
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="h-6 w-2/3 rounded bg-neutral-200" />
            <div className="h-24 w-full rounded bg-neutral-200" />
          </div>
          <div className="h-72 rounded-2xl bg-neutral-200" />
        </div>
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Không tìm thấy thông tin phòng"
          description={error || 'Phòng có thể đã bị xóa hoặc đường dẫn không hợp lệ.'}
          action={
            <Link
              to={ROUTES.ROOMS}
              className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại danh sách phòng
            </Link>
          }
        />
      </div>
    );
  }

  const amenities = getRoomAmenities(room);
  const roomOwner = storage.getRoomOwner(room.id);
  const ownerHostProfile = roomOwner.ownerId ? storage.getHostProfile(roomOwner.ownerId) : null;
  const isUnapprovedHostRoom =
    roomOwner.ownerRole === 'HOST' && ownerHostProfile?.status !== 'approved';
  const canPreviewUnapproved =
    currentUser?.role?.toUpperCase() === 'ADMIN' ||
    (Boolean(roomOwner.ownerId) && currentUser?.id === roomOwner.ownerId);

  if (isUnapprovedHostRoom && !canPreviewUnapproved) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Chỗ ở đang chờ Admin phê duyệt"
          description="Hồ sơ Chủ nhà của chỗ ở này đang chờ xét duyệt nên phòng chưa mở hiển thị công khai."
          action={
            <Link
              to={ROUTES.ROOMS}
              className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại danh sách phòng
            </Link>
          }
        />
      </div>
    );
  }

  const roomExtra = storage.getRoomExtraMeta(room.id);
  const locationDisplay = location
    ? `${location.tenViTri}, ${location.tinhThanh}, ${location.quocGia}`
    : `Việt Nam`;
  const mapSearchQuery = roomExtra?.addressDetail?.fullAddress
    ? roomExtra.exactLocationOnMap
      ? roomExtra.addressDetail.fullAddress
      : `${roomExtra.addressDetail.district || ''} ${roomExtra.addressDetail.city || locationDisplay}`.trim()
    : locationDisplay;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {isUnapprovedHostRoom && (
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <Clock className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            Chế độ xem trước — Chỗ ở này chưa hiển thị cho khách vì hồ sơ Host đang ở trạng thái{' '}
            <strong>
              {ownerHostProfile?.status === 'pending' || !ownerHostProfile
                ? 'chờ Admin phê duyệt'
                : ownerHostProfile.status}
            </strong>
            .
          </span>
        </div>
      )}
      {/* Breadcrumb & Title */}
      <div className="mb-5">
        <Link
          to={location ? `${ROUTES.ROOMS}/${location.id}` : ROUTES.ROOMS}
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Quay lại danh sách
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
              {room.tenPhong}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-neutral-600">
              <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {comments.length > 0 ? averageRating.toFixed(1) : 'Mới'} ({comments.length} đánh
                giá)
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-[#FF385C]" />
                {location
                  ? `${location.tenViTri}, ${location.tinhThanh}, ${location.quocGia}`
                  : `Mã vị trí #${room.maViTri}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              <Share2 className="h-4 w-4" /> Chia sẻ
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch(toggleWishlist(room.id));
                toast.success(isSaved ? 'Đã bỏ lưu phòng' : 'Đã lưu phòng yêu thích');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 px-3.5 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-[#FF385C] text-[#FF385C]' : 'text-neutral-700'}`}
              />
              {isSaved ? 'Đã lưu' : 'Lưu'}
            </button>
          </div>
        </div>
      </div>

      {/* Hero Photo */}
      <div className="group relative overflow-hidden rounded-3xl bg-neutral-100">
        <ImageWithFallback
          src={room.hinhAnh}
          alt={room.tenPhong}
          onClick={() => setPhotoModalOpen(true)}
          className="max-h-[480px] w-full cursor-pointer object-cover transition duration-300 group-hover:scale-[1.01]"
        />
        <button
          type="button"
          onClick={() => setPhotoModalOpen(true)}
          className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white/95 px-3.5 py-2 text-xs font-bold text-neutral-900 shadow-sm transition hover:bg-white"
        >
          <Expand className="h-3.5 w-3.5" />
          Xem ảnh lớn
        </button>
      </div>

      {/* Main Details + Booking Card */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="min-w-0 space-y-8 lg:col-span-2">
          {/* Room Specs */}
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-neutral-200 p-4 sm:grid-cols-4">
            <div className="flex items-center gap-2.5">
              <Users className="h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-xs text-neutral-500">Sức chứa</p>
                <p className="text-sm font-bold">{room.khach} khách</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <DoorOpen className="h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-xs text-neutral-500">Phòng ngủ</p>
                <p className="text-sm font-bold">{room.phongNgu} phòng</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <BedDouble className="h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-xs text-neutral-500">Giường</p>
                <p className="text-sm font-bold">{room.giuong} giường</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Bath className="h-5 w-5 text-[#FF385C]" />
              <div>
                <p className="text-xs text-neutral-500">Phòng tắm</p>
                <p className="text-sm font-bold">{room.phongTam} phòng</p>
              </div>
            </div>
          </div>

          {/* Host / Owner Info */}
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 font-bold text-[#FF385C]">
                {roomOwner.ownerName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-bold text-neutral-900">
                  Chủ nhà / Người đăng: {roomOwner.ownerName}
                </p>
                <p className="text-xs text-neutral-500">
                  {roomOwner.ownerRole === 'HOST'
                    ? 'Host đã được xác minh trên Airbnb'
                    : roomOwner.ownerRole === 'ADMIN'
                      ? 'Quản trị viên hệ thống'
                      : 'Chủ nhà đối tác CyberSoft'}
                  {roomExtra?.propertyCategory ? ` · ${roomExtra.propertyCategory}` : ''}
                  {roomExtra?.roomAccessType
                    ? ` · ${ROOM_ACCESS_LABELS[roomExtra.roomAccessType]}`
                    : ''}
                </p>
              </div>
            </div>
            <UserCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          </div>

          {roomExtra && (
            <div className="flex flex-wrap gap-2">
              {roomExtra.highlights?.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-semibold text-neutral-800"
                >
                  {tag}
                </span>
              ))}
              {roomExtra.bookingMode === 'instant' && (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Đặt phòng ngay
                </span>
              )}
              {typeof roomExtra.bedroomLock === 'boolean' && (
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  {roomExtra.bedroomLock
                    ? 'Phòng ngủ có ổ khóa riêng'
                    : 'Phòng ngủ không khóa riêng'}
                </span>
              )}
            </div>
          )}

          {/* AirCover Banner */}
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5">
            <div className="flex items-center gap-2 text-lg font-extrabold">
              <span className="text-[#FF385C]">air</span>
              <span>cover</span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
              Mọi đặt phòng đều được bảo vệ miễn phí trước tình huống chủ nhà hủy phòng, thông tin
              nhà/phòng không chính xác và các vấn đề khác khi nhận phòng.
            </p>
          </div>

          {/* Description */}
          <div className="border-t border-neutral-200 pt-6">
            <h2 className="text-xl font-bold text-neutral-900">Giới thiệu về chỗ ở này</h2>
            <p className="mt-3 whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-neutral-700">
              {room.moTa ||
                'Chỗ ở sạch sẽ, tiện nghi đầy đủ, phù hợp cho kỳ nghỉ dưỡng hoặc công tác.'}
            </p>
          </div>

          {/* Amenities */}
          <div className="border-t border-neutral-200 pt-6">
            <h2 className="mb-4 text-xl font-bold text-neutral-900">Nơi này có những gì cho bạn</h2>
            {amenities.length === 0 ? (
              <p className="text-sm text-neutral-500">Đang cập nhật danh sách tiện nghi.</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {amenities.map((amenity) => (
                  <AmenityBadge key={amenity.key} amenity={amenity} />
                ))}
              </div>
            )}
          </div>

          {/* User's own booked dates overview */}
          {currentUser &&
            roomBookings.filter((b) => b.maNguoiDung === currentUser.id).length > 0 && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-[#FF385C]" />
                  <h3 className="text-base font-bold text-neutral-900">
                    Lịch bạn đã đặt tại phòng này (
                    {roomBookings.filter((b) => b.maNguoiDung === currentUser.id).length})
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {roomBookings
                    .filter((b) => b.maNguoiDung === currentUser.id)
                    .map((booking) => (
                      <span
                        key={booking.id}
                        className="rounded-full border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700"
                      >
                        {formatDateDisplay(booking.ngayDen)} → {formatDateDisplay(booking.ngayDi)}
                      </span>
                    ))}
                </div>
              </div>
            )}
        </div>

        {/* Sticky Booking Card */}
        <div>
          <BookingCard
            room={room}
            roomBookings={roomBookings}
            averageRating={averageRating}
            reviewCount={comments.length}
          />
        </div>
      </div>

      {/* Comments Section (hiển thị tối đa 10 bình luận) */}
      <CommentSection
        roomId={room.id}
        comments={comments}
        maxVisible={10}
        onCommentsUpdated={() => void loadComments()}
      />

      {/* Location Map Section */}
      <section className="mt-10 border-t border-neutral-200 pt-8">
        <h2 className="text-xl font-bold text-neutral-900">Nơi bạn sẽ đến</h2>
        <p className="mt-1 text-sm text-neutral-600">
          {roomExtra?.addressDetail?.fullAddress && roomExtra.exactLocationOnMap
            ? roomExtra.addressDetail.fullAddress
            : locationDisplay}
        </p>
        {roomExtra?.addressDetail?.fullAddress && !roomExtra.exactLocationOnMap && (
          <p className="mt-1 text-xs text-neutral-500">
            Địa chỉ chính xác sẽ được chia sẻ sau khi bạn hoàn tất đặt phòng.
          </p>
        )}
        <div className="mt-4 h-80 overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100">
          <iframe
            title="Vị trí chỗ ở"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(mapSearchQuery)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
            className="h-full w-full border-0"
            loading="lazy"
          />
        </div>
      </section>

      {/* Things to know */}
      <section className="mt-10 border-t border-neutral-200 pt-8">
        <h2 className="mb-5 text-xl font-bold text-neutral-900">Những điều cần biết</h2>
        <div className="grid grid-cols-1 gap-6 text-sm text-neutral-600 md:grid-cols-3">
          <div className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold text-neutral-900">
              <Clock className="h-4 w-4" /> Nội quy nhà
            </h3>
            <p>Nhận phòng: 14:00 – 22:00</p>
            <p>Trả phòng trước 12:00</p>
            <p>Tối đa {room.khach} khách</p>
          </div>

          <div className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold text-neutral-900">
              <ShieldCheck className="h-4 w-4" /> An toàn & chỗ ở
            </h3>
            {roomExtra?.safetyAmenities?.length ? (
              roomExtra.safetyAmenities.map((item) => <p key={item}>{item}</p>)
            ) : (
              <>
                <p>Có thiết bị báo khói &amp; bình chữa cháy</p>
                <p>Khóa cửa thông minh tự nhận phòng</p>
              </>
            )}
            <p>Không hút thuốc trong phòng kín</p>
          </div>

          <div className="space-y-2">
            <h3 className="flex items-center gap-2 font-bold text-neutral-900">
              <CalendarDays className="h-4 w-4" /> Chính sách hủy phòng
            </h3>
            <p>Hủy miễn phí trước 48 giờ nhận phòng.</p>
            <p>Hoàn tiền đầy đủ khi có sự cố xác thực từ AirCover.</p>
          </div>
        </div>
      </section>

      {/* Fullscreen Photo Lightbox */}
      {photoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setPhotoModalOpen(false)}
        >
          <button
            type="button"
            onClick={() => setPhotoModalOpen(false)}
            aria-label="Đóng xem ảnh"
            className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
          <ImageWithFallback
            src={room.hinhAnh}
            alt={room.tenPhong}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-5xl rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
