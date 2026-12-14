import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Home,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { locationApi } from '../apis/locationApi';
import { roomApi } from '../apis/roomApi';
import { ROUTES } from '../constants/routes';
import { useAppSelector } from '../hooks/useAppSelector';
import type { HostProfile } from '../types/activity';
import type { LocationItem } from '../types/location';
import { formatDateDisplay, formatPrice } from '../utils/format';
import { storage } from '../utils/storage';

const ESTIMATED_NIGHTLY_USD = 55;
const BANKS = ['Vietcombank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'BIDV', 'TPBank'];

export function BecomeHostPage() {
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);

  const [nightsPerMonth, setNightsPerMonth] = useState(14);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [hostProfile, setHostProfile] = useState<HostProfile | null>(() =>
    storage.getHostProfile(user?.id),
  );
  const [resubmitMode, setResubmitMode] = useState(false);

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isApprovedHost = Boolean(isAdmin || hostProfile?.status === 'approved');

  const [hostForm, setHostForm] = useState({
    fullName: hostProfile?.fullName || user?.name || '',
    phone: hostProfile?.phone || user?.phone || '',
    identityNumber: hostProfile?.identityNumber || '',
    city: hostProfile?.city || 'Hồ Chí Minh',
    propertyType: (hostProfile?.propertyType || 'entire_home') as HostProfile['propertyType'],
    bankName: hostProfile?.bankName || 'Vietcombank',
    bankAccount: hostProfile?.bankAccount || '',
    bio: hostProfile?.bio || '',
    agreedPolicy: false,
  });

  const [createFirstRoom, setCreateFirstRoom] = useState(true);
  const [roomForm, setRoomForm] = useState({
    tenPhong: '',
    maViTri: 1,
    giaTien: 65,
    khach: 2,
    phongNgu: 1,
    giuong: 1,
    phongTam: 1,
    hinhAnh:
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
    moTa: '',
  });

  useEffect(() => {
    setHostProfile(storage.getHostProfile(user?.id));
  }, [user?.id]);

  useEffect(() => {
    locationApi
      .getAll()
      .then((list) => {
        setLocations(list);
        if (list.length > 0) {
          setRoomForm((prev) => ({ ...prev, maViTri: list[0].id }));
        }
      })
      .catch(() => setLocations([]));
  }, []);

  const estimatedMonthly = nightsPerMonth * ESTIMATED_NIGHTLY_USD;

  const validateStep1 = (): boolean => {
    if (!hostForm.fullName.trim()) {
      toast.error('Vui lòng nhập họ tên chủ nhà');
      return false;
    }
    if (!hostForm.phone.trim()) {
      toast.error('Vui lòng nhập số điện thoại liên hệ');
      return false;
    }
    if (!/^\d{9,12}$/.test(hostForm.identityNumber.trim())) {
      toast.error('Số CCCD / CMND phải gồm 9 đến 12 chữ số');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!/^\d{6,20}$/.test(hostForm.bankAccount.trim())) {
      toast.error('Vui lòng nhập số tài khoản ngân hàng hợp lệ (6-20 số)');
      return false;
    }
    return true;
  };

  const handleSubmitRegistration = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!hostForm.agreedPolicy) {
      toast.error('Vui lòng đồng ý với điều khoản và tiêu chuẩn đón tiếp của Host');
      return;
    }

    if (createFirstRoom && !roomForm.tenPhong.trim()) {
      toast.error('Vui lòng nhập tên chỗ ở đầu tiên hoặc bỏ chọn đăng phòng ngay');
      return;
    }

    try {
      setSubmitting(true);
      const createdRoomIds: number[] = hostProfile?.roomIds ? [...hostProfile.roomIds] : [];

      if (createFirstRoom) {
        const roomPayload = {
          tenPhong: roomForm.tenPhong.trim(),
          khach: roomForm.khach,
          phongNgu: roomForm.phongNgu,
          giuong: roomForm.giuong,
          phongTam: roomForm.phongTam,
          moTa:
            roomForm.moTa.trim() ||
            'Chỗ ở tiện nghi, sạch sẽ được đăng ký trực tiếp bởi Chủ nhà Airbnb.',
          giaTien: roomForm.giaTien,
          mayGiat: true,
          banLa: true,
          tivi: true,
          dieuHoa: true,
          wifi: true,
          bep: true,
          doXe: true,
          hoBoi: false,
          banUi: false,
          maViTri: roomForm.maViTri,
          hinhAnh: roomForm.hinhAnh.trim(),
        };

        if (isAdmin) {
          try {
            const createdRoom = await roomApi.create({ ...roomPayload, id: 0 });
            if (createdRoom?.id) {
              createdRoomIds.push(createdRoom.id);
              storage.saveRoomOwner({
                roomId: createdRoom.id,
                ownerId: user.id,
                ownerName: hostForm.fullName.trim() || user.name,
                ownerRole: 'ADMIN',
                ownerEmail: user.email,
                createdAt: new Date().toISOString(),
              });
            }
          } catch {
            const localId = 900000 + (Date.now() % 99000);
            storage.saveLocalHostRoom({ ...roomPayload, id: localId });
            storage.saveRoomOwner({
              roomId: localId,
              ownerId: user.id,
              ownerName: hostForm.fullName.trim() || user.name,
              ownerRole: 'ADMIN',
              ownerEmail: user.email,
              createdAt: new Date().toISOString(),
            });
            createdRoomIds.push(localId);
          }
        } else {
          const localId = 900000 + (Date.now() % 99000);
          storage.saveLocalHostRoom({ ...roomPayload, id: localId });
          storage.saveRoomOwner({
            roomId: localId,
            ownerId: user.id,
            ownerName: hostForm.fullName.trim() || user.name,
            ownerRole: 'HOST',
            ownerEmail: user.email,
            createdAt: new Date().toISOString(),
          });
          createdRoomIds.push(localId);
        }
      }

      const newProfile: HostProfile = {
        userId: user.id,
        fullName: hostForm.fullName.trim(),
        email: user.email,
        phone: hostForm.phone.trim(),
        identityNumber: hostForm.identityNumber.trim(),
        city: hostForm.city,
        propertyType: hostForm.propertyType,
        bankName: hostForm.bankName,
        bankAccount: hostForm.bankAccount.trim(),
        bio: hostForm.bio.trim(),
        roomIds: createdRoomIds,
        status: isAdmin ? 'approved' : 'pending',
        registeredAt: new Date().toISOString(),
      };

      storage.saveHostProfile(newProfile);
      setHostProfile(newProfile);
      setResubmitMode(false);
      toast.success(
        isAdmin
          ? 'Đã kích hoạt quyền Host!'
          : 'Đã gửi hồ sơ đăng ký Host! Vui lòng chờ Admin phê duyệt.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showWizard = Boolean(user && (!hostProfile || resubmitMode) && !isAdmin);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
      {/* Hero & Earnings Estimator */}
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1 text-xs font-bold text-[#FF385C]">
            <Sparkles className="h-3.5 w-3.5" /> Cho thuê nhà trên Airbnb
          </span>
          <h1 className="text-3xl font-extrabold leading-tight text-neutral-950 sm:text-5xl">
            Biến không gian của bạn thành nguồn thu nhập ổn định
          </h1>
          <p className="text-base leading-relaxed text-neutral-600">
            Với <strong className="text-neutral-900">{nightsPerMonth} đêm</strong> cho thuê mỗi
            tháng, bạn có thể kiếm được khoảng:
          </p>

          <div className="rounded-3xl border border-neutral-200 bg-neutral-50/70 p-6">
            <p className="text-4xl font-extrabold text-neutral-950">
              {formatPrice(estimatedMonthly, currency)}
              <span className="text-base font-medium text-neutral-500"> / tháng</span>
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Ước tính dựa trên giá trung bình {formatPrice(ESTIMATED_NIGHTLY_USD, currency)}/đêm
            </p>
            <input
              type="range"
              min={1}
              max={30}
              value={nightsPerMonth}
              onChange={(e) => setNightsPerMonth(Number(e.target.value))}
              className="mt-4 w-full accent-[#FF385C]"
            />
            <div className="mt-1 flex justify-between text-xs text-neutral-400">
              <span>1 đêm</span>
              <span>15 đêm</span>
              <span>30 đêm</span>
            </div>
          </div>

          {!user ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Bạn cần đăng ký / đăng nhập tài khoản trước khi trở thành Host
                  </h3>
                  <p className="mt-1 text-xs text-amber-800">
                    Tạo tài khoản và gửi hồ sơ xác minh để Admin phê duyệt quyền Chủ nhà.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      to={ROUTES.REGISTER}
                      state={{ from: ROUTES.BECOME_HOST }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FF385C] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E31C5F]"
                    >
                      Đăng ký tài khoản mới <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      to={ROUTES.LOGIN}
                      state={{ from: ROUTES.BECOME_HOST }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
                    >
                      Đã có tài khoản? Đăng nhập
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ) : isAdmin ? (
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                <div>
                  <h3 className="text-sm font-bold text-blue-950">
                    Tài khoản Quản trị viên (Admin) chỉ thực hiện quản lý
                  </h3>
                  <p className="mt-1 text-xs text-blue-800">
                    Việc đăng phòng và bài viết thuộc về Chủ nhà (Host). Bạn có thể duyệt Host và
                    kiểm duyệt phòng tại Trang Quản trị.
                  </p>
                  <Link
                    to={ROUTES.ADMIN}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-neutral-800"
                  >
                    Vào Trang Quản trị Admin <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ) : isApprovedHost ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-start gap-3">
                <UserCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <div>
                  <h3 className="text-sm font-bold text-emerald-950">
                    Hồ sơ Host của {user.name} đã được phê duyệt!
                  </h3>
                  <p className="mt-1 text-xs text-emerald-800">
                    Bạn đã có quyền Chủ nhà. Truy cập Bảng điều khiển Host để đăng phòng và quản lý
                    chỗ ở.
                  </p>
                  <Link
                    to={ROUTES.HOSTING}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-neutral-800"
                  >
                    Vào Bảng điều khiển Chủ nhà <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ) : hostProfile?.status === 'pending' && !resubmitMode ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <h3 className="text-sm font-bold text-amber-950">
                    Hồ sơ Host đang chờ Admin phê duyệt
                  </h3>
                  <p className="mt-1 text-xs text-amber-800">
                    Hồ sơ của bạn đã được gửi ngày {formatDateDisplay(hostProfile.registeredAt)} (
                    {hostProfile.bankName} · {hostProfile.bankAccount}). Sau khi Admin duyệt tại
                    trang quản trị, bạn sẽ vào được Bảng điều khiển Chủ nhà.
                  </p>
                </div>
              </div>
            </div>
          ) : hostProfile?.status === 'rejected' && !resubmitMode ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                <div>
                  <h3 className="text-sm font-bold text-rose-950">
                    Hồ sơ đăng ký Host chưa được phê duyệt
                  </h3>
                  <p className="mt-1 text-xs text-rose-800">
                    Lý do: <strong>{hostProfile.rejectionReason || 'Thông tin chưa đầy đủ'}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setResubmitMode(true);
                      setStep(1);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#FF385C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E31C5F]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Chỉnh sửa & Gửi lại hồ sơ
                  </button>
                </div>
              </div>
            </div>
          ) : hostProfile?.status === 'suspended' ? (
            <div className="rounded-2xl border border-neutral-300 bg-neutral-100 p-5">
              <div className="flex items-start gap-3">
                <Ban className="mt-0.5 h-5 w-5 shrink-0 text-neutral-700" />
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Quyền Host của bạn đang bị tạm khóa
                  </h3>
                  <p className="mt-1 text-xs text-neutral-700">
                    Lý do:{' '}
                    <strong>{hostProfile.rejectionReason || 'Tạm khóa bởi quản trị viên'}</strong>
                    . Vui lòng liên hệ Admin để được mở lại quyền Chủ nhà.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-3xl bg-neutral-100 shadow-xl">
          <img
            src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80"
            alt="Không gian cho thuê Airbnb"
            className="h-[420px] w-full object-cover"
          />
        </div>
      </div>

      {/* Host Registration Wizard */}
      {showWizard && user && (
        <section className="mt-14 rounded-3xl border border-neutral-200 bg-white p-6 airbnb-shadow sm:p-8">
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-neutral-950">
                Đăng ký hồ sơ trở thành Host
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Hoàn thành 3 bước dưới đây để gửi hồ sơ cho Admin xét duyệt
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    step === s
                      ? 'bg-[#FF385C] text-white'
                      : step > s
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-100 text-neutral-500'
                  }`}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmitRegistration} className="space-y-6">
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <UserCheck className="h-5 w-5 text-[#FF385C]" /> Bước 1: Thông tin & Xác minh Chủ
                  nhà
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Họ tên chủ nhà *
                    </label>
                    <input
                      type="text"
                      value={hostForm.fullName}
                      onChange={(e) => setHostForm((f) => ({ ...f, fullName: e.target.value }))}
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Số điện thoại liên hệ *
                    </label>
                    <input
                      type="tel"
                      value={hostForm.phone}
                      onChange={(e) => setHostForm((f) => ({ ...f, phone: e.target.value }))}
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Số CCCD / CMND *
                    </label>
                    <input
                      type="text"
                      value={hostForm.identityNumber}
                      onChange={(e) =>
                        setHostForm((f) => ({ ...f, identityNumber: e.target.value }))
                      }
                      placeholder="079099001234"
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Loại chỗ ở chủ yếu
                    </label>
                    <select
                      value={hostForm.propertyType}
                      onChange={(e) =>
                        setHostForm((f) => ({
                          ...f,
                          propertyType: e.target.value as HostProfile['propertyType'],
                        }))
                      }
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    >
                      <option value="entire_home">Toàn bộ nhà riêng</option>
                      <option value="apartment">Căn hộ chung cư</option>
                      <option value="villa">Biệt thự nghỉ dưỡng</option>
                      <option value="private_room">Phòng riêng trong nhà</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Giới thiệu ngắn với khách (không bắt buộc)
                  </label>
                  <textarea
                    rows={2}
                    value={hostForm.bio}
                    onChange={(e) => setHostForm((f) => ({ ...f, bio: e.target.value }))}
                    placeholder="Ví dụ: Mình là kiến trúc sư yêu thích du lịch, luôn sẵn sàng gợi ý quán ăn ngon cho bạn..."
                    className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (validateStep1()) setStep(2);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-2.5 text-sm font-bold text-white"
                  >
                    Tiếp theo <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h3 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <Building2 className="h-5 w-5 text-[#FF385C]" /> Bước 2: Tài khoản nhận tiền
                  thuê phòng
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Ngân hàng
                    </label>
                    <select
                      value={hostForm.bankName}
                      onChange={(e) => setHostForm((f) => ({ ...f, bankName: e.target.value }))}
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    >
                      {BANKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Số tài khoản nhận tiền *
                    </label>
                    <input
                      type="text"
                      value={hostForm.bankAccount}
                      onChange={(e) => setHostForm((f) => ({ ...f, bankAccount: e.target.value }))}
                      placeholder="1029384756"
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700"
                  >
                    <ArrowLeft className="h-4 w-4" /> Quay lại
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (validateStep2()) setStep(3);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-2.5 text-sm font-bold text-white"
                  >
                    Tiếp theo <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h3 className="flex items-center gap-2 text-base font-bold text-neutral-900">
                  <Home className="h-5 w-5 text-[#FF385C]" /> Bước 3: Chỗ ở dự kiến & Cam kết Host
                </h3>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-neutral-900">
                  <input
                    type="checkbox"
                    checked={createFirstRoom}
                    onChange={(e) => setCreateFirstRoom(e.target.checked)}
                    className="accent-[#FF385C]"
                  />
                  Khai báo thông tin chỗ ở đầu tiên để Admin xét duyệt kèm hồ sơ
                </label>

                {createFirstRoom && (
                  <div className="grid gap-4 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Tên chỗ ở *
                      </label>
                      <input
                        type="text"
                        value={roomForm.tenPhong}
                        onChange={(e) =>
                          setRoomForm((r) => ({ ...r, tenPhong: e.target.value }))
                        }
                        placeholder="Ví dụ: Studio view sông Sài Gòn ban công thoáng mát"
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Khu vực / Vị trí
                      </label>
                      <select
                        value={roomForm.maViTri}
                        onChange={(e) =>
                          setRoomForm((r) => ({ ...r, maViTri: Number(e.target.value) }))
                        }
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                      >
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.tenViTri} — {loc.tinhThanh}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-neutral-700">
                        Giá mỗi đêm ($ USD)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={roomForm.giaTien}
                        onChange={(e) =>
                          setRoomForm((r) => ({ ...r, giaTien: Number(e.target.value) }))
                        }
                        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                )}

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-neutral-50 p-4 text-xs text-neutral-700">
                  <input
                    type="checkbox"
                    checked={hostForm.agreedPolicy}
                    onChange={(e) =>
                      setHostForm((f) => ({ ...f, agreedPolicy: e.target.checked }))
                    }
                    className="mt-0.5 accent-[#FF385C]"
                  />
                  <span>
                    Tôi cam kết thông tin xác minh là chính xác, tuân thủ{' '}
                    <strong>Tiêu chuẩn vệ sinh, An toàn PCCC</strong> và chờ Admin phê duyệt
                    trước khi mở bán phòng.
                  </span>
                </label>

                <div className="flex justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-5 py-2.5 text-sm font-semibold text-neutral-700"
                  >
                    <ArrowLeft className="h-4 w-4" /> Quay lại
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF385C] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#E31C5F] disabled:opacity-50"
                  >
                    {submitting ? 'Đang gửi hồ sơ...' : 'Gửi hồ sơ chờ Admin duyệt'}
                  </button>
                </div>
              </div>
            )}
          </form>
        </section>
      )}

      {/* AirCover for Hosts */}
      <div className="mt-16 rounded-3xl border border-neutral-200 bg-white p-8 airbnb-shadow">
        <div className="max-w-2xl">
          <p className="text-2xl font-extrabold">
            <span className="text-[#FF385C]">air</span>cover cho Chủ nhà
          </p>
          <p className="mt-2 text-sm text-neutral-600">
            Bảo vệ toàn diện từ trên xuống dưới, luôn được cung cấp miễn phí mỗi khi bạn đón tiếp
            khách.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-2">
            <ShieldCheck className="h-6 w-6 text-[#FF385C]" />
            <h3 className="font-bold text-neutral-900">Xác minh danh tính khách</h3>
            <p className="text-sm text-neutral-600">
              Hệ thống kiểm tra thông tin giúp bạn an tâm trước mỗi lượt đặt phòng.
            </p>
          </div>
          <div className="space-y-2">
            <Home className="h-6 w-6 text-[#FF385C]" />
            <h3 className="font-bold text-neutral-900">Bảo vệ thiệt hại tài sản</h3>
            <p className="text-sm text-neutral-600">
              Hỗ trợ xử lý nhanh chóng đối với các sự cố ngoài ý muốn trong thời gian lưu trú.
            </p>
          </div>
          <div className="space-y-2">
            <CheckCircle2 className="h-6 w-6 text-[#FF385C]" />
            <h3 className="font-bold text-neutral-900">Hỗ trợ 24/7</h3>
            <p className="text-sm text-neutral-600">
              Đội ngũ hỗ trợ luôn sẵn sàng đồng hành cùng bạn và khách đặt phòng mọi lúc.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
