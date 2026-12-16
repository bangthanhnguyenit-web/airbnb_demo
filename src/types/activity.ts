export type HostApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type RoomAccessType = 'entire_home' | 'private_room' | 'shared_room';
export type BookingMode = 'instant' | 'approve';

export interface HostAddressDetail {
  country: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  postalCode: string;
  fullAddress: string;
}

export interface PendingHostRoom {
  tenPhong: string;
  khach: number;
  phongNgu: number;
  giuong: number;
  phongTam: number;
  moTa: string;
  giaTien: number;
  mayGiat: boolean;
  banLa: boolean;
  tivi: boolean;
  dieuHoa: boolean;
  wifi: boolean;
  bep: boolean;
  doXe: boolean;
  hoBoi: boolean;
  banUi: boolean;
  maViTri: number;
  hinhAnh: string;
  bedroomLock?: boolean | null;
  bookingMode?: BookingMode;
  safetyAmenities?: string[];
  highlights?: string[];
  propertyCategory?: string;
  roomAccessType?: RoomAccessType;
  addressDetail?: HostAddressDetail;
  exactLocationOnMap?: boolean;
}

export interface HostProfile {
  userId: number;
  fullName: string;
  email?: string;
  phone: string;
  identityNumber: string;
  city: string;
  propertyType: 'entire_home' | 'private_room' | 'villa' | 'apartment';
  propertyCategory?: string;
  roomAccessType?: RoomAccessType;
  addressDetail?: HostAddressDetail;
  exactLocationOnMap?: boolean;
  bedroomLock?: boolean;
  bookingMode?: BookingMode;
  safetyAmenities?: string[];
  highlights?: string[];
  pendingRoom?: PendingHostRoom;
  bankName: string;
  bankAccount: string;
  bio: string;
  roomIds: number[];
  status: HostApprovalStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  registeredAt: string;
  syncedToServer?: boolean;
}

export interface RoomExtraMeta {
  roomId: number;
  propertyCategory?: string;
  roomAccessType?: RoomAccessType;
  addressDetail?: HostAddressDetail;
  exactLocationOnMap?: boolean;
  bedroomLock?: boolean;
  bookingMode?: BookingMode;
  safetyAmenities?: string[];
  highlights?: string[];
}

export interface GoogleAccountHint {
  email: string;
  name: string;
  avatar?: string;
  linkedAt: string;
}

export interface HostPost {
  id: string;
  hostUserId: number;
  hostName: string;
  title: string;
  category: string;
  city: string;
  image: string;
  content: string;
  linkedRoomId?: number;
  status: 'published' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

export type RoomOwnerRole = 'HOST' | 'ADMIN' | 'SYSTEM';

export interface RoomOwnerInfo {
  roomId: number;
  ownerId?: number;
  ownerName: string;
  ownerRole: RoomOwnerRole;
  ownerEmail?: string;
  createdAt?: string;
}

export type ActivityKind = 'experience' | 'service';

export interface ActivityPackage {
  id: string;
  name: string;
  description: string;
  priceUsd: number;
}

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  title: string;
  category: string;
  city: string;
  hostName: string;
  hostTitle: string;
  duration: string;
  maxGuests: number;
  priceUsd: number;
  rating: number;
  reviewCount: number;
  image: string;
  badge?: string;
  highlights: string[];
  packages?: ActivityPackage[];
  hostUserId?: number;
  status?: 'published' | 'hidden';
}

export interface ActivityBooking {
  id: string;
  userId: number;
  activityId: string;
  kind: ActivityKind;
  title: string;
  city: string;
  image: string;
  date: string;
  timeSlot: string;
  guests: number;
  packageName?: string;
  totalUsd: number;
  paymentMethodLabel: string;
  createdAt: string;
}
