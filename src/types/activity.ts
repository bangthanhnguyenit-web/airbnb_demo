export type HostApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface HostProfile {
  userId: number;
  fullName: string;
  email?: string;
  phone: string;
  identityNumber: string;
  city: string;
  propertyType: 'entire_home' | 'private_room' | 'villa' | 'apartment';
  bankName: string;
  bankAccount: string;
  bio: string;
  roomIds: number[];
  status: HostApprovalStatus;
  rejectionReason?: string;
  reviewedAt?: string;
  registeredAt: string;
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
