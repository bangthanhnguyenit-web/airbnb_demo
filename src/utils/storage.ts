import { ENV_CYBERSOFT_TOKEN, STORAGE_KEYS } from '../constants/apiConfig';
import type {
  ActivityBooking,
  ActivityItem,
  GoogleAccountHint,
  HostApprovalStatus,
  HostPost,
  HostProfile,
  RoomExtraMeta,
  RoomOwnerInfo,
} from '../types/activity';
import type { BookingApprovalStatus, PaymentReceipt } from '../types/booking';
import type { RoomItem } from '../types/room';
import type { User } from '../types/user';

export const HOST_PROFILES_CHANGED_EVENT = 'airbnb:host-profiles-changed';
export const HOST_CONTENT_CHANGED_EVENT = 'airbnb:host-content-changed';

const emitWindowEvent = (eventName: string): void => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(eventName));
  }
};

const notifyHostProfilesChanged = (): void => emitWindowEvent(HOST_PROFILES_CHANGED_EVENT);
const notifyHostContentChanged = (): void => emitWindowEvent(HOST_CONTENT_CHANGED_EVENT);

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
  getBookingStatuses(): Record<number, BookingApprovalStatus> {
    return safeParseJson<Record<number, BookingApprovalStatus>>(
      localStorage.getItem(STORAGE_KEYS.BOOKING_STATUSES),
      {},
    );
  },
  setBookingStatus(bookingId: number, status: BookingApprovalStatus): void {
    const existing = this.getBookingStatuses();
    existing[bookingId] = status;
    localStorage.setItem(STORAGE_KEYS.BOOKING_STATUSES, JSON.stringify(existing));
  },
  removeBookingStatus(bookingId: number): void {
    const existing = this.getBookingStatuses();
    delete existing[bookingId];
    localStorage.setItem(STORAGE_KEYS.BOOKING_STATUSES, JSON.stringify(existing));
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
    notifyHostProfilesChanged();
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
    notifyHostProfilesChanged();
    notifyHostContentChanged();
    return updated;
  },
  removeHostProfile(userId: number): void {
    const all = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    delete all[userId];
    localStorage.setItem(STORAGE_KEYS.HOST_PROFILES, JSON.stringify(all));
    notifyHostProfilesChanged();
    notifyHostContentChanged();
  },
  isHostUserApproved(userId?: number): boolean {
    if (!userId) return true;
    const profile = this.getHostProfile(userId);
    if (!profile) return true;
    return profile.status === 'approved';
  },
  isRoomApprovedForPublic(roomId: number): boolean {
    const owner = this.getRoomOwner(roomId);
    if (owner.ownerRole !== 'HOST' || !owner.ownerId) return true;
    const profile = this.getHostProfile(owner.ownerId);
    return profile?.status === 'approved';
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
    notifyHostContentChanged();
  },
  deleteHostPost(postId: string): void {
    const all = safeParseJson<HostPost[]>(localStorage.getItem(STORAGE_KEYS.HOST_POSTS), []);
    localStorage.setItem(
      STORAGE_KEYS.HOST_POSTS,
      JSON.stringify(all.filter((p) => p.id !== postId)),
    );
    notifyHostContentChanged();
  },
  getHostActivities(): ActivityItem[] {
    return safeParseJson<ActivityItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_ACTIVITIES),
      [],
    );
  },
  saveHostActivity(activity: ActivityItem): void {
    const all = safeParseJson<ActivityItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_ACTIVITIES),
      [],
    );
    const index = all.findIndex((item) => item.id === activity.id);
    if (index >= 0) {
      all[index] = activity;
    } else {
      all.unshift(activity);
    }
    localStorage.setItem(STORAGE_KEYS.HOST_ACTIVITIES, JSON.stringify(all));
    notifyHostContentChanged();
  },
  deleteHostActivity(activityId: string): void {
    const all = safeParseJson<ActivityItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_ACTIVITIES),
      [],
    );
    localStorage.setItem(
      STORAGE_KEYS.HOST_ACTIVITIES,
      JSON.stringify(all.filter((item) => item.id !== activityId)),
    );
    notifyHostContentChanged();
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
    notifyHostContentChanged();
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
    notifyHostContentChanged();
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
    notifyHostContentChanged();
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
  /** Moves any local rooms owned by pending/rejected Hosts back into HostProfile.pendingRoom so unapproved Hosts never hold published listings. */
  reclaimUnapprovedHostRooms(targetUserId?: number): boolean {
    const profilesMap = safeParseJson<Record<number, HostProfile>>(
      localStorage.getItem(STORAGE_KEYS.HOST_PROFILES),
      {},
    );
    const localRooms = safeParseJson<RoomItem[]>(
      localStorage.getItem(STORAGE_KEYS.HOST_LOCAL_ROOMS),
      [],
    );
    const ownersMap = safeParseJson<Record<number, RoomOwnerInfo>>(
      localStorage.getItem(STORAGE_KEYS.ROOM_OWNERS),
      {},
    );
    const extraMetaMap = safeParseJson<Record<number, RoomExtraMeta>>(
      localStorage.getItem(STORAGE_KEYS.ROOM_EXTRA_META),
      {},
    );

    const unapprovedUserIds = new Set<number>();
    for (const profile of Object.values(profilesMap)) {
      if (targetUserId !== undefined && profile.userId !== targetUserId) continue;
      if (profile.status === 'pending' || profile.status === 'rejected') {
        unapprovedUserIds.add(profile.userId);
      }
    }
    if (unapprovedUserIds.size === 0) return false;

    const roomIdsToRemove = new Set<number>();
    let changed = false;

    for (const userId of unapprovedUserIds) {
      const profile = profilesMap[userId];
      if (!profile) continue;

      const ownedRoomIds = new Set<number>(profile.roomIds || []);
      for (const owner of Object.values(ownersMap)) {
        if (owner.ownerRole === 'HOST' && owner.ownerId === userId) {
          ownedRoomIds.add(owner.roomId);
        }
      }

      if (ownedRoomIds.size === 0) continue;

      for (const rId of ownedRoomIds) {
        const localRoom = localRooms.find((r) => r.id === rId);
        if (localRoom) {
          if (!profile.pendingRoom) {
            const extra = extraMetaMap[rId];
            profile.pendingRoom = {
              tenPhong: localRoom.tenPhong,
              khach: localRoom.khach,
              phongNgu: localRoom.phongNgu,
              giuong: localRoom.giuong,
              phongTam: localRoom.phongTam,
              moTa: localRoom.moTa,
              giaTien: localRoom.giaTien,
              mayGiat: localRoom.mayGiat,
              banLa: localRoom.banLa,
              tivi: localRoom.tivi,
              dieuHoa: localRoom.dieuHoa,
              wifi: localRoom.wifi,
              bep: localRoom.bep,
              doXe: localRoom.doXe,
              hoBoi: localRoom.hoBoi,
              banUi: localRoom.banUi,
              maViTri: localRoom.maViTri,
              hinhAnh: localRoom.hinhAnh,
              bedroomLock: extra?.bedroomLock ?? profile.bedroomLock ?? null,
              bookingMode: extra?.bookingMode ?? profile.bookingMode,
              safetyAmenities: extra?.safetyAmenities ?? profile.safetyAmenities,
              highlights: extra?.highlights ?? profile.highlights,
              propertyCategory: extra?.propertyCategory ?? profile.propertyCategory,
              roomAccessType: extra?.roomAccessType ?? profile.roomAccessType,
              addressDetail: extra?.addressDetail ?? profile.addressDetail,
              exactLocationOnMap: extra?.exactLocationOnMap ?? profile.exactLocationOnMap,
            };
          }
          roomIdsToRemove.add(rId);
          delete ownersMap[rId];
          changed = true;
        }
      }

      const filteredRoomIds = (profile.roomIds || []).filter((id) => !roomIdsToRemove.has(id));
      if (filteredRoomIds.length !== (profile.roomIds || []).length) {
        profile.roomIds = filteredRoomIds;
        changed = true;
      }
      profilesMap[userId] = profile;
    }

    if (!changed) return false;

    localStorage.setItem(
      STORAGE_KEYS.HOST_LOCAL_ROOMS,
      JSON.stringify(localRooms.filter((r) => !roomIdsToRemove.has(r.id))),
    );
    localStorage.setItem(STORAGE_KEYS.ROOM_OWNERS, JSON.stringify(ownersMap));
    localStorage.setItem(STORAGE_KEYS.HOST_PROFILES, JSON.stringify(profilesMap));
    notifyHostProfilesChanged();
    notifyHostContentChanged();
    return true;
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
    notifyHostContentChanged();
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
  getGoogleAccounts(): GoogleAccountHint[] {
    return safeParseJson<GoogleAccountHint[]>(
      localStorage.getItem(STORAGE_KEYS.GOOGLE_ACCOUNTS),
      [],
    );
  },
  saveGoogleAccount(account: GoogleAccountHint): void {
    const all = this.getGoogleAccounts().filter(
      (item) => item.email.toLowerCase() !== account.email.toLowerCase(),
    );
    all.unshift(account);
    localStorage.setItem(STORAGE_KEYS.GOOGLE_ACCOUNTS, JSON.stringify(all.slice(0, 5)));
  },
  getRoomExtraMeta(roomId: number): RoomExtraMeta | null {
    const all = safeParseJson<Record<number, RoomExtraMeta>>(
      localStorage.getItem(STORAGE_KEYS.ROOM_EXTRA_META),
      {},
    );
    return all[roomId] || null;
  },
  saveRoomExtraMeta(meta: RoomExtraMeta): void {
    const all = safeParseJson<Record<number, RoomExtraMeta>>(
      localStorage.getItem(STORAGE_KEYS.ROOM_EXTRA_META),
      {},
    );
    all[meta.roomId] = meta;
    localStorage.setItem(STORAGE_KEYS.ROOM_EXTRA_META, JSON.stringify(all));
  },
  getHostOnboardingDraft<T>(userId?: number): T | null {
    if (!userId) return null;
    const all = safeParseJson<Record<number, T>>(
      localStorage.getItem(STORAGE_KEYS.HOST_ONBOARDING_DRAFTS),
      {},
    );
    return all[userId] || null;
  },
  saveHostOnboardingDraft<T>(userId: number, draft: T): void {
    const all = safeParseJson<Record<number, T>>(
      localStorage.getItem(STORAGE_KEYS.HOST_ONBOARDING_DRAFTS),
      {},
    );
    all[userId] = draft;
    localStorage.setItem(STORAGE_KEYS.HOST_ONBOARDING_DRAFTS, JSON.stringify(all));
  },
  clearHostOnboardingDraft(userId: number): void {
    const all = safeParseJson<Record<number, unknown>>(
      localStorage.getItem(STORAGE_KEYS.HOST_ONBOARDING_DRAFTS),
      {},
    );
    delete all[userId];
    localStorage.setItem(STORAGE_KEYS.HOST_ONBOARDING_DRAFTS, JSON.stringify(all));
  },
};

