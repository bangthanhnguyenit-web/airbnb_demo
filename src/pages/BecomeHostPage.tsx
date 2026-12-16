import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Ban,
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
import { Link, useNavigate } from 'react-router-dom';
import { locationApi } from '../apis/locationApi';
import { roomApi } from '../apis/roomApi';
import { AirbnbMark } from '../components/common/AirbnbMark';
import { HostPolicyModal } from '../components/common/HostPolicyModal';
import { HostVietQrPreview } from '../components/host/HostVietQrPreview';
import {
  HostOnboardingWizard,
  type HostOnboardingDraft,
} from '../components/host/HostOnboardingWizard';
import { buildAddressDetail, validateStep1HostForm } from '../constants/hostOnboarding';
import { getDefaultPostalCode, resolveProvince34 } from '../constants/vietnamLocations';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { updateStoredUser } from '../store/authSlice';
import type { HostProfile, PendingHostRoom } from '../types/activity';
import type { LocationItem } from '../types/location';
import type { User } from '../types/user';
import { formatDateDisplay, formatDateTimeDisplay, formatPrice } from '../utils/format';
import {
  getHostReapplyCooldown,
  HOST_REJECTION_COOLDOWN_DAYS,
  isPlaceholderPhone,
  parseHostStatusFromRole,
  syncHostRoleToServer,
  syncMyHostProfileFromServer,
} from '../utils/hostSync';
import { HOST_PROFILES_CHANGED_EVENT, storage } from '../utils/storage';
import {
  isValidBankAccount,
  sanitizeBankAccountInput,
  VIETQR_BANK_OPTIONS,
} from '../utils/vietqr';

const ESTIMATED_NIGHTLY_USD = 55;

const createInitialDraft = (
  user: User | null,
  hostProfile: HostProfile | null,
  defaultLocationId = 1,
): HostOnboardingDraft => {
  const savedDraft = storage.getHostOnboardingDraft<HostOnboardingDraft>(user?.id);
  if (savedDraft) {
    const cleanedHostForm = {
      ...savedDraft.hostForm,
      phone: isPlaceholderPhone(savedDraft.hostForm.phone) ? '' : savedDraft.hostForm.phone,
    };
    const resolvedSavedProvince = resolveProvince34(savedDraft.addressForm.city);
    const cleanedAddressForm = {
      ...savedDraft.addressForm,
      city: resolvedSavedProvince?.name || savedDraft.addressForm.city,
      postalCode:
        savedDraft.addressForm.postalCode ||
        (resolvedSavedProvince ? resolvedSavedProvince.postalCode : ''),
    };
    const isStep1Valid = Object.keys(validateStep1HostForm(cleanedHostForm)).length === 0;
    return {
      ...savedDraft,
      step: isStep1Valid ? savedDraft.step : 1,
      hostForm: cleanedHostForm,
      addressForm: cleanedAddressForm,
    };
  }

  const defaultProvince =
    resolveProvince34(hostProfile?.addressDetail?.city || hostProfile?.city)?.name ||
    'Thành phố Hồ Chí Minh';

  const initialPhone = !isPlaceholderPhone(hostProfile?.phone)
    ? hostProfile!.phone
    : !isPlaceholderPhone(user?.phone)
      ? user!.phone
      : '';

  const initialIdentity =
    hostProfile?.identityNumber && /^\d{9,12}$/.test(hostProfile.identityNumber.trim())
      ? hostProfile.identityNumber.trim()
      : '';
  const initialBankAccount =
    hostProfile?.bankAccount && isValidBankAccount(hostProfile.bankAccount)
      ? hostProfile.bankAccount.trim()
      : '';

  return {
    step: 1,
    hostForm: {
      fullName: hostProfile?.fullName || user?.name || '',
      phone: initialPhone,
      identityNumber: initialIdentity,
      city: hostProfile?.city || defaultProvince,
      propertyType: hostProfile?.propertyType || 'entire_home',
      propertyCategory: hostProfile?.propertyCategory || 'Nhà',
      roomAccessType: hostProfile?.roomAccessType || 'entire_home',
      bankName: hostProfile?.bankName || 'Vietcombank',
      bankAccount: initialBankAccount,
      bio: hostProfile?.bio || '',
      agreedPolicy: false,
    },
    addressForm: {
      country: hostProfile?.addressDetail?.country || 'Việt Nam',
      street: hostProfile?.addressDetail?.street || '',
      ward: hostProfile?.addressDetail?.ward || '',
      district: hostProfile?.addressDetail?.district || '',
      city: defaultProvince,
      postalCode: hostProfile?.addressDetail?.postalCode || getDefaultPostalCode(defaultProvince),
      exactLocationOnMap: hostProfile?.exactLocationOnMap ?? true,
    },
    createFirstRoom: true,
    roomForm: {
      tenPhong: '',
      maViTri: defaultLocationId,
      giaTien: 65,
      khach: 2,
      phongNgu: 1,
      giuong: 1,
      phongTam: 1,
      bedroomLock: hostProfile?.bedroomLock ?? null,
      bookingMode: hostProfile?.bookingMode || 'instant',
      hinhAnh:
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
      moTa: '',
      amenities: {
        wifi: true,
        dieuHoa: true,
        bep: true,
        mayGiat: true,
        tivi: true,
        doXe: true,
        hoBoi: false,
        banLa: true,
        banUi: false,
      },
      safetyAmenities: hostProfile?.safetyAmenities || ['Máy báo khói', 'Bình chữa cháy'],
      highlights: hostProfile?.highlights || ['Yên bình', 'Trung tâm thành phố'],
    },
  };
};

export function BecomeHostPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);
  const userRef = useRef(user);
  userRef.current = user;

  const [nightsPerMonth, setNightsPerMonth] = useState(14);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [hostProfile, setHostProfile] = useState<HostProfile | null>(() =>
    storage.getHostProfile(user?.id),
  );
  const [resubmitMode, setResubmitMode] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [draft, setDraft] = useState<HostOnboardingDraft>(() =>
    createInitialDraft(user, storage.getHostProfile(user?.id)),
  );

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const effectiveStatus = hostProfile?.status || parseHostStatusFromRole(user?.role);
  const isApprovedHost = Boolean(isAdmin || effectiveStatus === 'approved');
  const reapplyCooldown = getHostReapplyCooldown(hostProfile, nowMs);

  useEffect(() => {
    const profile = storage.getHostProfile(user?.id);
    setHostProfile(profile);
    setDraft(createInitialDraft(userRef.current, profile));

    const currentUser = userRef.current;
    if (!currentUser || currentUser.role?.toUpperCase() === 'ADMIN') return;

    const refreshFromServer = () => {
      const targetUser = userRef.current;
      if (!targetUser) return;
      setNowMs(Date.now());
      void syncMyHostProfileFromServer(targetUser).then(({ hostProfile: synced, updatedUser }) => {
        setHostProfile(synced);
        if (updatedUser) dispatch(updateStoredUser(updatedUser));
      });
    };

    refreshFromServer();
    const handleLocalChange = () => {
      setHostProfile(storage.getHostProfile(userRef.current?.id));
    };

    window.addEventListener(HOST_PROFILES_CHANGED_EVENT, handleLocalChange);
    window.addEventListener('storage', handleLocalChange);
    window.addEventListener('focus', refreshFromServer);
    return () => {
      window.removeEventListener(HOST_PROFILES_CHANGED_EVENT, handleLocalChange);
      window.removeEventListener('storage', handleLocalChange);
      window.removeEventListener('focus', refreshFromServer);
    };
  }, [user?.id, dispatch]);

  useEffect(() => {
    if (hostProfile?.status !== 'rejected') return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [hostProfile?.status]);

  useEffect(() => {
    locationApi
      .getAll()
      .then((list) => {
        setLocations(list);
        if (list.length > 0) {
          setDraft((prev) => ({
            ...prev,
            roomForm: {
              ...prev.roomForm,
              maViTri: prev.roomForm.maViTri || list[0].id,
            },
          }));
        }
      })
      .catch(() => setLocations([]));
  }, []);

  const estimatedMonthly = nightsPerMonth * ESTIMATED_NIGHTLY_USD;

  const handleSaveDraftAndExit = () => {
    if (user) {
      storage.saveHostOnboardingDraft(user.id, draft);
      toast.success('Đã lưu nháp tiến trình đăng ký Host!');
    }
    navigate(ROUTES.HOME);
  };

  const handleSubmitRegistration = async () => {
    if (!user) return;

    const activeCooldown = getHostReapplyCooldown(hostProfile);
    if (!isAdmin && activeCooldown?.isBlocked) {
      toast.error(
        `Hồ sơ bị từ chối cần chờ đủ ${HOST_REJECTION_COOLDOWN_DAYS} ngày. Bạn có thể đăng ký lại sau ${activeCooldown.remainingText} (${formatDateTimeDisplay(activeCooldown.canReapplyAt)}).`,
      );
      setResubmitMode(false);
      return;
    }

    const { hostForm, addressForm, createFirstRoom, roomForm } = draft;

    const step1Errors = validateStep1HostForm(hostForm);
    const firstStep1Error = Object.values(step1Errors)[0];
    if (firstStep1Error) {
      toast.error(`Vui lòng hoàn tất Bước 1: ${firstStep1Error}`);
      setDraft((prev) => ({ ...prev, step: 1 }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!hostForm.agreedPolicy) {
      toast.error('Vui lòng đồng ý với điều khoản và tiêu chuẩn đón tiếp của Host');
      return;
    }

    if (createFirstRoom && !roomForm.tenPhong.trim()) {
      toast.error('Vui lòng nhập tên chỗ ở đầu tiên hoặc bỏ chọn đăng phòng ngay');
      return;
    }

    const addressDetail = buildAddressDetail(addressForm);

    try {
      setSubmitting(true);
      const createdRoomIds: number[] = hostProfile?.roomIds ? [...hostProfile.roomIds] : [];
      let pendingRoom: PendingHostRoom | undefined;

      if (createFirstRoom) {
        const roomPayload = {
          tenPhong: roomForm.tenPhong.trim(),
          khach: roomForm.khach,
          phongNgu: roomForm.phongNgu,
          giuong: roomForm.giuong,
          phongTam: roomForm.phongTam,
          moTa:
            roomForm.moTa.trim() ||
            `${hostForm.propertyCategory} · Chỗ ở tiện nghi, sạch sẽ được đăng ký trực tiếp bởi Chủ nhà Airbnb.`,
          giaTien: roomForm.giaTien,
          ...roomForm.amenities,
          maViTri: roomForm.maViTri,
          hinhAnh: roomForm.hinhAnh.trim(),
        };

        if (isAdmin) {
          let firstCreatedRoomId: number | undefined;
          try {
            const createdRoom = await roomApi.create({ ...roomPayload, id: 0 });
            if (createdRoom?.id) {
              firstCreatedRoomId = createdRoom.id;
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
            firstCreatedRoomId = localId;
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

          if (firstCreatedRoomId) {
            storage.saveRoomExtraMeta({
              roomId: firstCreatedRoomId,
              propertyCategory: hostForm.propertyCategory,
              roomAccessType: hostForm.roomAccessType,
              addressDetail,
              exactLocationOnMap: addressForm.exactLocationOnMap,
              bedroomLock: Boolean(roomForm.bedroomLock),
              bookingMode: roomForm.bookingMode,
              safetyAmenities: roomForm.safetyAmenities,
              highlights: roomForm.highlights,
            });
          }
        } else {
          // Non-admin Hosts must be approved by Admin first; hold room details as pending proposal rather than publishing early.
          pendingRoom = {
            ...roomPayload,
            bedroomLock: roomForm.bedroomLock,
            bookingMode: roomForm.bookingMode,
            safetyAmenities: roomForm.safetyAmenities,
            highlights: roomForm.highlights,
            propertyCategory: hostForm.propertyCategory,
            roomAccessType: hostForm.roomAccessType,
            addressDetail,
            exactLocationOnMap: addressForm.exactLocationOnMap,
          };
        }
      }

      const newProfile: HostProfile = {
        userId: user.id,
        fullName: hostForm.fullName.trim(),
        email: user.email,
        phone: hostForm.phone.trim(),
        identityNumber: hostForm.identityNumber.trim(),
        city: addressForm.city.trim() || hostForm.city,
        propertyType: hostForm.propertyType,
        propertyCategory: hostForm.propertyCategory,
        roomAccessType: hostForm.roomAccessType,
        addressDetail,
        exactLocationOnMap: addressForm.exactLocationOnMap,
        bedroomLock: Boolean(roomForm.bedroomLock),
        bookingMode: roomForm.bookingMode,
        safetyAmenities: roomForm.safetyAmenities,
        highlights: roomForm.highlights,
        pendingRoom,
        bankName: hostForm.bankName,
        bankAccount: sanitizeBankAccountInput(hostForm.bankAccount),
        bio: hostForm.bio.trim(),
        roomIds: createdRoomIds,
        status: isAdmin ? 'approved' : 'pending',
        registeredAt: new Date().toISOString(),
      };

      storage.saveHostProfile(newProfile);
      storage.reclaimUnapprovedHostRooms(user.id);
      storage.clearHostOnboardingDraft(user.id);
      setHostProfile(storage.getHostProfile(user.id) || newProfile);
      setResubmitMode(false);

      if (!isAdmin) {
        const syncedUser = await syncHostRoleToServer(user, newProfile.status, newProfile);
        if (syncedUser) {
          const syncedProfile: HostProfile = {
            ...(storage.getHostProfile(user.id) || newProfile),
            syncedToServer: true,
          };
          storage.saveHostProfile(syncedProfile);
          setHostProfile(syncedProfile);
          dispatch(
            updateStoredUser({
              ...user,
              name: syncedProfile.fullName || user.name,
              phone: syncedProfile.phone,
              role: syncedUser.role,
            }),
          );
        }
      } else {
        const syncedAdminHost: HostProfile = { ...newProfile, syncedToServer: true };
        storage.saveHostProfile(syncedAdminHost);
        setHostProfile(syncedAdminHost);
      }

      toast.success(
        isAdmin
          ? 'Đã kích hoạt quyền Host!'
          : createFirstRoom
            ? 'Đã gửi hồ sơ Host kèm thông tin chỗ ở dự kiến! Sau khi Admin duyệt, bạn mới có thể đăng phòng.'
            : 'Đã gửi hồ sơ đăng ký Host & đồng bộ lên Admin chờ phê duyệt.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const showWizard = Boolean(
    user && (!hostProfile || (resubmitMode && !reapplyCooldown?.isBlocked)) && !isAdmin,
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Standalone Top Bar (no shared MainLayout Header/Footer) */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-white/95 px-6 py-4 backdrop-blur-xs sm:px-10">
        <button
          type="button"
          onClick={showWizard ? handleSaveDraftAndExit : () => navigate(ROUTES.HOME)}
          aria-label="Về trang chủ Airbnb"
          className="inline-flex items-center gap-2 text-neutral-950 transition hover:opacity-75"
        >
          <AirbnbMark className="h-8 w-8" />
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPolicyModalOpen(true)}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 transition hover:border-neutral-900"
          >
            Bạn có thắc mắc?
          </button>
          {showWizard ? (
            <button
              type="button"
              onClick={handleSaveDraftAndExit}
              className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 transition hover:border-neutral-900"
            >
              Lưu và thoát
            </button>
          ) : (
            <Link
              to={ROUTES.HOME}
              className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 transition hover:border-neutral-900"
            >
              Về trang chủ
            </Link>
          )}
        </div>
      </header>

      {showWizard && user ? (
        <HostOnboardingWizard
          draft={draft}
          locations={locations}
          banks={VIETQR_BANK_OPTIONS}
          currency={currency}
          submitting={submitting}
          onChangeDraft={setDraft}
          onOpenPolicy={() => setPolicyModalOpen(true)}
          onSubmit={() => void handleSubmitRegistration()}
        />
      ) : (
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-8">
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
                    Việc đăng nhà, trải nghiệm và dịch vụ thuộc về tài khoản Chủ nhà (Host).
                  </p>
                  <Link
                    to={ROUTES.HOME}
                    className="mt-3 inline-flex items-center gap-2 rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-neutral-800"
                  >
                    Về trang chủ <ArrowRight className="h-3.5 w-3.5" />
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
                    Bạn đã có quyền Chủ nhà. Truy cập Trung tâm Chủ nhà để đăng nhà, trải nghiệm,
                    dịch vụ và quản lý chỗ ở.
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
            <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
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
              <HostVietQrPreview
                compact
                bankName={hostProfile.bankName}
                bankAccount={hostProfile.bankAccount}
                accountHolder={hostProfile.fullName}
                title="Mã VietQR nhận tiền đã đăng ký"
              />
            </div>
          ) : hostProfile?.status === 'rejected' && !resubmitMode ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
              <div className="flex items-start gap-3">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-rose-950">
                    Hồ sơ đăng ký Host chưa được phê duyệt
                  </h3>
                  <p className="mt-1 text-xs text-rose-800">
                    Lý do: <strong>{hostProfile.rejectionReason || 'Thông tin chưa đầy đủ'}</strong>
                  </p>
                  <p className="mt-1 text-xs text-rose-700">
                    Thời điểm bị từ chối:{' '}
                    <strong>
                      {formatDateTimeDisplay(hostProfile.reviewedAt || hostProfile.registeredAt)}
                    </strong>
                  </p>

                  {reapplyCooldown?.isBlocked ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-rose-200 bg-white/80 p-3 text-xs text-rose-900">
                      <p className="font-semibold">
                        Theo quy định, hồ sơ bị từ chối phải chờ đủ{' '}
                        {HOST_REJECTION_COOLDOWN_DAYS} ngày mới được đăng ký lại.
                      </p>
                      <p>
                        Thời gian chờ còn lại: <strong>{reapplyCooldown.remainingText}</strong> (được
                        đăng ký lại từ{' '}
                        <strong>{formatDateTimeDisplay(reapplyCooldown.canReapplyAt)}</strong>).
                      </p>
                      <button
                        type="button"
                        disabled
                        className="mt-1 inline-flex cursor-not-allowed items-center gap-1.5 rounded-full bg-neutral-300 px-4 py-2 text-xs font-bold text-neutral-600"
                      >
                        <Clock className="h-3.5 w-3.5" /> Chờ đủ 2 ngày để đăng ký lại
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-semibold text-emerald-700">
                        Đã đủ thời gian chờ {HOST_REJECTION_COOLDOWN_DAYS} ngày — bạn có thể chỉnh
                        sửa và gửi lại hồ sơ.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setResubmitMode(true);
                          setDraft((prev) => ({ ...prev, step: 1 }));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#FF385C] px-4 py-2 text-xs font-bold text-white hover:bg-[#E31C5F]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Chỉnh sửa & Gửi lại hồ sơ
                      </button>
                    </div>
                  )}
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
        </main>
      )}
      <HostPolicyModal
        open={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
        onAgree={() =>
          setDraft((prev) => ({
            ...prev,
            hostForm: { ...prev.hostForm, agreedPolicy: true },
          }))
        }
      />
    </div>
  );
}
