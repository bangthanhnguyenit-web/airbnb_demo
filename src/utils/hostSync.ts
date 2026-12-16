import { userApi } from '../apis/userApi';
import type { HostApprovalStatus, HostProfile } from '../types/activity';
import type { User } from '../types/user';
import { storage } from './storage';
import {
  getBankNameByCode,
  getVietQrBankCode,
  isValidBankAccount,
  sanitizeBankAccountInput,
} from './vietqr';

const ROLE_BY_HOST_STATUS: Record<HostApprovalStatus, string> = {
  pending: 'HOST_PENDING',
  approved: 'HOST_APPROVED',
  rejected: 'HOST_REJECTED',
  suspended: 'HOST_SUSPENDED',
};

const COMPACT_ROLE_PREFIX: Record<HostApprovalStatus, string> = {
  pending: 'HOST_P',
  approved: 'HOST_A',
  rejected: 'HOST_R',
  suspended: 'HOST_S',
};

const inFlightHostSyncIds = new Set<number>();

const HOST_STATUS_BY_ROLE: Record<string, HostApprovalStatus> = {
  HOST_PENDING: 'pending',
  HOST_P: 'pending',
  HOST_APPROVED: 'approved',
  HOST_A: 'approved',
  HOST: 'approved',
  HOST_REJECTED: 'rejected',
  HOST_R: 'rejected',
  HOST_SUSPENDED: 'suspended',
  HOST_S: 'suspended',
};

export interface ParsedHostRoleMeta {
  status: HostApprovalStatus;
  bankName?: string;
  bankAccount?: string;
  identityNumber?: string;
  hasPayload: boolean;
}

/** Checks whether a phone string is empty or a temporary Google placeholder (0900000000). */
export const isPlaceholderPhone = (phone?: string): boolean => {
  const trimmed = (phone || '').trim();
  return !trimmed || trimmed === '0900000000';
};

/** Formats phone number for Admin/Profile UI without exposing dummy 0900000000 placeholder. */
export const formatPhoneDisplay = (phone?: string): string =>
  isPlaceholderPhone(phone) ? 'Chưa cập nhật SĐT' : phone!.trim();

/** Parses Host approval status and optional compact bank/CCCD metadata from User.role. */
export const parseHostMetaFromRole = (role?: string): ParsedHostRoleMeta | null => {
  if (!role) return null;
  const parts = role.trim().split('|');
  const status = HOST_STATUS_BY_ROLE[(parts[0] || '').trim().toUpperCase()];
  if (!status) return null;

  const bankCode = parts[1]?.trim();
  const bankAccount = parts[2]?.trim();
  const identityNumber = parts[3]?.trim();

  return {
    status,
    bankName: bankCode ? getBankNameByCode(bankCode) : undefined,
    bankAccount: bankAccount && isValidBankAccount(bankAccount) ? bankAccount : undefined,
    identityNumber:
      identityNumber && /^\d{9,12}$/.test(identityNumber) ? identityNumber : undefined,
    hasPayload: parts.length > 1 && Boolean(bankAccount || identityNumber),
  };
};

/** Maps a CyberSoft User.role string to HostApprovalStatus if the user is a Host, else null. */
export const parseHostStatusFromRole = (role?: string): HostApprovalStatus | null =>
  parseHostMetaFromRole(role)?.status || null;

/** Returns true if a User.role represents any Host state (pending/approved/rejected/suspended). */
export const isHostRole = (role?: string): boolean => parseHostStatusFromRole(role) !== null;

/** Encodes Host approval status and compact bank/CCCD fields within CyberSoft's 50-char role column. */
export const encodeHostServerRole = (
  status: HostApprovalStatus | 'USER',
  profile?: Partial<Pick<HostProfile, 'bankName' | 'bankAccount' | 'identityNumber'>> | null,
): string => {
  if (status === 'USER') return 'USER';
  const prefix = COMPACT_ROLE_PREFIX[status];
  if (!profile) return ROLE_BY_HOST_STATUS[status];

  const cleanBankAccount = isValidBankAccount(profile.bankAccount || '')
    ? sanitizeBankAccountInput(profile.bankAccount || '')
    : '';
  const cleanIdentity = /^\d{9,12}$/.test((profile.identityNumber || '').trim())
    ? (profile.identityNumber || '').trim()
    : '';

  if (!cleanBankAccount && !cleanIdentity) return ROLE_BY_HOST_STATUS[status];
  const bankCode = getVietQrBankCode(profile.bankName || 'Vietcombank').slice(0, 4);
  const full = `${prefix}|${bankCode}|${cleanBankAccount}|${cleanIdentity}`;
  if (full.length <= 48) return full;
  return `${prefix}|${bankCode}|${cleanBankAccount}|`.slice(0, 48);
};

/** Formats internal server role strings cleanly for user-facing badges and detail dialogs. */
export const formatUserRoleLabel = (role?: string): string => {
  const status = parseHostStatusFromRole(role);
  if (status === 'pending') return 'Host (Chờ duyệt)';
  if (status === 'approved') return 'Chủ nhà (Host)';
  if (status === 'rejected') return 'Host (Từ chối)';
  if (status === 'suspended') return 'Host (Tạm khóa)';
  if (role?.toUpperCase() === 'ADMIN') return 'ADMIN';
  return role || 'USER';
};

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

const buildSyncedHostProfile = (user: User, meta: ParsedHostRoleMeta): HostProfile => ({
  userId: user.id,
  fullName: user.name?.trim() || `User #${user.id}`,
  email: user.email,
  phone: isPlaceholderPhone(user.phone) ? 'Chưa cập nhật SĐT' : user.phone.trim(),
  identityNumber: meta.identityNumber || 'Chờ cập nhật CCCD',
  city: 'Hồ Chí Minh',
  propertyType: 'entire_home',
  bankName: meta.bankName || 'Vietcombank',
  bankAccount: meta.bankAccount || 'Chờ cập nhật',
  bio: 'Hồ sơ Chủ nhà đồng bộ từ máy chủ CyberSoft.',
  roomIds: [],
  status: meta.status,
  reviewedAt:
    meta.status === 'rejected' || meta.status === 'suspended' ? new Date().toISOString() : undefined,
  registeredAt: new Date().toISOString(),
  syncedToServer: true,
});

/** Pushes Host status and compact KYC/bank metadata onto CyberSoft User.role so other browsers see it. */
export const syncHostRoleToServer = async (
  user: User,
  status: HostApprovalStatus | 'USER',
  profile?: Partial<
    Pick<
      HostProfile,
      'fullName' | 'phone' | 'email' | 'bankName' | 'bankAccount' | 'identityNumber'
    >
  >,
): Promise<User | null> => {
  if (user.role?.toUpperCase() === 'ADMIN') return null;
  const fallbackLocal = storage.getHostProfile(user.id);
  const effectiveMeta = profile ?? fallbackLocal;
  const targetRole = encodeHostServerRole(status, effectiveMeta);

  const payloadBase = {
    id: user.id,
    name: profile?.fullName?.trim() || user.name || `User #${user.id}`,
    email: profile?.email?.trim() || user.email,
    phone: !isPlaceholderPhone(profile?.phone)
      ? profile!.phone!.trim()
      : !isPlaceholderPhone(user.phone)
        ? user.phone.trim()
        : '0900000000',
    birthday: user.birthday || '1995-01-01',
    gender: user.gender ?? true,
  };

  inFlightHostSyncIds.add(user.id);
  try {
    try {
      return await userApi.update(user.id, {
        ...payloadBase,
        role: targetRole,
      });
    } catch {
      const plainRole = status === 'USER' ? 'USER' : ROLE_BY_HOST_STATUS[status];
      if (plainRole !== targetRole) {
        return await userApi.update(user.id, {
          ...payloadBase,
          role: plainRole,
        });
      }
      return null;
    }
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
  profile?: Partial<
    Pick<
      HostProfile,
      'fullName' | 'phone' | 'email' | 'bankName' | 'bankAccount' | 'identityNumber'
    >
  >,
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

      const meta = parseHostMetaFromRole(u.role);
      const existing = localMap.get(u.id);

      if (!meta) {
        if (existing?.syncedToServer && u.role?.toUpperCase() === 'USER') {
          storage.removeHostProfile(u.id);
        }
        continue;
      }

      if (!existing) {
        storage.saveHostProfile(buildSyncedHostProfile(u, meta));
      } else {
        const nextBankAccount =
          !isValidBankAccount(existing.bankAccount) && meta.bankAccount
            ? meta.bankAccount
            : existing.bankAccount;
        const nextBankName =
          !isValidBankAccount(existing.bankAccount) && meta.bankName
            ? meta.bankName
            : existing.bankName;
        const nextIdentity =
          !/^\d{9,12}$/.test(existing.identityNumber) && meta.identityNumber
            ? meta.identityNumber
            : existing.identityNumber;
        const nextPhone =
          isPlaceholderPhone(existing.phone) && !isPlaceholderPhone(u.phone)
            ? u.phone.trim()
            : existing.phone;

        if (
          existing.status !== meta.status ||
          (!existing.email && Boolean(u.email)) ||
          !existing.syncedToServer ||
          nextBankAccount !== existing.bankAccount ||
          nextIdentity !== existing.identityNumber ||
          nextPhone !== existing.phone
        ) {
          storage.saveHostProfile({
            ...existing,
            email: existing.email || u.email,
            phone: nextPhone,
            bankName: nextBankName,
            bankAccount: nextBankAccount,
            identityNumber: nextIdentity,
            status: meta.status,
            reviewedAt:
              existing.status !== meta.status &&
              (meta.status === 'rejected' || meta.status === 'suspended')
                ? new Date().toISOString()
                : existing.reviewedAt,
            syncedToServer: true,
          });
        }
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

    const meta = parseHostMetaFromRole(freshUser.role);

    if (!meta) {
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

    const serverStatus = meta.status;
    const mergedUser = freshUser.role !== user.role ? { ...user, role: freshUser.role } : null;

    if (!localProfile) {
      const synced = buildSyncedHostProfile(freshUser, meta);
      storage.saveHostProfile(synced);
      return { hostProfile: synced, updatedUser: mergedUser };
    }

    // Backfill bank/CCCD onto server if local browser has real bank/CCCD and server role didn't encode it yet
    if (
      !meta.hasPayload &&
      (isValidBankAccount(localProfile.bankAccount) || /^\d{9,12}$/.test(localProfile.identityNumber))
    ) {
      const pushed = await syncHostRoleToServer(freshUser, serverStatus, localProfile);
      if (pushed) {
        const updated: HostProfile = {
          ...localProfile,
          status: serverStatus,
          syncedToServer: true,
        };
        storage.saveHostProfile(updated);
        return {
          hostProfile: updated,
          updatedUser: pushed.role !== user.role ? { ...user, role: pushed.role } : mergedUser,
        };
      }
    }

    const nextBankAccount =
      !isValidBankAccount(localProfile.bankAccount) && meta.bankAccount
        ? meta.bankAccount
        : localProfile.bankAccount;
    const nextBankName =
      !isValidBankAccount(localProfile.bankAccount) && meta.bankName
        ? meta.bankName
        : localProfile.bankName;
    const nextIdentity =
      !/^\d{9,12}$/.test(localProfile.identityNumber) && meta.identityNumber
        ? meta.identityNumber
        : localProfile.identityNumber;

    if (
      localProfile.status !== serverStatus ||
      !localProfile.syncedToServer ||
      nextBankAccount !== localProfile.bankAccount ||
      nextIdentity !== localProfile.identityNumber
    ) {
      const updated: HostProfile = {
        ...localProfile,
        bankName: nextBankName,
        bankAccount: nextBankAccount,
        identityNumber: nextIdentity,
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
