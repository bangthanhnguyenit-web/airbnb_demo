import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  BOOKING_MODE_OPTIONS,
  formatFullAddress,
  HOST_SAFETY_ITEMS,
  PROPERTY_CATEGORY_OPTIONS,
  ROOM_ACCESS_LABELS,
  ROOM_ACCESS_OPTIONS,
  ROOM_HIGHLIGHT_TAGS,
  SAMPLE_ROOM_IMAGES,
  validateStep1HostForm,
} from '../../constants/hostOnboarding';
import {
  COUNTRY_OPTIONS,
  fetchWardsForProvince,
  getDefaultPostalCode,
  getFallbackWardsForProvince,
  getProvince34Options,
  resolveProvince34,
} from '../../constants/vietnamLocations';
import type {
  BookingMode,
  HostProfile,
  RoomAccessType,
} from '../../types/activity';
import type { LocationItem } from '../../types/location';
import type { AmenityKey } from '../../types/room';
import { AMENITIES_META } from '../../utils/amenities';
import { formatPrice } from '../../utils/format';
import { sanitizeBankAccountInput } from '../../utils/vietqr';
import { CurrencyPriceInput } from '../common/CurrencyPriceInput';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { HostVietQrPreview } from './HostVietQrPreview';
import type { CurrencyCode } from '../../store/currencySlice';

export interface HostOnboardingDraft {
  step: number;
  hostForm: {
    fullName: string;
    phone: string;
    identityNumber: string;
    city: string;
    propertyType: HostProfile['propertyType'];
    propertyCategory: string;
    roomAccessType: RoomAccessType;
    bankName: string;
    bankAccount: string;
    bio: string;
    agreedPolicy: boolean;
  };
  addressForm: {
    country: string;
    street: string;
    ward: string;
    district: string;
    city: string;
    postalCode: string;
    exactLocationOnMap: boolean;
  };
  createFirstRoom: boolean;
  roomForm: {
    tenPhong: string;
    maViTri: number;
    giaTien: number;
    khach: number;
    phongNgu: number;
    giuong: number;
    phongTam: number;
    bedroomLock: boolean | null;
    bookingMode: BookingMode;
    hinhAnh: string;
    moTa: string;
    amenities: Record<AmenityKey, boolean>;
    safetyAmenities: string[];
    highlights: string[];
  };
}

interface HostOnboardingWizardProps {
  draft: HostOnboardingDraft;
  locations: LocationItem[];
  banks: string[];
  currency: CurrencyCode;
  submitting: boolean;
  onChangeDraft: (updater: (prev: HostOnboardingDraft) => HostOnboardingDraft) => void;
  onOpenPolicy: () => void;
  onSubmit: () => void;
}

const TOTAL_STEPS = 8;
const CUSTOM_SELECT_VALUE = '__CUSTOM__';

interface SelectWithCustomOptionProps {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  emptyOptionLabel?: string;
  onChange: (nextValue: string) => void;
}

function SelectWithCustomOption({
  label,
  value,
  options,
  placeholder,
  emptyOptionLabel = '-- Chọn --',
  onChange,
}: SelectWithCustomOptionProps) {
  const [customMode, setCustomMode] = useState(false);

  const normalizedOptions = useMemo(() => {
    const trimmed = value.trim();
    if (trimmed && !options.includes(trimmed)) {
      return [trimmed, ...options];
    }
    return options;
  }, [options, value]);

  if (customMode) {
    return (
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-neutral-700">{label}</label>
          <button
            type="button"
            onClick={() => setCustomMode(false)}
            className="text-[11px] font-semibold text-[#FF385C] hover:underline"
          >
            Chọn từ danh sách
          </button>
        </div>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
        />
      </div>
    );
  }

  return (
    <div>
      <label className="mb-1 block text-xs font-semibold text-neutral-700">{label}</label>
      <select
        value={value}
        onChange={(e) => {
          const picked = e.target.value;
          if (picked === CUSTOM_SELECT_VALUE) {
            setCustomMode(true);
            return;
          }
          onChange(picked);
        }}
        className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
      >
        <option value="">{emptyOptionLabel}</option>
        {normalizedOptions.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
        <option value={CUSTOM_SELECT_VALUE}>Khác (tự nhập tay)...</option>
      </select>
    </div>
  );
}

/** Multi-step Airbnb-style full-page Host onboarding wizard covering KYC, property type, address verification, basics, amenities, and pricing. */
export function HostOnboardingWizard({
  draft,
  locations,
  banks,
  currency,
  submitting,
  onChangeDraft,
  onOpenPolicy,
  onSubmit,
}: HostOnboardingWizardProps) {
  const { step, hostForm, addressForm, createFirstRoom, roomForm } = draft;
  const [step1Attempted, setStep1Attempted] = useState(false);

  const step1Errors = useMemo(() => validateStep1HostForm(hostForm), [hostForm]);
  const step1MissingCount = Object.keys(step1Errors).length;
  const isStep1Complete = step1MissingCount === 0;

  const isVietnamAddress = !addressForm.country || addressForm.country === 'Việt Nam';
  const matchedProvince = useMemo(
    () => (isVietnamAddress ? resolveProvince34(addressForm.city) : undefined),
    [isVietnamAddress, addressForm.city],
  );
  const provinceOptions = useMemo(
    () => (isVietnamAddress ? getProvince34Options() : []),
    [isVietnamAddress],
  );
  const [loadedWardsMap, setLoadedWardsMap] = useState<Record<number, string[]>>({});
  const loadingWards = Boolean(
    isVietnamAddress && matchedProvince && !loadedWardsMap[matchedProvince.code],
  );

  useEffect(() => {
    if (!isVietnamAddress || !matchedProvince) return;
    if (loadedWardsMap[matchedProvince.code]) return;

    let active = true;
    void fetchWardsForProvince(matchedProvince.name).then((wards) => {
      if (!active) return;
      setLoadedWardsMap((prev) => ({
        ...prev,
        [matchedProvince.code]: wards,
      }));
    });
    return () => {
      active = false;
    };
  }, [isVietnamAddress, matchedProvince, loadedWardsMap]);

  const wardOptions = useMemo(() => {
    if (!isVietnamAddress) return [];
    if (!matchedProvince) return getFallbackWardsForProvince(addressForm.city);
    return loadedWardsMap[matchedProvince.code] || matchedProvince.fallbackWards;
  }, [isVietnamAddress, matchedProvince, loadedWardsMap, addressForm.city]);

  const selectedCityValue = matchedProvince?.name || addressForm.city;

  const fullAddress = formatFullAddress(addressForm);
  const selectedLocation = locations.find((l) => l.id === roomForm.maViTri);
  const mapQuery =
    fullAddress ||
    (selectedLocation
      ? `${selectedLocation.tenViTri}, ${selectedLocation.tinhThanh}, Việt Nam`
      : 'Ho Chi Minh City, Vietnam');

  const setStep = (nextStep: number) => {
    onChangeDraft((prev) => ({
      ...prev,
      step: Math.min(TOTAL_STEPS, Math.max(1, nextStep)),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateCurrentStep = (): boolean => {
    if (step === 1) {
      setStep1Attempted(true);
      const firstError = Object.values(step1Errors)[0];
      if (firstError) {
        toast.error(firstError);
        return false;
      }
      setStep1Attempted(false);
    }

    if (step === 4) {
      if (!addressForm.city.trim()) {
        toast.error('Vui lòng chọn Thành phố / Tỉnh');
        return false;
      }
      if (isVietnamAddress && !addressForm.ward.trim()) {
        toast.error('Vui lòng chọn Phường / Xã / Đặc khu');
        return false;
      }
      if (!addressForm.street.trim()) {
        toast.error('Vui lòng nhập số nhà, tên đường để xác nhận địa chỉ');
        return false;
      }
    }

    if (step === 5 && roomForm.bedroomLock === null) {
      toast.error('Vui lòng chọn Có hoặc Không cho câu hỏi ổ khóa phòng ngủ');
      return false;
    }

    if (step === 7 && createFirstRoom && !roomForm.tenPhong.trim()) {
      toast.error('Vui lòng nhập tiêu đề chỗ ở của bạn');
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep(step + 1);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (step < TOTAL_STEPS) {
      handleNext();
      return;
    }
    onSubmit();
  };

  const toggleHighlight = (tag: string) => {
    onChangeDraft((prev) => {
      const exists = prev.roomForm.highlights.includes(tag);
      const next = exists
        ? prev.roomForm.highlights.filter((item) => item !== tag)
        : prev.roomForm.highlights.length >= 3
          ? [...prev.roomForm.highlights.slice(1), tag]
          : [...prev.roomForm.highlights, tag];
      return {
        ...prev,
        roomForm: { ...prev.roomForm, highlights: next },
      };
    });
  };

  const toggleSafetyItem = (label: string) => {
    onChangeDraft((prev) => {
      const exists = prev.roomForm.safetyAmenities.includes(label);
      const next = exists
        ? prev.roomForm.safetyAmenities.filter((item) => item !== label)
        : [...prev.roomForm.safetyAmenities, label];
      return {
        ...prev,
        roomForm: { ...prev.roomForm, safetyAmenities: next },
      };
    });
  };

  const phase1Progress = Math.min(100, (Math.min(step, 5) / 5) * 100);
  const phase2Progress = step <= 5 ? 0 : Math.min(100, ((Math.min(step, 7) - 5) / 2) * 100);
  const phase3Progress = step < 8 ? 0 : 100;

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-1 flex-col bg-white">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-8 sm:px-8 sm:py-10">
        <p className="mb-3 text-xs font-semibold tracking-wide text-neutral-400">
          Bước {step}/{TOTAL_STEPS} ·{' '}
          {step <= 5
            ? 'Giới thiệu chỗ ở của bạn'
            : step <= 7
              ? 'Làm cho chỗ ở trở nên nổi bật'
              : 'Hoàn tất & Gửi duyệt'}
        </p>
        {/* Step 1: Host Identity & Bank */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold text-neutral-950">
                    Xác minh thông tin Chủ nhà &amp; Tài khoản nhận tiền
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500">
                    Thông tin cơ bản bắt buộc (<span className="font-bold text-rose-600">*</span>)
                    để Admin xét duyệt hồ sơ và tạo mã VietQR nhận thanh toán cho phòng của bạn.
                  </p>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-bold ${
                    isStep1Complete
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {isStep1Complete
                    ? 'Đã đủ thông tin bắt buộc'
                    : `Còn ${step1MissingCount}/5 mục bắt buộc`}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Họ tên chủ nhà *
                  </label>
                  <input
                    type="text"
                    required
                    value={hostForm.fullName}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        hostForm: { ...p.hostForm, fullName: e.target.value },
                      }))
                    }
                    placeholder="Nguyễn Văn A"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${
                      step1Attempted && step1Errors.fullName
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-neutral-300'
                    }`}
                  />
                  {step1Attempted && step1Errors.fullName && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{step1Errors.fullName}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    type="tel"
                    required
                    value={hostForm.phone}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        hostForm: { ...p.hostForm, phone: e.target.value },
                      }))
                    }
                    placeholder="Ví dụ: 0912345678"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${
                      step1Attempted && step1Errors.phone
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-neutral-300'
                    }`}
                  />
                  {step1Attempted && step1Errors.phone && (
                    <p className="mt-1 text-xs font-medium text-rose-600">{step1Errors.phone}</p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Số CCCD / CMND *
                  </label>
                  <input
                    type="text"
                    required
                    value={hostForm.identityNumber}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        hostForm: { ...p.hostForm, identityNumber: e.target.value },
                      }))
                    }
                    placeholder="079099001234"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${
                      step1Attempted && step1Errors.identityNumber
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-neutral-300'
                    }`}
                  />
                  {step1Attempted && step1Errors.identityNumber && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {step1Errors.identityNumber}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Ngân hàng nhận tiền (VietQR) *
                  </label>
                  <select
                    value={hostForm.bankName}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        hostForm: { ...p.hostForm, bankName: e.target.value },
                      }))
                    }
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm ${
                      step1Attempted && step1Errors.bankName
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-neutral-300'
                    }`}
                  >
                    {banks.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Số tài khoản ngân hàng *
                  </label>
                  <input
                    type="text"
                    required
                    value={hostForm.bankAccount}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        hostForm: {
                          ...p.hostForm,
                          bankAccount: sanitizeBankAccountInput(e.target.value),
                        },
                      }))
                    }
                    placeholder="1029384756"
                    className={`w-full rounded-xl border px-3.5 py-2.5 font-mono text-sm ${
                      step1Attempted && step1Errors.bankAccount
                        ? 'border-rose-400 bg-rose-50/30'
                        : 'border-neutral-300'
                    }`}
                  />
                  {step1Attempted && step1Errors.bankAccount && (
                    <p className="mt-1 text-xs font-medium text-rose-600">
                      {step1Errors.bankAccount}
                    </p>
                  )}
                </div>
              </div>

              <HostVietQrPreview
                bankName={hostForm.bankName}
                bankAccount={hostForm.bankAccount}
                accountHolder={hostForm.fullName}
              />

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  Giới thiệu ngắn với khách (không bắt buộc)
                </label>
                <textarea
                  rows={2}
                  value={hostForm.bio}
                  onChange={(e) =>
                    onChangeDraft((p) => ({
                      ...p,
                      hostForm: { ...p.hostForm, bio: e.target.value },
                    }))
                  }
                  placeholder="Ví dụ: Mình là người bản địa yêu thích du lịch, luôn sẵn sàng hỗ trợ bạn trong suốt kỳ nghỉ..."
                  className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                />
              </div>
            </div>
          )}

          {/* Step 2: Property Category Grid (Screenshot 1) */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
                  Điều nào sau đây mô tả chính xác nhất về chỗ ở của bạn?
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PROPERTY_CATEGORY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = hostForm.propertyCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          hostForm: {
                            ...p.hostForm,
                            propertyCategory: opt.id,
                            propertyType: opt.legacyType,
                          },
                        }))
                      }
                      className={`flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-2 border-neutral-950 bg-neutral-50 shadow-xs'
                          : 'border-neutral-200 bg-white hover:border-neutral-900'
                      }`}
                    >
                      <Icon className="h-6 w-6 text-neutral-900" />
                      <span className="text-sm font-semibold text-neutral-900">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Room Access Type (Screenshot 2) */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
                  Khách sẽ được sử dụng loại chỗ ở nào?
                </h2>
              </div>

              <div className="space-y-3.5">
                {ROOM_ACCESS_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = hostForm.roomAccessType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          hostForm: { ...p.hostForm, roomAccessType: opt.id },
                        }))
                      }
                      className={`flex w-full items-center justify-between gap-4 rounded-2xl border p-5 text-left transition ${
                        active
                          ? 'border-2 border-neutral-950 bg-neutral-50/70'
                          : 'border-neutral-200 bg-white hover:border-neutral-900'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-base font-bold text-neutral-950">{opt.title}</p>
                        <p className="text-xs leading-relaxed text-neutral-600 sm:text-sm">
                          {opt.description}
                        </p>
                      </div>
                      <Icon className="h-7 w-7 shrink-0 text-neutral-800" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Address Confirmation & Map Visibility (Screenshot 3) */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
                  Xác nhận địa chỉ &amp; Chọn cách hiển thị vị trí của bạn trên bản đồ cho khách
                </h2>
                <p className="mt-2 text-sm text-neutral-600">
                  Chúng tôi chỉ chia sẻ địa chỉ của bạn sau khi khách đặt phòng. Trước thời điểm đó,
                  họ sẽ chỉ thấy vị trí gần đúng.
                </p>
              </div>

              <div className="grid gap-3.5 rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Khu vực hiển thị trên hệ thống
                  </label>
                  <select
                    value={roomForm.maViTri}
                    onChange={(e) => {
                      const locId = Number(e.target.value);
                      const loc = locations.find((item) => item.id === locId);
                      onChangeDraft((p) => {
                        const matched = resolveProvince34(loc?.tinhThanh || p.addressForm.city);
                        const nextCity = matched?.name || loc?.tinhThanh || p.addressForm.city;
                        return {
                          ...p,
                          hostForm: {
                            ...p.hostForm,
                            city: nextCity,
                          },
                          addressForm: {
                            ...p.addressForm,
                            country: 'Việt Nam',
                            city: nextCity,
                            district: '',
                            ward: '',
                            postalCode: matched?.postalCode || getDefaultPostalCode(nextCity),
                          },
                          roomForm: { ...p.roomForm, maViTri: locId },
                        };
                      });
                    }}
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.tenViTri} — {loc.tinhThanh}
                      </option>
                    ))}
                  </select>
                </div>

                <SelectWithCustomOption
                  label="Quốc gia / Khu vực"
                  value={addressForm.country}
                  options={COUNTRY_OPTIONS}
                  placeholder="Việt Nam"
                  emptyOptionLabel="-- Chọn quốc gia --"
                  onChange={(nextCountry) =>
                    onChangeDraft((p) => ({
                      ...p,
                      addressForm: { ...p.addressForm, country: nextCountry },
                    }))
                  }
                />

                <SelectWithCustomOption
                  label="Thành phố / Tỉnh (34 tỉnh/thành) *"
                  value={selectedCityValue}
                  options={provinceOptions}
                  placeholder="Thành phố Hồ Chí Minh"
                  emptyOptionLabel="-- Chọn Thành phố / Tỉnh --"
                  onChange={(nextCity) =>
                    onChangeDraft((p) => ({
                      ...p,
                      hostForm: { ...p.hostForm, city: nextCity },
                      addressForm: {
                        ...p.addressForm,
                        city: nextCity,
                        district: '',
                        ward: '',
                        postalCode: getDefaultPostalCode(nextCity) || p.addressForm.postalCode,
                      },
                    }))
                  }
                />

                <SelectWithCustomOption
                  label={
                    isVietnamAddress ? 'Phường / Xã / Đặc khu *' : 'Phường / Xã / Khu vực'
                  }
                  value={addressForm.ward}
                  options={wardOptions}
                  placeholder="Ví dụ: Phường Bình Hưng Hòa"
                  emptyOptionLabel={
                    loadingWards
                      ? '-- Đang tải danh sách Phường / Xã --'
                      : '-- Chọn Phường / Xã / Đặc khu --'
                  }
                  onChange={(nextWard) =>
                    onChangeDraft((p) => ({
                      ...p,
                      addressForm: { ...p.addressForm, ward: nextWard },
                    }))
                  }
                />

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Số nhà, tên đường (Địa chỉ cụ thể) *
                  </label>
                  <input
                    type="text"
                    value={addressForm.street}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        addressForm: { ...p.addressForm, street: e.target.value },
                      }))
                    }
                    placeholder="Ví dụ: 588 Đường Tân Kỳ Tân Quý"
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Mã bưu chính (nếu có)
                  </label>
                  <input
                    type="text"
                    value={addressForm.postalCode}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        addressForm: { ...p.addressForm, postalCode: e.target.value },
                      }))
                    }
                    placeholder="700000"
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Tòa nhà / Ghi chú địa chỉ (không bắt buộc)
                  </label>
                  <input
                    type="text"
                    value={addressForm.district}
                    onChange={(e) =>
                      onChangeDraft((p) => ({
                        ...p,
                        addressForm: { ...p.addressForm, district: e.target.value },
                      }))
                    }
                    placeholder="Ví dụ: Căn B12.05 hoặc khu dân cư..."
                    className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Map Preview & Exact Location Toggle matching Screenshot 3 */}
              <div className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-100 shadow-sm">
                <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 flex items-center gap-2.5 rounded-2xl bg-white/95 px-4 py-3 text-xs font-semibold text-neutral-900 shadow-md backdrop-blur-xs">
                  <MapPin className="h-4 w-4 shrink-0 text-[#FF385C]" />
                  <span className="truncate">
                    {fullAddress || 'Nhập địa chỉ phía trên để xem bản đồ vị trí chỗ ở'}
                  </span>
                </div>

                <iframe
                  title="Xem trước bản đồ địa chỉ chỗ ở"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                  className="h-72 w-full border-0"
                  loading="lazy"
                />

                <div className="flex items-center justify-between gap-4 border-t border-neutral-200 bg-white px-5 py-4">
                  <div>
                    <p className="text-sm font-bold text-neutral-900">Hiển thị vị trí chính xác</p>
                    <p className="text-xs text-neutral-500">
                      Hiển thị cho khách vị trí chính xác của nhà bạn trên bản đồ trước khi họ đặt.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={addressForm.exactLocationOnMap}
                    aria-label="Hiển thị vị trí chính xác"
                    onClick={() =>
                      onChangeDraft((p) => ({
                        ...p,
                        addressForm: {
                          ...p.addressForm,
                          exactLocationOnMap: !p.addressForm.exactLocationOnMap,
                        },
                      }))
                    }
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                      addressForm.exactLocationOnMap ? 'bg-neutral-950' : 'bg-neutral-300'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 transform items-center justify-center rounded-full bg-white shadow-xs transition ${
                        addressForm.exactLocationOnMap ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    >
                      {addressForm.exactLocationOnMap && (
                        <Check className="h-3 w-3 text-neutral-950" />
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Basics & Bedroom Lock (Screenshot 4) */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950 sm:text-3xl">
                  Hãy bắt đầu từ những điều cơ bản
                </h2>
                <p className="mt-2 text-sm font-semibold text-neutral-800">
                  Bao nhiêu người có thể ở tại đây?
                </p>
              </div>

              <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 px-5">
                {[
                  { key: 'khach' as const, label: 'Khách ở qua đêm', min: 1 },
                  { key: 'phongNgu' as const, label: 'Phòng ngủ', min: 0 },
                  { key: 'giuong' as const, label: 'Giường', min: 1 },
                  { key: 'phongTam' as const, label: 'Phòng tắm', min: 0 },
                ].map((row) => {
                  const val = roomForm[row.key];
                  return (
                    <div key={row.key} className="flex items-center justify-between py-4">
                      <span className="text-sm font-medium text-neutral-900">{row.label}</span>
                      <div className="flex items-center gap-3.5">
                        <button
                          type="button"
                          disabled={val <= row.min}
                          onClick={() =>
                            onChangeDraft((p) => ({
                              ...p,
                              roomForm: {
                                ...p.roomForm,
                                [row.key]: Math.max(row.min, p.roomForm[row.key] - 1),
                              },
                            }))
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold text-neutral-950">
                          {val}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeDraft((p) => ({
                              ...p,
                              roomForm: {
                                ...p.roomForm,
                                [row.key]: p.roomForm[row.key] + 1,
                              },
                            }))
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 border-t border-neutral-200 pt-5">
                <p className="text-base font-bold text-neutral-900">
                  Có phải mỗi phòng ngủ đều có một ổ khóa?
                </p>
                <div className="space-y-2.5">
                  {[
                    { value: true, label: 'Có' },
                    { value: false, label: 'Không' },
                  ].map((opt) => (
                    <label
                      key={opt.label}
                      className="flex cursor-pointer items-center gap-3 text-sm font-medium text-neutral-800"
                    >
                      <input
                        type="radio"
                        name="bedroomLock"
                        checked={roomForm.bedroomLock === opt.value}
                        onChange={() =>
                          onChangeDraft((p) => ({
                            ...p,
                            roomForm: { ...p.roomForm, bedroomLock: opt.value },
                          }))
                        }
                        className="h-4 w-4 accent-neutral-950"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 6: Amenities & Safety Equipment */}
          {step === 6 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950">
                  Cho khách biết chỗ ở của bạn có những gì?
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Chọn các tiện nghi sẵn có và thiết bị an toàn tại chỗ ở.
                </p>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-neutral-900">Tiện nghi nổi bật</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {AMENITIES_META.map((item) => {
                    const Icon = item.icon;
                    const active = roomForm.amenities[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          onChangeDraft((p) => ({
                            ...p,
                            roomForm: {
                              ...p.roomForm,
                              amenities: {
                                ...p.roomForm.amenities,
                                [item.key]: !p.roomForm.amenities[item.key],
                              },
                            },
                          }))
                        }
                        className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-2 border-neutral-950 bg-neutral-50'
                            : 'border-neutral-200 hover:border-neutral-800'
                        }`}
                      >
                        <Icon className="h-5 w-5 text-neutral-900" />
                        <span className="text-xs font-semibold text-neutral-900">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-5">
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-neutral-900">
                  <ShieldCheck className="h-4 w-4 text-[#FF385C]" /> Trang bị an toàn &amp; PCCC
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {HOST_SAFETY_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = roomForm.safetyAmenities.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSafetyItem(item.id)}
                        className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-200 text-neutral-800 hover:border-neutral-400'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Step 7: Photos, Title & Highlights */}
          {step === 7 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950">
                  Hình ảnh, tiêu đề &amp; mô tả chỗ ở
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Giúp khách hình dung rõ không gian và những điểm đáng nhớ nhất.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-neutral-50 p-3.5 text-sm font-semibold text-neutral-900">
                <input
                  type="checkbox"
                  checked={createFirstRoom}
                  onChange={(e) =>
                    onChangeDraft((p) => ({ ...p, createFirstRoom: e.target.checked }))
                  }
                  className="mt-1 accent-[#FF385C]"
                />
                <span>
                  Khai báo sẵn chỗ ở dự kiến để Admin xét duyệt
                  <span className="mt-0.5 block text-xs font-normal text-neutral-500">
                    Chỗ ở chỉ có thể đăng lên hệ thống sau khi Admin phê duyệt hồ sơ Host.
                  </span>
                </span>
              </label>

              {createFirstRoom && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Tiêu đề chỗ ở *
                    </label>
                    <input
                      type="text"
                      value={roomForm.tenPhong}
                      onChange={(e) =>
                        onChangeDraft((p) => ({
                          ...p,
                          roomForm: { ...p.roomForm, tenPhong: e.target.value },
                        }))
                      }
                      placeholder="Ví dụ: Căn hộ Studio ánh sáng tự nhiên gần trung tâm"
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-neutral-700">
                      Chọn tối đa 3 điểm nổi bật của chỗ ở
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ROOM_HIGHLIGHT_TAGS.map((tag) => {
                        const active = roomForm.highlights.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => toggleHighlight(tag)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                              active
                                ? 'border-neutral-950 bg-neutral-950 text-white'
                                : 'border-neutral-300 text-neutral-700 hover:border-neutral-900'
                            }`}
                          >
                            <Sparkles className="h-3 w-3" />
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      URL ảnh bìa chỗ ở
                    </label>
                    <input
                      type="url"
                      value={roomForm.hinhAnh}
                      onChange={(e) =>
                        onChangeDraft((p) => ({
                          ...p,
                          roomForm: { ...p.roomForm, hinhAnh: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                    />
                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      {SAMPLE_ROOM_IMAGES.map((imgUrl, idx) => (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() =>
                            onChangeDraft((p) => ({
                              ...p,
                              roomForm: { ...p.roomForm, hinhAnh: imgUrl },
                            }))
                          }
                          className={`overflow-hidden rounded-xl border-2 transition ${
                            roomForm.hinhAnh === imgUrl
                              ? 'border-[#FF385C]'
                              : 'border-transparent opacity-75 hover:opacity-100'
                          }`}
                        >
                          <ImageWithFallback
                            src={imgUrl}
                            alt={`Ảnh mẫu ${idx + 1}`}
                            className="h-14 w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-neutral-700">
                      Mô tả chi tiết
                    </label>
                    <textarea
                      rows={3}
                      value={roomForm.moTa}
                      onChange={(e) =>
                        onChangeDraft((p) => ({
                          ...p,
                          roomForm: { ...p.roomForm, moTa: e.target.value },
                        }))
                      }
                      placeholder="Chia sẻ điều bạn yêu thích về không gian và khu vực xung quanh..."
                      className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 8: Booking Mode, Pricing & Final Confirmation */}
          {step === 8 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-neutral-950">
                  Cài đặt đặt phòng, mức giá &amp; Xác nhận gửi duyệt
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Bước cuối cùng trước khi gửi hồ sơ để Admin phê duyệt.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Cài đặt đặt phòng
                </label>
                {BOOKING_MODE_OPTIONS.map((opt) => {
                  const active = roomForm.bookingMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeDraft((p) => ({
                          ...p,
                          roomForm: { ...p.roomForm, bookingMode: opt.id },
                        }))
                      }
                      className={`flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-2 border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 hover:border-neutral-800'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-neutral-900">{opt.title}</p>
                        <p className="mt-0.5 text-xs text-neutral-500">{opt.description}</p>
                      </div>
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          active ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-neutral-300'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {createFirstRoom && (
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
                  <CurrencyPriceInput
                    label="Thiết lập giá mỗi đêm"
                    unitSuffix="/ đêm"
                    valueUsd={roomForm.giaTien}
                    minUsd={1}
                    required
                    onChangeUsd={(nextUsd) =>
                      onChangeDraft((p) => ({
                        ...p,
                        roomForm: { ...p.roomForm, giaTien: nextUsd },
                      }))
                    }
                  />
                  <p className="mt-2 text-xs text-neutral-500">
                    Ước tính thu về sau 10 đêm cho thuê:{' '}
                    <strong className="text-neutral-900">
                      {formatPrice(roomForm.giaTien * 10, currency)}
                    </strong>
                  </p>
                </div>
              )}

              {/* Summary Card */}
              <div className="rounded-2xl border border-neutral-200 bg-white p-4 text-xs text-neutral-700 space-y-1.5">
                <p className="text-sm font-bold text-neutral-900">Tóm tắt hồ sơ đăng ký</p>
                <p>
                  <strong>Chủ nhà:</strong> {hostForm.fullName} · {hostForm.phone} (CCCD:{' '}
                  {hostForm.identityNumber})
                </p>
                <p>
                  <strong>Nhận tiền VietQR:</strong> {hostForm.bankName} — {hostForm.bankAccount}
                </p>
                <p>
                  <strong>Chỗ ở:</strong> {hostForm.propertyCategory} ·{' '}
                  {ROOM_ACCESS_LABELS[hostForm.roomAccessType]}
                </p>
                <p>
                  <strong>Địa chỉ đã xác nhận:</strong> {fullAddress}{' '}
                  ({addressForm.exactLocationOnMap ? 'Hiển thị vị trí chính xác' : 'Vị trí gần đúng'})
                </p>
                <p>
                  <strong>Sức chứa:</strong> {roomForm.khach} khách · {roomForm.phongNgu} PN ·{' '}
                  {roomForm.giuong} giường · {roomForm.phongTam} PT ·{' '}
                  {roomForm.bedroomLock ? 'Mỗi phòng ngủ có ổ khóa' : 'Không khóa riêng từng phòng'}
                </p>
              </div>

              <HostVietQrPreview
                compact
                bankName={hostForm.bankName}
                bankAccount={hostForm.bankAccount}
                accountHolder={hostForm.fullName}
                title="Mã VietQR nhận tiền đặt phòng"
              />

              <div className="flex items-start gap-2.5 rounded-xl bg-neutral-50 p-4 text-xs text-neutral-700">
                <input
                  id="host-policy-agree"
                  type="checkbox"
                  checked={hostForm.agreedPolicy}
                  onChange={(e) =>
                    onChangeDraft((p) => ({
                      ...p,
                      hostForm: { ...p.hostForm, agreedPolicy: e.target.checked },
                    }))
                  }
                  className="mt-0.5 cursor-pointer accent-[#FF385C]"
                />
                <label htmlFor="host-policy-agree" className="cursor-pointer leading-relaxed">
                  Tôi cam kết thông tin xác minh và địa chỉ chỗ ở là chính xác, tuân thủ{' '}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenPolicy();
                    }}
                    className="inline font-bold text-[#FF385C] underline underline-offset-2 hover:text-[#E31C5F]"
                  >
                    Tiêu chuẩn vệ sinh, An toàn PCCC
                  </button>{' '}
                  và chờ Admin phê duyệt trước khi mở bán phòng.
                </label>
              </div>
            </div>
          )}
      </div>

      {/* Bottom Sticky Full-Width Progress Bar & Navigation matching Airbnb Layout */}
      <div className="sticky bottom-0 z-20 bg-white">
        <div className="grid w-full grid-cols-3 gap-1.5">
          <div className="h-1.5 overflow-hidden bg-neutral-200">
            <div
              className="h-full bg-neutral-950 transition-all duration-300"
              style={{ width: `${phase1Progress}%` }}
            />
          </div>
          <div className="h-1.5 overflow-hidden bg-neutral-200">
            <div
              className="h-full bg-neutral-950 transition-all duration-300"
              style={{ width: `${phase2Progress}%` }}
            />
          </div>
          <div className="h-1.5 overflow-hidden bg-neutral-200">
            <div
              className="h-full bg-neutral-950 transition-all duration-300"
              style={{ width: `${phase3Progress}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-6 py-4 sm:px-10">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="text-sm font-bold text-neutral-900 underline underline-offset-2 hover:text-neutral-600"
            >
              Quay lại
            </button>
          ) : (
            <span />
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              className={`rounded-lg px-6 py-2.5 text-sm font-bold transition ${
                step === 1 && !isStep1Complete
                  ? 'bg-neutral-200 text-neutral-600 hover:bg-neutral-300'
                  : 'bg-neutral-950 text-white hover:bg-neutral-800'
              }`}
            >
              Tiếp theo
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#FF385C] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#E31C5F] disabled:opacity-50"
            >
              {submitting ? 'Đang gửi hồ sơ...' : 'Gửi hồ sơ chờ Admin duyệt'}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
