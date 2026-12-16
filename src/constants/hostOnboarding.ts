import {
  Anchor,
  BedDouble,
  Building,
  Building2,
  Bus,
  Castle,
  Coffee,
  Compass,
  Container,
  DoorOpen,
  Flame,
  HeartHandshake,
  Home,
  Hotel,
  Landmark,
  Mountain,
  ShieldCheck,
  Sparkles,
  Tent,
  Trees,
  Users,
  Warehouse,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import type {
  BookingMode,
  HostAddressDetail,
  HostProfile,
  RoomAccessType,
} from '../types/activity';
import { isValidBankAccount } from '../utils/vietqr';

export interface PropertyCategoryOption {
  id: string;
  label: string;
  icon: LucideIcon;
  legacyType: HostProfile['propertyType'];
}

export const PROPERTY_CATEGORY_OPTIONS: PropertyCategoryOption[] = [
  { id: 'Nhà', label: 'Nhà', icon: Home, legacyType: 'entire_home' },
  { id: 'Căn hộ', label: 'Căn hộ', icon: Building2, legacyType: 'apartment' },
  { id: 'Nhà nông trại', label: 'Nhà nông trại', icon: Warehouse, legacyType: 'villa' },
  { id: 'Chỗ nghỉ phục vụ bữa sáng', label: 'Chỗ nghỉ phục vụ bữa sáng', icon: Coffee, legacyType: 'private_room' },
  { id: 'Thuyền', label: 'Thuyền', icon: Anchor, legacyType: 'entire_home' },
  { id: 'Cabin', label: 'Cabin', icon: Trees, legacyType: 'entire_home' },
  { id: 'Xe cắm trại/RV', label: 'Xe cắm trại/RV', icon: Bus, legacyType: 'entire_home' },
  { id: 'Casa particular', label: 'Casa particular', icon: Building, legacyType: 'private_room' },
  { id: 'Lâu đài', label: 'Lâu đài', icon: Castle, legacyType: 'villa' },
  { id: 'Hang', label: 'Hang', icon: Mountain, legacyType: 'entire_home' },
  { id: 'Nhà container', label: 'Nhà container', icon: Container, legacyType: 'entire_home' },
  { id: 'Nhà theo phong cách Cycladic', label: 'Nhà theo phong cách Cycladic', icon: Landmark, legacyType: 'villa' },
  { id: 'Nhà vòm', label: 'Nhà vòm', icon: Compass, legacyType: 'entire_home' },
  { id: 'Nhà dưới lòng đất', label: 'Nhà dưới lòng đất', icon: Mountain, legacyType: 'entire_home' },
  { id: 'Nhà khách', label: 'Nhà khách', icon: DoorOpen, legacyType: 'private_room' },
  { id: 'Khách sạn', label: 'Khách sạn', icon: Hotel, legacyType: 'private_room' },
  { id: 'Nhà thuyền', label: 'Nhà thuyền', icon: Anchor, legacyType: 'entire_home' },
  { id: 'Minsu', label: 'Minsu', icon: Home, legacyType: 'private_room' },
  { id: 'Riad', label: 'Riad', icon: Castle, legacyType: 'villa' },
  { id: 'Ryokan', label: 'Ryokan', icon: Sparkles, legacyType: 'private_room' },
  { id: 'Lều vải', label: 'Lều vải', icon: Tent, legacyType: 'entire_home' },
  { id: 'Nhà nhỏ', label: 'Nhà nhỏ', icon: Home, legacyType: 'entire_home' },
  { id: 'Nhà trên cây', label: 'Nhà trên cây', icon: Trees, legacyType: 'entire_home' },
  { id: 'Cối xay gió', label: 'Cối xay gió', icon: Wind, legacyType: 'entire_home' },
];

export interface RoomAccessOption {
  id: RoomAccessType;
  title: string;
  description: string;
  icon: LucideIcon;
}

export const ROOM_ACCESS_OPTIONS: RoomAccessOption[] = [
  {
    id: 'entire_home',
    title: 'Toàn bộ nhà',
    description: 'Khách được sử dụng riêng toàn bộ chỗ ở này.',
    icon: Home,
  },
  {
    id: 'private_room',
    title: 'Một căn phòng',
    description: 'Khách sẽ có phòng riêng trong một ngôi nhà và được sử dụng những khu vực chung.',
    icon: DoorOpen,
  },
  {
    id: 'shared_room',
    title: 'Phòng chung trong khách sạn giá rẻ',
    description:
      'Khách ngủ trong phòng chung tại một khách sạn giá rẻ được quản lý chuyên nghiệp và có nhân viên trực tại chỗ 24/7.',
    icon: Users,
  },
];

export const ROOM_ACCESS_LABELS: Record<RoomAccessType, string> = {
  entire_home: 'Toàn bộ nhà',
  private_room: 'Một căn phòng',
  shared_room: 'Phòng chung trong khách sạn giá rẻ',
};

export const HOST_SAFETY_ITEMS = [
  { id: 'Máy báo khói', label: 'Máy báo khói', icon: Flame },
  { id: 'Máy phát hiện khí CO', label: 'Máy phát hiện khí CO', icon: ShieldCheck },
  { id: 'Bình chữa cháy', label: 'Bình chữa cháy', icon: Flame },
  { id: 'Bộ sơ cứu y tế', label: 'Bộ sơ cứu y tế', icon: HeartHandshake },
  { id: 'Hướng dẫn thoát hiểm PCCC', label: 'Hướng dẫn thoát hiểm PCCC', icon: BedDouble },
] as const;

export const ROOM_HIGHLIGHT_TAGS = [
  'Yên bình',
  'Độc đáo',
  'Phù hợp cho gia đình',
  'Phong cách',
  'Trung tâm thành phố',
  'Rộng rãi',
] as const;

export const BOOKING_MODE_OPTIONS: {
  id: BookingMode;
  title: string;
  description: string;
}[] = [
  {
    id: 'instant',
    title: 'Sử dụng tính năng Đặt ngay',
    description: 'Khách có thể đặt phòng tự động ngay lập tức khi lịch trống phù hợp.',
  },
  {
    id: 'approve',
    title: 'Phê duyệt hoặc từ chối yêu cầu',
    description: 'Mọi yêu cầu đặt phòng cần được Chủ nhà xác nhận trong mục Lịch khách đặt.',
  },
];

export const SAMPLE_ROOM_IMAGES = [
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80',
];

export interface AddressFormFields {
  country: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  postalCode: string;
}

export const formatFullAddress = (addr: AddressFormFields): string =>
  [addr.street, addr.ward, addr.district, addr.city, addr.postalCode, addr.country]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');

export const buildAddressDetail = (addr: AddressFormFields): HostAddressDetail => ({
  country: addr.country.trim(),
  street: addr.street.trim(),
  ward: addr.ward.trim(),
  district: addr.district.trim(),
  city: addr.city.trim(),
  postalCode: addr.postalCode.trim(),
  fullAddress: formatFullAddress(addr),
});

export interface Step1ValidationErrors {
  fullName?: string;
  phone?: string;
  identityNumber?: string;
  bankName?: string;
  bankAccount?: string;
}

/** Validates all required Step 1 KYC & payout fields before proceeding or submitting Host onboarding. */
export const validateStep1HostForm = (form: {
  fullName: string;
  phone: string;
  identityNumber: string;
  bankName: string;
  bankAccount: string;
}): Step1ValidationErrors => {
  const errors: Step1ValidationErrors = {};
  if (form.fullName.trim().length < 2) {
    errors.fullName = 'Vui lòng nhập họ tên chủ nhà (ít nhất 2 ký tự)';
  }
  const cleanPhone = form.phone.replace(/\s+/g, '');
  if (!cleanPhone || cleanPhone === '0900000000' || !/^(0|\+84)\d{8,10}$/.test(cleanPhone)) {
    errors.phone = 'Nhập SĐT liên hệ thật hợp lệ (9–11 chữ số, bắt đầu bằng 0 hoặc +84)';
  }
  if (!/^\d{9,12}$/.test(form.identityNumber.trim())) {
    errors.identityNumber = 'Số CCCD / CMND phải gồm 9 đến 12 chữ số';
  }
  if (!form.bankName.trim()) {
    errors.bankName = 'Vui lòng chọn ngân hàng nhận tiền';
  }
  if (!isValidBankAccount(form.bankAccount)) {
    errors.bankAccount = 'Số tài khoản ngân hàng phải gồm 6 đến 20 chữ số';
  }
  return errors;
};
