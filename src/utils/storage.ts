import { ENV_CYBERSOFT_TOKEN, STORAGE_KEYS } from '../constants/apiConfig';
import type {
  ActivityBooking,
  HostApprovalStatus,
  HostPost,
  HostProfile,
  RoomOwnerInfo,
} from '../types/activity';
import type { PaymentReceipt } from '../types/booking';
import type { RoomItem } from '../types/room';
import type { User } from '../types/user';

const safeParseJson = <T>(raw: string | null, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export const storage = {
  getUser(): User | null {
    return safeParseJson<User | null>(localStorage.getItem(STORAGE_KEYS.USER), null);
  },
  setUser(user: User): void {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },
  getAccessToken(): string {
    return localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || '';
  },
  setAccessToken(token: string): void {
    localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
  },
  clearAuth(): void {
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  },
  getCybersoftToken(): string {
    return localStorage.getItem(STORAGE_KEYS.CYBERSOFT_TOKEN) || ENV_CYBERSOFT_TOKEN;
  },
  setCybersoftToken(token: string): void {
    const trimmed = token.trim();
    if (trimmed) {
      localStorage.setItem(STORAGE_KEYS.CYBERSOFT_TOKEN, trimmed);
    } else {
      localStorage.removeItem(STORAGE_KEYS.CYBERSOFT_TOKEN);
    }
  },
  getWishlistIds(): number[] {
    return safeParseJson<number[]>(localStorage.getItem(STORAGE_KEYS.WISHLIST), []);
  },
  setWishlistIds(ids: number[]): void {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(ids));
  },
  getPaymentReceipts(): Record<number, PaymentReceipt> {
    return safeParseJson<Record<number, PaymentReceipt>>(
      localStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS),
      {},
    );
  },
  savePaymentReceipt(receipt: PaymentReceipt): void {
    const existing = this.getPaymentReceipts();
    existing[receipt.bookingId] = receipt;
    localStorage.setItem(STORAGE_KEYS.PAYMENT_RECEIPTS, JSON.stringify(existing));
  },
  getHostProfile(userId?: number): HostProfile | null {
    if (!userId) return null;
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    const profile = all[userId];
    if (!profile) return null;
    return {
      ...profile,
      status: profile.status || 'pending',
    };
  },
  getAllHostProfiles(): HostProfile[] {
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    return Object.values(all)
      .map((profile) => ({
        ...profile,
        status: profile.status || 'pending',
      }))
      .sort((a, b) => new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime());
  },
  saveHostProfile(profile: HostProfile): void {
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    all[profile.userId] = profile;
    localStorage.setItem(STORAGE_KEYS.HOST_PROFILES, JSON.stringify(all));
  },
  updateHostStatus(
    userId: number,
    status: HostApprovalStatus,
    rejectionReason?: string,
  ): HostProfile | null {
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    const current = all[userId];
    if (!current) return null;
    const updated: HostProfile = {
      ...current,
      status,
      rejectionReason:
        status === 'rejected' || status === 'suspended' ? rejectionReason : undefined,
      reviewedAt: new Date().toISOString(),
    };
    all[userId] = updated;
    localStorage.setItem(STORAGE_KEYS.HOST_PROFILES, JSON.stringify(all));
    return updated;
  },
  removeHostProfile(userId: number): void {
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    delete all[userId];
    localStorage.setItem(STORAGE_KEYS.HOST_PROFILES, JSON.stringify(all));
  },
  getHostPosts(): HostPost[] {
    return safeParseJson<HostPost[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_POSTS),
      [],
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },
  saveHostPost(post: HostPost): void {
    const all = safeParseJson<HostPost[]>(localStorage.getItem(STORAGE_KEYS.HOST_POSTS), []);
    const index = all.findIndex((p) => p.id === post.id);
    if (index >= 0) {
      all[index] = post;
    } else {
      all.unshift(post);
    }
    localStorage.setItem(STORAGE_KEYS.HOST_POSTS, JSON.stringify(all));
  },
  deleteHostPost(postId: string): void {
    const all = safeParseJson<HostPost[]>(localStorage.getItem(STORAGE_KEYS.HOST_POSTS), []);
    localStorage.setItem(
      STORAGE_KEYS.HOST_POSTS,
      JSON.stringify(all.filter((p) => p.id !== postId)),
    );
  },
  getLocalHostRooms(): RoomItem[] {
    return safeParseJson<RoomItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_LOCAL_ROOMS),
      [],
    );
  },
  saveLocalHostRoom(room: RoomItem): void {
    const all = safeParseJson<RoomItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_LOCAL_ROOMS),
      [],
    );
    const index = all.findIndex((r) => r.id === room.id);
    if (index >= 0) {
      all[index] = room;
    } else {
      all.unshift(room);
    }
    localStorage.setItem(STORAGE_KEYS.HOST_LOCAL_ROOMS, JSON.stringify(all));
  },
  deleteLocalHostRoom(roomId: number): void {
    const all = safeParseJson<RoomItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_LOCAL_ROOMS),
      [],
    );
    localStorage.setItem(
      STORAGE_KEYS.HOST_LOCAL_ROOMS,
      JSON.stringify(all.filter((r) => r.id !== roomId)),
    );
  },
  getAllRoomOwners(): Record<number, RoomOwnerInfo> {
    return safeParseJson<Record<number, RoomOwnerInfo>>(
      localStorage.getItem(STORAGE_KEYS.ROOM_OWNERS),
      {},
    );
  },
  saveRoomOwner(info: RoomOwnerInfo): void {
    const all = this.getAllRoomOwners();
    all[info.roomId] = info;
    localStorage.setItem(STORAGE_KEYS.ROOM_OWNERS, JSON.stringify(all));
  },
  getRoomOwner(roomId: number): RoomOwnerInfo {
    const owners = this.getAllRoomOwners();
    if (owners[roomId]) return owners[roomId];

    const hostOwner = this.getAllHostProfiles().find((h) => h.roomIds.includes(roomId));
    if (hostOwner) {
      return {
        roomId,
        ownerId: hostOwner.userId,
        ownerName: hostOwner.fullName,
        ownerRole: 'HOST',
        ownerEmail: hostOwner.email,
        createdAt: hostOwner.registeredAt,
      };
    }

    return {
      roomId,
      ownerName: 'Hệ thống CyberSoft',
      ownerRole: 'SYSTEM',
    };
  },
  getHiddenRoomIds(): number[] {
    return safeParseJson<number[]>(
      localStorage.getItem(STORAGE_KEYS.HIDDEN_ROOM_IDS),
      [],
    );
  },
  toggleRoomHidden(roomId: number): boolean {
    const hidden = new Set(this.getHiddenRoomIds());
    let isNowHidden = false;
    if (hidden.has(roomId)) {
      hidden.delete(roomId);
      isNowHidden = false;
    } else {
      hidden.add(roomId);
      isNowHidden = true;
    }
    localStorage.setItem(STORAGE_KEYS.HIDDEN_ROOM_IDS, JSON.stringify(Array.from(hidden)));
    return isNowHidden;
  },
  getActivityBookings(userId?: number): ActivityBooking[] {
    if (!userId) return [];
    const all = safeParseJson<ActivityBooking[]>(
      localStorage.getItem(STORAGE_KEYS.ACTIVITY_BOOKINGS),
      [],
    );
    return all.filter((item) => item.userId === userId);
  },
  saveActivityBooking(booking: ActivityBooking): void {
    const all = safeParseJson<ActivityBooking[]>(
      localStorage.getItem(STORAGE_KEYS.ACTIVITY_BOOKINGS),
      [],
    );
    all.unshift(booking);
    localStorage.setItem(STORAGE_KEYS.ACTIVITY_BOOKINGS, JSON.stringify(all));
  },
  removeActivityBooking(bookingId: string): void {
    const all = safeParseJson<ActivityBooking[]>(
      localStorage.getItem(STORAGE_KEYS.ACTIVITY_BOOKINGS),
      [],
    );
    localStorage.setItem(
      STORAGE_KEYS.ACTIVITY_BOOKINGS,
      JSON.stringify(all.filter((item) => item.id !== bookingId)),
    );
  },
};

