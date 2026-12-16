import { userApi } from '../apis/userApi';
import type { HostApprovalStatus, HostProfile } from '../types/activity';
import type { User } from '../types/user';
import { storage } from './storage';

const ROLE_BY_HOST_STATUS: Record<HostApprovalStatus, string> = {
  pending: 'HOST_PENDING',
  approved: 'HOST_APPROVED',
  rejected: 'HOST_REJECTED',
  suspended: 'HOST_SUSPENDED',
};

const inFlightHostSyncIds = new Set<number>();

const HOST_STATUS_BY_ROLE: Record<string, HostApprovalStatus> = {
  HOST_PENDING: 'pending',
  HOST_APPROVED: 'approved',
  HOST: 'approved',
  HOST_REJECTED: 'rejected',
  HOST_SUSPENDED: 'suspended',
};

/** Maps a CyberSoft User.role string to HostApprovalStatus if the user is a Host, else null. */
export const parseHostStatusFromRole = (role?: string): HostApprovalStatus | null => {
  if (!role) return null;
  return HOST_STATUS_BY_ROLE[role.trim().toUpperCase()] || null;
};

/** Returns true if a User.role represents any Host state (pending/approved/rejected/suspended). */
export const isHostRole = (role?: string): boolean => parseHostStatusFromRole(role) !== null;

export const HOST_REJECTION_COOLDOWN_DAYS = 2;
export const HOST_REJECTION_COOLDOWN_MS = HOST_REJECTION_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;

export interface HostReapplyCooldownInfo {
  isBlocked: boolean;
  canReapplyAt: Date;
  remainingMs: number;
  remainingText: string;
}

/** Computes 2-day cooldown status for rejected Host profiles using reviewedAt (or registeredAt fallback). */
export const getHostReapplyCooldown = (
  profile: Pick<HostProfile, 'status' | 'reviewedAt' | 'registeredAt'> | null | undefined,
  nowMs = Date.now(),
): HostReapplyCooldownInfo | null => {
  if (!profile || profile.status !== 'rejected') return null;

  const rejectedAtSource = profile.reviewedAt || profile.registeredAt;
  const rejectedTimestamp = new Date(rejectedAtSource).getTime();
  if (!Number.isFinite(rejectedTimestamp)) return null;

  const reapplyTimestamp = rejectedTimestamp + HOST_REJECTION_COOLDOWN_MS;
  const remainingMs = Math.max(0, reapplyTimestamp - nowMs);
  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ngày`);
  if (hours > 0) parts.push(`${hours} giờ`);
  if (days === 0 && minutes > 0) parts.push(`${minutes} phút`);

  return {
    isBlocked: remainingMs > 0,
    canReapplyAt: new Date(reapplyTimestamp),
    remainingMs,
    remainingText: parts.join(' ') || 'vài giây',
  };
};

const buildSyncedHostProfile = (user: User, status: HostApprovalStatus): HostProfile => ({
  userId: user.id,
  fullName: user.name?.trim() || `User #${user.id}`,
  email: user.email,
  phone: user.phone?.trim() || '0900000000',
  identityNumber: 'Đã gửi (đồng bộ server)',
  city: 'Hồ Chí Minh',
  propertyType: 'entire_home',
  bankName: 'Vietcombank',
  bankAccount: 'Chờ cập nhật',
  bio: 'Hồ sơ Chủ nhà đồng bộ từ máy chủ CyberSoft.',
  roomIds: [],
  status,
  reviewedAt: status === 'rejected' || status === 'suspended' ? new Date().toISOString() : undefined,
  registeredAt: new Date().toISOString(),
  syncedToServer: true,
});

/** Pushes Host status (and optional KYC contact info) onto CyberSoft User.role so other browsers see it. */
export const syncHostRoleToServer = async (
  user: User,
  status: HostApprovalStatus | 'USER',
  profile?: Pick<HostProfile, 'fullName' | 'phone' | 'email'>,
): Promise<User | null> => {
  if (user.role?.toUpperCase() === 'ADMIN') return null;
  const targetRole = status === 'USER' ? 'USER' : ROLE_BY_HOST_STATUS[status];

  inFlightHostSyncIds.add(user.id);
  try {
    return await userApi.update(user.id, {
      id: user.id,
      name: profile?.fullName?.trim() || user.name || `User #${user.id}`,
      email: profile?.email?.trim() || user.email,
      phone: profile?.phone?.trim() || user.phone || '0900000000',
      birthday: user.birthday || '1995-01-01',
      gender: user.gender ?? true,
      role: targetRole,
    });
  } catch {
    return null;
  } finally {
    inFlightHostSyncIds.delete(user.id);
  }
};

/** Looks up a user by ID on CyberSoft API and updates their Host role status. */
export const syncHostRoleToServerById = async (
  userId: number,
  status: HostApprovalStatus | 'USER',
  profile?: Pick<HostProfile, 'fullName' | 'phone' | 'email'>,
): Promise<User | null> => {
  try {
    const serverUser = await userApi.getById(userId);
    if (!serverUser || serverUser.role?.toUpperCase() === 'ADMIN') return null;
    return await syncHostRoleToServer(serverUser, status, profile);
  } catch {
    return null;
  }
};

/** Merges all Host users from CyberSoft /api/users into local HostProfile cache for cross-browser Admin sync. */
export const syncAllHostProfilesFromServer = async (
  forceRefresh = false,
): Promise<HostProfile[]> => {
  try {
    const allUsers = await userApi.getAllCached(forceRefresh);
    const localMap = new Map(storage.getAllHostProfiles().map((p) => [p.userId, p]));

    for (const u of allUsers) {
      if (inFlightHostSyncIds.has(u.id)) continue;

      const serverStatus = parseHostStatusFromRole(u.role);
      const existing = localMap.get(u.id);

      if (!serverStatus) {
        if (existing?.syncedToServer && u.role?.toUpperCase() === 'USER') {
          storage.removeHostProfile(u.id);
        }
        continue;
      }

      if (!existing) {
        storage.saveHostProfile(buildSyncedHostProfile(u, serverStatus));
      } else if (
        existing.status !== serverStatus ||
        (!existing.email && Boolean(u.email)) ||
        !existing.syncedToServer
      ) {
        storage.saveHostProfile({
          ...existing,
          email: existing.email || u.email,
          status: serverStatus,
          reviewedAt:
            existing.status !== serverStatus &&
            (serverStatus === 'rejected' || serverStatus === 'suspended')
              ? new Date().toISOString()
              : existing.reviewedAt,
          syncedToServer: true,
        });
      }
    }
  } catch {
    // Keep existing local profiles when server fetch fails
  }

  return storage.getAllHostProfiles();
};

/** Syncs the currently signed-in user's Host status from CyberSoft API (e.g. after Admin approval on another browser). */
export const syncMyHostProfileFromServer = async (
  user: User,
): Promise<{ hostProfile: HostProfile | null; updatedUser: User | null }> => {
  const localProfile = storage.getHostProfile(user.id);
  if (user.role?.toUpperCase() === 'ADMIN') {
    return { hostProfile: localProfile, updatedUser: null };
  }

  try {
    const freshUser = await userApi.getById(user.id);
    if (!freshUser || freshUser.role?.toUpperCase() === 'ADMIN') {
      return { hostProfile: localProfile, updatedUser: null };
    }

    const serverStatus = parseHostStatusFromRole(freshUser.role);

    if (!serverStatus) {
      // Backfill legacy local-only registration once up to CyberSoft server
      if (localProfile && !localProfile.syncedToServer) {
        const pushed = await syncHostRoleToServer(freshUser, localProfile.status, localProfile);
        if (pushed) {
          const syncedLocal = { ...localProfile, syncedToServer: true };
          storage.saveHostProfile(syncedLocal);
          return {
            hostProfile: syncedLocal,
            updatedUser: pushed.role !== user.role ? { ...user, role: pushed.role } : null,
          };
        }
      }

      // If Admin removed this Host on another browser (reset role back to USER), mirror removal locally
      if (localProfile?.syncedToServer && freshUser.role?.toUpperCase() === 'USER') {
        storage.removeHostProfile(user.id);
        return {
          hostProfile: null,
          updatedUser: freshUser.role !== user.role ? { ...user, role: freshUser.role } : null,
        };
      }

      return {
        hostProfile: localProfile,
        updatedUser: freshUser.role !== user.role ? { ...user, role: freshUser.role } : null,
      };
    }

    const mergedUser = freshUser.role !== user.role ? { ...user, role: freshUser.role } : null;

    if (!localProfile) {
      const synced = buildSyncedHostProfile(freshUser, serverStatus);
      storage.saveHostProfile(synced);
      return { hostProfile: synced, updatedUser: mergedUser };
    }

    if (localProfile.status !== serverStatus || !localProfile.syncedToServer) {
      const updated: HostProfile = {
        ...localProfile,
        status: serverStatus,
        reviewedAt:
          localProfile.status !== serverStatus &&
          (serverStatus === 'rejected' || serverStatus === 'suspended')
            ? new Date().toISOString()
            : localProfile.reviewedAt,
        syncedToServer: true,
      };
      storage.saveHostProfile(updated);
      return { hostProfile: updated, updatedUser: mergedUser };
    }

    return { hostProfile: localProfile, updatedUser: mergedUser };
  } catch {
    return { hostProfile: localProfile, updatedUser: null };
  }
};
