import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Ban,
  BedDouble,
  Check,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { locationApi } from '../../apis/locationApi';
import { roomApi } from '../../apis/roomApi';
import { userApi } from '../../apis/userApi';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { HostVietQrPreview } from '../../components/host/HostVietQrPreview';
import { useAppSelector } from '../../hooks/useAppSelector';
import { ROOM_ACCESS_LABELS } from '../../constants/hostOnboarding';
import { ROUTES } from '../../constants/routes';
import type {
  ActivityItem,
  HostApprovalStatus,
  HostPost,
  HostProfile,
} from '../../types/activity';
import type { LocationItem } from '../../types/location';
import type { RoomItem } from '../../types/room';
import {
  formatDateDisplay,
  formatDateTimeDisplay,
  formatPrice,
  getErrorMessage,
} from '../../utils/format';
import {
  encodeHostServerRole,
  formatPhoneDisplay,
  getHostReapplyCooldown,
  isPlaceholderPhone,
  publishPendingHostRoom,
  syncAllHostProfilesFromServer,
  syncHostRoleToServer,
  syncHostRoleToServerById,
} from '../../utils/hostSync';
import {
  HOST_CONTENT_CHANGED_EVENT,
  HOST_PROFILES_CHANGED_EVENT,
  storage,
} from '../../utils/storage';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';
import { sanitizeBankAccountInput, VIETQR_BANK_OPTIONS } from '../../utils/vietqr';

const STATUS_BADGES: Record<HostApprovalStatus, { label: string; className: string }> = {
  pending: { label: 'Chờ duyệt', className: 'bg-amber-50 text-amber-700' },
  approved: { label: 'Đang hoạt động', className: 'bg-emerald-50 text-emerald-700' },
  suspended: { label: 'Tạm khóa', className: 'bg-neutral-200 text-neutral-700' },
  rejected: { label: 'Từ chối', className: 'bg-rose-50 text-rose-700' },
};

const PROPERTY_TYPE_LABELS: Record<HostProfile['propertyType'], string> = {
  entire_home: 'Toàn bộ nhà riêng',
  apartment: 'Căn hộ chung cư',
  villa: 'Biệt thự',
  private_room: 'Phòng riêng',
};

const REJECT_PRESET_REASONS = [
  'Thông tin CCCD/CMND chưa hợp lệ hoặc chưa rõ ràng',
  'Số tài khoản ngân hàng / thông tin nhận tiền chưa khớp',
  'Địa chỉ chỗ ở chưa chính xác hoặc thiếu thông tin',
  'Số điện thoại liên hệ chưa xác thực được',
  'Hình ảnh / mô tả chỗ ở chưa đạt tiêu chuẩn Airbnb',
];

const SUSPEND_PRESET_REASONS = [
  'Vi phạm tiêu chuẩn vệ sinh hoặc an toàn PCCC',
  'Nhận nhiều phản hồi tiêu cực từ khách đặt phòng',
  'Cần xác minh lại thông tin chủ nhà và chỗ ở',
];

export function AdminHostsPage() {
  const currency = useAppSelector((state) => state.currency.code);
  const [activeTab, setActiveTab] = useState<'hosts' | 'rooms' | 'activities' | 'posts'>('hosts');
  const [profiles, setProfiles] = useState<HostProfile[]>(() => storage.getAllHostProfiles());
  const [posts, setPosts] = useState<HostPost[]>(() => storage.getHostPosts());
  const [activities, setActivities] = useState<ActivityItem[]>(() => storage.getHostActivities());
  const [roomOwners, setRoomOwners] = useState(() => storage.getAllRoomOwners());
  const [allRooms, setAllRooms] = useState<RoomItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [roomsLoaded, setRoomsLoaded] = useState(false);
  const [hiddenRoomIds, setHiddenRoomIds] = useState<number[]>(() => storage.getHiddenRoomIds());

  const [statusFilter, setStatusFilter] = useState<'all' | HostApprovalStatus>('all');
  const [keyword, setKeyword] = useState('');

  const [detailTarget, setDetailTarget] = useState<HostProfile | null>(null);
  const [editTarget, setEditTarget] = useState<HostProfile | null>(null);
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    city: '',
    bankName: 'Vietcombank',
    bankAccount: '',
    propertyType: 'entire_home' as HostProfile['propertyType'],
  });

  const [actionTarget, setActionTarget] = useState<{
    profile: HostProfile;
    action: 'rejected' | 'suspended';
  } | null>(null);
  const [actionReason, setActionReason] = useState('');
  const [actionConfirmed, setActionConfirmed] = useState(false);
  const [submittingAction, setSubmittingAction] = useState(false);

  const [createHostOpen, setCreateHostOpen] = useState(false);
  const [creatingHost, setCreatingHost] = useState(false);
  const [syncingServer, setSyncingServer] = useState(false);
  const [newHostForm, setNewHostForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    identityNumber: '',
    city: 'Hồ Chí Minh',
    bankName: 'Vietcombank',
    bankAccount: '',
    propertyType: 'entire_home' as HostProfile['propertyType'],
  });

  const refreshAll = useCallback(() => {
    storage.reclaimUnapprovedHostRooms();
    setProfiles(storage.getAllHostProfiles());
    setPosts(storage.getHostPosts());
    setActivities(storage.getHostActivities());
    setRoomOwners(storage.getAllRoomOwners());
    setHiddenRoomIds(storage.getHiddenRoomIds());
  }, []);

  const loadHostRoomsAndLocations = useCallback(async () => {
    try {
      const [fetchedRooms, fetchedLocations] = await Promise.all([
        roomApi.getAll(true),
        locationApi.getAll().catch(() => [] as LocationItem[]),
      ]);
      setAllRooms(fetchedRooms || []);
      if (fetchedLocations.length > 0) {
        setLocations(fetchedLocations);
      }
      setRoomsLoaded(true);
    } catch {
      const localRooms = storage.getLocalHostRooms();
      if (localRooms.length > 0) {
        setAllRooms(localRooms);
        setRoomsLoaded(true);
      }
    }
  }, []);

  const syncFromServer = useCallback(
    async (forceRefresh = false) => {
      try {
        setSyncingServer(true);
        await Promise.all([
          syncAllHostProfilesFromServer(forceRefresh),
          loadHostRoomsAndLocations(),
        ]);
        refreshAll();
      } finally {
        setSyncingServer(false);
      }
    },
    [loadHostRoomsAndLocations, refreshAll],
  );

  useEffect(() => {
    void syncFromServer(true);
    const handleContentRefresh = () => {
      refreshAll();
      void loadHostRoomsAndLocations();
    };
    const handleFocus = () => {
      void syncFromServer(true);
    };
    window.addEventListener(HOST_PROFILES_CHANGED_EVENT, handleContentRefresh);
    window.addEventListener(HOST_CONTENT_CHANGED_EVENT, handleContentRefresh);
    window.addEventListener('storage', handleContentRefresh);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener(HOST_PROFILES_CHANGED_EVENT, handleContentRefresh);
      window.removeEventListener(HOST_CONTENT_CHANGED_EVENT, handleContentRefresh);
      window.removeEventListener('storage', handleContentRefresh);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loadHostRoomsAndLocations, refreshAll, syncFromServer]);

  const locationMap = useMemo(
    () => new Map(locations.map((loc) => [loc.id, `${loc.tenViTri}, ${loc.tinhThanh}`])),
    [locations],
  );

  const hostRooms = useMemo(() => {
    const profileById = new Map(profiles.map((p) => [p.userId, p]));
    const ownerProfileByRoomId = new Map<number, HostProfile>();
    for (const p of profiles) {
      for (const rId of p.roomIds) {
        if (!ownerProfileByRoomId.has(rId)) {
          ownerProfileByRoomId.set(rId, p);
        }
      }
    }

    return allRooms
      .map((room) => {
        const explicitOwner = roomOwners[room.id];
        const profileByRoom = ownerProfileByRoomId.get(room.id);
        const isHostRoom =
          explicitOwner?.ownerRole === 'HOST' || (!explicitOwner && Boolean(profileByRoom));
        if (!isHostRoom) return null;

        const ownerId = explicitOwner?.ownerId ?? profileByRoom?.userId;
        const hostProfile = (ownerId ? profileById.get(ownerId) : undefined) || profileByRoom;
        if (hostProfile?.status === 'pending' || hostProfile?.status === 'rejected') {
          return null;
        }
        const ownerName =
          hostProfile?.fullName || explicitOwner?.ownerName || 'Chủ nhà (Host)';

        return {
          room,
          ownerId,
          ownerName,
          hostProfile: hostProfile || null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [allRooms, profiles, roomOwners]);

  const roomCountByHost = useMemo(() => {
    const map = new Map<number, Set<number>>();
    for (const profile of profiles) {
      map.set(profile.userId, new Set(roomsLoaded ? [] : profile.roomIds));
    }
    if (roomsLoaded) {
      for (const item of hostRooms) {
        if (item.ownerId) {
          if (!map.has(item.ownerId)) map.set(item.ownerId, new Set());
          map.get(item.ownerId)!.add(item.room.id);
        }
      }
    } else {
      for (const owner of Object.values(roomOwners)) {
        if (owner.ownerId && map.has(owner.ownerId)) {
          map.get(owner.ownerId)!.add(owner.roomId);
        }
      }
    }
    return map;
  }, [hostRooms, profiles, roomOwners, roomsLoaded]);

  const filteredHostRooms = useMemo(() => {
    if (!keyword.trim()) return hostRooms;
    return hostRooms.filter(({ room, ownerName }) =>
      matchesVietnameseKeyword(
        `${room.tenPhong} #${room.id} ${ownerName} ${locationMap.get(room.maViTri) || ''}`,
        keyword,
      ),
    );
  }, [hostRooms, keyword, locationMap]);

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (
        keyword.trim() &&
        !matchesVietnameseKeyword(
          `${p.fullName} ${p.phone} ${p.identityNumber} ${p.email || ''} ${p.city}`,
          keyword,
        )
      ) {
        return false;
      }
      return true;
    });
  }, [profiles, statusFilter, keyword]);

  const filteredPosts = useMemo(() => {
    if (!keyword.trim()) return posts;
    return posts.filter((p) =>
      matchesVietnameseKeyword(`${p.title} ${p.hostName} ${p.city} ${p.category}`, keyword),
    );
  }, [posts, keyword]);

  const filteredActivities = useMemo(() => {
    if (!keyword.trim()) return activities;
    return activities.filter((a) =>
      matchesVietnameseKeyword(`${a.title} ${a.hostName} ${a.city} ${a.category}`, keyword),
    );
  }, [activities, keyword]);

  const counts = useMemo(
    () => ({
      total: profiles.length,
      pending: profiles.filter((p) => p.status === 'pending').length,
      approved: profiles.filter((p) => p.status === 'approved').length,
      blocked: profiles.filter((p) => p.status === 'rejected' || p.status === 'suspended').length,
    }),
    [profiles],
  );

  const handleApprove = async (profile: HostProfile) => {
    const approvedProfile = storage.updateHostStatus(profile.userId, 'approved') || {
      ...profile,
      status: 'approved' as const,
    };
    const published = await publishPendingHostRoom(approvedProfile);
    if (published) {
      await loadHostRoomsAndLocations();
    }
    refreshAll();
    await syncHostRoleToServerById(
      profile.userId,
      'approved',
      published?.hostProfile || approvedProfile,
    );
    toast.success(
      published
        ? `Đã phê duyệt Host ${profile.fullName} và tự động đăng phòng "${published.roomTitle}"!`
        : `Đã kích hoạt quyền Host cho ${profile.fullName}`,
    );
  };

  const openReasonModal = (profile: HostProfile, action: 'rejected' | 'suspended') => {
    setActionTarget({ profile, action });
    setActionReason('');
    setActionConfirmed(false);
  };

  const handleConfirmReasonAction = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!actionTarget) return;

    const cleanReason = actionReason.trim();
    if (cleanReason.length < 5) {
      toast.error('Vui lòng nhập hoặc chọn lý do cụ thể (tối thiểu 5 ký tự)');
      return;
    }
    if (!actionConfirmed) {
      toast.error('Vui lòng tích vào ô xác nhận trước khi thực hiện');
      return;
    }

    const targetProfile = actionTarget.profile;
    const targetAction = actionTarget.action;
    try {
      setSubmittingAction(true);
      storage.updateHostStatus(targetProfile.userId, targetAction, cleanReason);
      if (targetAction === 'rejected') {
        storage.reclaimUnapprovedHostRooms(targetProfile.userId);
      }
      refreshAll();
      setActionTarget(null);
      setActionReason('');
      setActionConfirmed(false);
      await syncHostRoleToServerById(targetProfile.userId, targetAction, targetProfile);
      toast.success(
        targetAction === 'suspended'
          ? `Đã tạm khóa Host ${targetProfile.fullName}`
          : `Đã từ chối hồ sơ của ${targetProfile.fullName}`,
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const openEditModal = (profile: HostProfile) => {
    setEditTarget(profile);
    setEditForm({
      fullName: profile.fullName,
      phone: isPlaceholderPhone(profile.phone) ? '' : profile.phone,
      city: profile.city,
      bankName: profile.bankName,
      bankAccount: profile.bankAccount,
      propertyType: profile.propertyType,
    });
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const updatedProfile: HostProfile = {
      ...editTarget,
      ...editForm,
      phone: editForm.phone.trim(),
      bankAccount: sanitizeBankAccountInput(editForm.bankAccount),
      syncedToServer: true,
    };
    storage.saveHostProfile(updatedProfile);
    refreshAll();
    setEditTarget(null);
    await syncHostRoleToServerById(updatedProfile.userId, updatedProfile.status, updatedProfile);
    toast.success('Đã cập nhật thông tin Host');
  };

  const handleDeleteHost = async (profile: HostProfile) => {
    if (!window.confirm(`Xóa hoàn toàn hồ sơ Host "${profile.fullName}"?`)) return;
    storage.removeHostProfile(profile.userId);
    refreshAll();
    await syncHostRoleToServerById(profile.userId, 'USER');
    toast.success('Đã xóa hồ sơ Host');
  };

  const handleTogglePost = (post: HostPost) => {
    const nextStatus: HostPost['status'] = post.status === 'published' ? 'hidden' : 'published';
    storage.saveHostPost({ ...post, status: nextStatus, updatedAt: new Date().toISOString() });
    refreshAll();
    toast.success(nextStatus === 'published' ? 'Đã hiện bài viết' : 'Đã ẩn bài viết');
  };

  const handleDeletePost = (post: HostPost) => {
    if (!window.confirm(`Xóa bài viết "${post.title}"?`)) return;
    storage.deleteHostPost(post.id);
    refreshAll();
    toast.success('Đã xóa bài viết của Host');
  };

  const handleToggleActivity = (activity: ActivityItem) => {
    const nextStatus = activity.status === 'hidden' ? 'published' : 'hidden';
    storage.saveHostActivity({ ...activity, status: nextStatus });
    refreshAll();
    toast.success(
      nextStatus === 'published' ? 'Đã hiện trải nghiệm/dịch vụ' : 'Đã ẩn trải nghiệm/dịch vụ',
    );
  };

  const handleDeleteActivity = (activity: ActivityItem) => {
    if (!window.confirm(`Xóa "${activity.title}"?`)) return;
    storage.deleteHostActivity(activity.id);
    refreshAll();
    toast.success('Đã xóa trải nghiệm/dịch vụ của Host');
  };

  const handleToggleRoomVisibility = (room: RoomItem) => {
    const nowHidden = storage.toggleRoomHidden(room.id);
    refreshAll();
    toast.success(
      nowHidden
        ? `Đã ẩn phòng "${room.tenPhong}" khỏi trang công khai`
        : `Đã hiển thị lại phòng "${room.tenPhong}"`,
    );
  };

  const handleDeleteHostRoom = async (room: RoomItem, ownerId?: number) => {
    if (!window.confirm(`Xóa phòng "${room.tenPhong}" (#${room.id})?`)) return;
    try {
      await roomApi.remove(room.id);
      if (ownerId) {
        const targetHost = storage.getHostProfile(ownerId);
        if (targetHost && targetHost.roomIds.includes(room.id)) {
          storage.saveHostProfile({
            ...targetHost,
            roomIds: targetHost.roomIds.filter((id) => id !== room.id),
          });
        }
      }
      setAllRooms((prev) => prev.filter((item) => item.id !== room.id));
      refreshAll();
      toast.success('Đã xóa phòng của Host');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể xóa phòng'));
    }
  };

  const handleCreateHost = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setCreatingHost(true);
      const createdUser = await userApi.create({
        id: 0,
        name: newHostForm.fullName.trim(),
        email: newHostForm.email.trim(),
        password: newHostForm.password,
        phone: newHostForm.phone.trim(),
        birthday: '1995-01-01',
        gender: true,
        role: encodeHostServerRole('approved', {
          bankName: newHostForm.bankName,
          bankAccount: sanitizeBankAccountInput(newHostForm.bankAccount),
          identityNumber: newHostForm.identityNumber.trim(),
        }),
      });

      const createdProfile: HostProfile = {
        userId: createdUser.id,
        fullName: newHostForm.fullName.trim(),
        email: createdUser.email,
        phone: newHostForm.phone.trim(),
        identityNumber: newHostForm.identityNumber.trim(),
        city: newHostForm.city.trim(),
        propertyType: newHostForm.propertyType,
        bankName: newHostForm.bankName,
        bankAccount: sanitizeBankAccountInput(newHostForm.bankAccount),
        bio: 'Tạo trực tiếp từ Quản lý Host.',
        roomIds: [],
        status: 'approved',
        reviewedAt: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
        syncedToServer: true,
      };
      storage.saveHostProfile(createdProfile);
      await syncHostRoleToServer(createdUser, 'approved', createdProfile);

      refreshAll();
      setCreateHostOpen(false);
      setNewHostForm({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        identityNumber: '',
        city: 'Hồ Chí Minh',
        bankName: 'Vietcombank',
        bankAccount: '',
        propertyType: 'entire_home',
      });
      toast.success(`Đã tạo mới và kích hoạt Host "${createdUser.name}"!`);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tạo tài khoản Host mới'));
    } finally {
      setCreatingHost(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900">Quản lý Host & Bài đăng</h1>
          <p className="text-sm text-neutral-500">
            Phê duyệt hồ sơ Chủ nhà, quản lý trạng thái hoạt động và kiểm duyệt bài viết từ Host
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingServer}
            onClick={() => void syncFromServer(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${syncingServer ? 'animate-spin' : ''}`} />
            {syncingServer ? 'Đang đồng bộ...' : 'Đồng bộ server'}
          </button>
          <button
            type="button"
            onClick={() => setCreateHostOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <Plus className="h-4 w-4" /> Thêm Host mới
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-semibold text-neutral-500">Tổng hồ sơ Host</p>
          <p className="mt-1.5 text-2xl font-extrabold text-neutral-900">{counts.total}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
          <p className="text-xs font-semibold text-amber-700">Chờ phê duyệt</p>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-800">{counts.pending}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-xs font-semibold text-emerald-700">Đang hoạt động</p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-800">{counts.approved}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-semibold text-neutral-500">Từ chối / Tạm khóa</p>
          <p className="mt-1.5 text-2xl font-extrabold text-neutral-900">{counts.blocked}</p>
        </div>
      </div>

      {/* Top Module Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('hosts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'hosts'
                ? 'bg-neutral-900 text-white'
                : 'border border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Danh sách Host ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rooms')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'rooms'
                ? 'bg-neutral-900 text-white'
                : 'border border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <BedDouble className="h-4 w-4" />
            Phòng của Host ({hostRooms.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activities')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'activities'
                ? 'bg-neutral-900 text-white'
                : 'border border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <Compass className="h-4 w-4" />
            Trải nghiệm &amp; Dịch vụ ({activities.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('posts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'posts'
                ? 'bg-neutral-900 text-white'
                : 'border border-neutral-300 bg-white text-neutral-700'
            }`}
          >
            <FileText className="h-4 w-4" />
            Bài viết Cẩm nang ({posts.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={
              activeTab === 'hosts'
                ? 'Tìm tên, SĐT, CCCD...'
                : activeTab === 'rooms'
                  ? 'Tìm tên phòng, tên Host...'
                  : activeTab === 'activities'
                    ? 'Tìm trải nghiệm, dịch vụ, Host...'
                    : 'Tìm tiêu đề bài viết, tên Host...'
            }
            className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>
      </div>

      {activeTab === 'hosts' ? (
        <>
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'approved', 'suspended', 'rejected'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  statusFilter === status
                    ? 'bg-rose-600 text-white'
                    : 'border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50'
                }`}
              >
                {status === 'all' ? 'Tất cả' : STATUS_BADGES[status].label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="px-4 py-3.5">User ID</th>
                    <th className="px-4 py-3.5">Họ tên Host</th>
                    <th className="px-4 py-3.5">CCCD / SĐT</th>
                    <th className="px-4 py-3.5">Ngân hàng</th>
                    <th className="px-4 py-3.5">Nội dung đã đăng</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {filteredProfiles.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                        Không có hồ sơ Host nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    filteredProfiles.map((profile) => {
                      const badge = STATUS_BADGES[profile.status];
                      const hostRoomCount = roomCountByHost.get(profile.userId)?.size || 0;
                      const hostPostCount = posts.filter(
                        (p) => p.hostUserId === profile.userId,
                      ).length;
                      const hostActivityCount = activities.filter(
                        (a) => a.hostUserId === profile.userId,
                      ).length;

                      return (
                        <tr key={profile.userId} className="hover:bg-neutral-50/70">
                          <td className="px-4 py-3 font-semibold">#{profile.userId}</td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-neutral-900">{profile.fullName}</p>
                            <p className="text-xs text-neutral-500">
                              {PROPERTY_TYPE_LABELS[profile.propertyType]} · {profile.city}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-neutral-700">
                            <p>CCCD: {profile.identityNumber}</p>
                            <p>SĐT: {formatPhoneDisplay(profile.phone)}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-neutral-700">
                            <p className="font-semibold">{profile.bankName}</p>
                            <p>{profile.bankAccount}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-neutral-700">
                            <p className="font-semibold">
                              {hostRoomCount} phòng · {hostActivityCount} TN/DV
                            </p>
                            <p className="text-neutral-500">{hostPostCount} bài viết</p>
                            {profile.status === 'pending' && profile.pendingRoom && (
                              <p className="mt-0.5 text-[11px] font-semibold text-amber-700">
                                1 chỗ ở dự kiến chờ duyệt
                              </p>
                            )}
                            {profile.status === 'approved' &&
                              hostRoomCount === 0 &&
                              !profile.pendingRoom && (
                                <p className="mt-0.5 text-[11px] text-neutral-400">
                                  Chưa đăng từ /hosting
                                </p>
                              )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.className}`}
                            >
                              {profile.status === 'pending' && <Clock className="h-3 w-3" />}
                              {profile.status === 'approved' && <Check className="h-3 w-3" />}
                              {profile.status === 'suspended' && <Ban className="h-3 w-3" />}
                              {profile.status === 'rejected' && <XCircle className="h-3 w-3" />}
                              {badge.label}
                            </span>
                            {profile.status === 'rejected' && (() => {
                              const cooldown = getHostReapplyCooldown(profile);
                              if (!cooldown) return null;
                              return (
                                <p className="mt-1 text-[11px] text-rose-600">
                                  {cooldown.isBlocked
                                    ? `ĐK lại sau ${cooldown.remainingText}`
                                    : 'Đã đủ 2 ngày (có thể ĐK lại)'}
                                </p>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailTarget(profile)}
                                title="Xem chi tiết"
                                className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(profile)}
                                title="Chỉnh sửa thông tin Host"
                                className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>

                              {profile.status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => handleApprove(profile)}
                                  title={
                                    profile.status === 'suspended' ? 'Mở khóa Host' : 'Phê duyệt Host'
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  {profile.status === 'suspended' ? (
                                    <>
                                      <Unlock className="h-3.5 w-3.5" /> Mở
                                    </>
                                  ) : (
                                    <>
                                      <Check className="h-3.5 w-3.5" /> Duyệt
                                    </>
                                  )}
                                </button>
                              )}

                              {profile.status === 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => openReasonModal(profile, 'suspended')}
                                  title="Tạm khóa quyền Host"
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  <Ban className="h-3.5 w-3.5" /> Khóa
                                </button>
                              )}

                              {profile.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => openReasonModal(profile, 'rejected')}
                                  title="Từ chối hồ sơ"
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" /> Từ chối
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => handleDeleteHost(profile)}
                                title="Xóa hồ sơ Host"
                                className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : activeTab === 'rooms' ? (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 bg-neutral-50/70 px-4 py-2.5 text-xs text-neutral-600">
            <span>
              Hiển thị các <strong>Phòng cho thuê</strong> do Host đã được Admin duyệt đăng tải
              tại <code>/hosting</code>.
            </span>
            <Link
              to={ROUTES.ADMIN_ROOMS}
              className="inline-flex items-center gap-1 font-bold text-[#FF385C] hover:underline"
            >
              Mở trang Quản lý phòng <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5">ID</th>
                  <th className="px-4 py-3.5">Ảnh</th>
                  <th className="px-4 py-3.5">Phòng cho thuê</th>
                  <th className="px-4 py-3.5">Chủ nhà (Host)</th>
                  <th className="px-4 py-3.5">Giá / đêm</th>
                  <th className="px-4 py-3.5">Hiển thị</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredHostRooms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                      <p className="font-semibold text-neutral-700">
                        Chưa ghi nhận phòng cho thuê nào của Host trên trình duyệt này.
                      </p>
                      <p className="mt-1 text-xs">
                        Nếu phòng đã được đăng trên server CyberSoft từ máy khác, hãy kiểm tra thêm
                        tại{' '}
                        <Link
                          to={ROUTES.ADMIN_ROOMS}
                          className="font-bold text-[#FF385C] hover:underline"
                        >
                          Quản lý phòng
                        </Link>
                        .
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredHostRooms.map(({ room, ownerId, ownerName, hostProfile }) => {
                    const isHidden = hiddenRoomIds.includes(room.id);
                    const hostNotApproved = hostProfile && hostProfile.status !== 'approved';
                    const hostBadge = hostProfile ? STATUS_BADGES[hostProfile.status] : null;
                    return (
                      <tr key={room.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3 font-semibold">#{room.id}</td>
                        <td className="px-4 py-3">
                          <ImageWithFallback
                            src={room.hinhAnh}
                            alt={room.tenPhong}
                            className="h-12 w-16 rounded-lg object-cover"
                          />
                        </td>
                        <td className="max-w-xs px-4 py-3">
                          <p className="truncate font-bold text-neutral-900">{room.tenPhong}</p>
                          <p className="text-xs text-neutral-500">
                            {locationMap.get(room.maViTri) || `Khu vực #${room.maViTri}`} ·{' '}
                            {room.khach} khách
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-bold text-neutral-800">
                            {ownerName}
                            {ownerId ? ` (#${ownerId})` : ''}
                          </p>
                          {hostBadge && (
                            <span
                              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${hostBadge.className}`}
                            >
                              {hostBadge.label}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold text-neutral-900">
                          {formatPrice(room.giaTien, currency)}
                        </td>
                        <td className="px-4 py-3">
                          {isHidden ? (
                            <span className="rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-bold text-neutral-600">
                              Đang ẩn
                            </span>
                          ) : hostNotApproved ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                hostProfile?.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {hostProfile?.status === 'rejected'
                                ? 'Host bị từ chối'
                                : hostProfile?.status === 'suspended'
                                  ? 'Host tạm khóa'
                                  : 'Chờ duyệt Host'}
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                              Đang hiển thị
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/room/${room.id}`}
                              title="Xem trang phòng"
                              className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleToggleRoomVisibility(room)}
                              title={isHidden ? 'Hiện phòng' : 'Ẩn phòng'}
                              className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                            >
                              {isHidden ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteHostRoom(room, ownerId)}
                              title="Xóa phòng"
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'activities' ? (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5">Ảnh</th>
                  <th className="px-4 py-3.5">Tên Trải nghiệm / Dịch vụ</th>
                  <th className="px-4 py-3.5">Loại &amp; Danh mục</th>
                  <th className="px-4 py-3.5">Chủ nhà (Host)</th>
                  <th className="px-4 py-3.5">Giá</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredActivities.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-neutral-500">
                      <p className="font-semibold text-neutral-700">
                        Chưa có trải nghiệm hoặc dịch vụ nào do Host đăng.
                      </p>
                      <p className="mt-1 text-xs">
                        Host đã duyệt có thể tạo tại <strong>Trung tâm Chủ nhà (/hosting)</strong>{' '}
                        → <strong>Đăng trải nghiệm / Đăng dịch vụ</strong> (lưu trên trình duyệt hiện
                        tại).
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredActivities.map((item) => {
                    const isHidden = item.status === 'hidden';
                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/70">
                        <td className="px-4 py-3">
                          <ImageWithFallback
                            src={item.image}
                            alt={item.title}
                            className="h-12 w-16 rounded-lg object-cover"
                          />
                        </td>
                        <td className="max-w-xs px-4 py-3">
                          <p className="truncate font-bold text-neutral-900">{item.title}</p>
                          <p className="text-xs text-neutral-500">
                            {item.city} · {item.duration} · Tối đa {item.maxGuests} khách
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 font-bold ${
                              item.kind === 'experience'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {item.kind === 'experience' ? 'Trải nghiệm' : 'Dịch vụ'}
                          </span>
                          <p className="mt-1 text-neutral-600">{item.category}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-neutral-700">
                          {item.hostName}
                          {item.hostUserId ? ` (#${item.hostUserId})` : ''}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-neutral-900">
                          {formatPrice(item.priceUsd, currency)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              isHidden
                                ? 'bg-neutral-100 text-neutral-600'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {isHidden ? 'Đã ẩn' : 'Đang hiển thị'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleActivity(item)}
                              title={isHidden ? 'Hiển thị lại' : 'Ẩn tạm thời'}
                              className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                            >
                              {isHidden ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteActivity(item)}
                              title="Xóa trải nghiệm/dịch vụ"
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5">Ảnh</th>
                  <th className="px-4 py-3.5">Tiêu đề bài viết</th>
                  <th className="px-4 py-3.5">Tác giả (Host)</th>
                  <th className="px-4 py-3.5">Danh mục</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredPosts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                      <p className="font-semibold text-neutral-700">
                        Chưa có bài viết Cẩm nang (Blog) nào do Host đăng.
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                        • <strong>Phòng cho thuê</strong> của Host nằm ở tab{' '}
                        <button
                          type="button"
                          onClick={() => setActiveTab('rooms')}
                          className="font-bold text-[#FF385C] hover:underline"
                        >
                          Phòng của Host ({hostRooms.length})
                        </button>{' '}
                        hoặc trang{' '}
                        <Link
                          to={ROUTES.ADMIN_ROOMS}
                          className="font-bold text-[#FF385C] hover:underline"
                        >
                          Quản lý phòng
                        </Link>
                        .
                        <br />• <strong>Bài viết Cẩm nang</strong> chỉ xuất hiện sau khi Host được
                        Admin duyệt, vào <strong>Trung tâm Chủ nhà (/hosting)</strong> → bấm{' '}
                        <strong>Đăng bài viết</strong> (trên cùng trình duyệt do dự án thuần
                        Front-End lưu ở <code>localStorage</code>).
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredPosts.map((post) => (
                    <tr key={post.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3">
                        <ImageWithFallback
                          src={post.image}
                          alt={post.title}
                          className="h-12 w-16 rounded-lg object-cover"
                        />
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <p className="truncate font-bold text-neutral-900">{post.title}</p>
                        <p className="text-xs text-neutral-500">
                          {post.city} · {formatDateDisplay(post.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-neutral-700">
                        {post.hostName} (#{post.hostUserId})
                      </td>
                      <td className="px-4 py-3 text-xs text-neutral-600">{post.category}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            post.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-neutral-100 text-neutral-600'
                          }`}
                        >
                          {post.status === 'published' ? 'Đang hiển thị' : 'Đã ẩn'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePost(post)}
                            title={post.status === 'published' ? 'Ẩn bài viết' : 'Hiện bài viết'}
                            className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                          >
                            {post.status === 'published' ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post)}
                            title="Xóa bài viết"
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Host Detail Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Chi tiết hồ sơ Host #{detailTarget.userId}</h3>
              <button type="button" onClick={() => setDetailTarget(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-neutral-700">
              <p>
                <strong>Họ tên:</strong> {detailTarget.fullName}
              </p>
              <p>
                <strong>Email:</strong> {detailTarget.email || 'Chưa cập nhật'}
              </p>
              <p>
                <strong>SĐT:</strong> {formatPhoneDisplay(detailTarget.phone)}
              </p>
              <p>
                <strong>CCCD/CMND:</strong> {detailTarget.identityNumber}
              </p>
              <p>
                <strong>Thành phố &amp; Loại nhà:</strong> {detailTarget.city} ·{' '}
                {detailTarget.propertyCategory || PROPERTY_TYPE_LABELS[detailTarget.propertyType]}
                {detailTarget.roomAccessType
                  ? ` (${ROOM_ACCESS_LABELS[detailTarget.roomAccessType]})`
                  : ''}
              </p>
              {detailTarget.addressDetail?.fullAddress && (
                <p>
                  <strong>Địa chỉ xác nhận:</strong> {detailTarget.addressDetail.fullAddress} (
                  {detailTarget.exactLocationOnMap ? 'Vị trí chính xác' : 'Vị trí gần đúng'})
                </p>
              )}
              {typeof detailTarget.bedroomLock === 'boolean' && (
                <p>
                  <strong>Ổ khóa phòng ngủ:</strong>{' '}
                  {detailTarget.bedroomLock ? 'Có ổ khóa riêng' : 'Không khóa riêng'}
                </p>
              )}
              <p>
                <strong>Tài khoản ngân hàng:</strong> {detailTarget.bankName} —{' '}
                {detailTarget.bankAccount}
              </p>
              <div className="pt-1">
                <HostVietQrPreview
                  compact
                  bankName={detailTarget.bankName}
                  bankAccount={detailTarget.bankAccount}
                  accountHolder={detailTarget.fullName}
                  title="Mã VietQR của Host"
                />
              </div>
              <p>
                <strong>Giới thiệu:</strong> {detailTarget.bio || 'Không có'}
              </p>
              {detailTarget.pendingRoom && (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                  <p className="text-xs font-bold text-neutral-900">
                    Chỗ ở dự kiến kèm hồ sơ (Chưa đăng — chỉ mở sau khi duyệt Host)
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <ImageWithFallback
                      src={detailTarget.pendingRoom.hinhAnh}
                      alt={detailTarget.pendingRoom.tenPhong}
                      className="h-12 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 text-xs text-neutral-600">
                      <p className="truncate font-bold text-neutral-900">
                        {detailTarget.pendingRoom.tenPhong}
                      </p>
                      <p>
                        {formatPrice(detailTarget.pendingRoom.giaTien, currency)}/đêm ·{' '}
                        {detailTarget.pendingRoom.khach} khách · {detailTarget.pendingRoom.phongNgu}{' '}
                        PN
                      </p>
                    </div>
                  </div>
                </div>
              )}
              <p>
                <strong>Thống kê đăng tải:</strong>{' '}
                {roomCountByHost.get(detailTarget.userId)?.size || 0} phòng ·{' '}
                {activities.filter((a) => a.hostUserId === detailTarget.userId).length} trải
                nghiệm/dịch vụ ·{' '}
                {posts.filter((p) => p.hostUserId === detailTarget.userId).length} bài viết
              </p>
              <p>
                <strong>Ngày đăng ký:</strong> {formatDateDisplay(detailTarget.registeredAt)}
              </p>
              {(detailTarget.rejectionReason || detailTarget.status === 'rejected') && (
                <div className="space-y-1 rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">
                  <p>
                    <strong>Lý do khóa/từ chối:</strong>{' '}
                    {detailTarget.rejectionReason || 'Chưa đạt điều kiện phê duyệt'}
                  </p>
                  {detailTarget.status === 'rejected' && (() => {
                    const cooldown = getHostReapplyCooldown(detailTarget);
                    if (!cooldown) return null;
                    return (
                      <p>
                        <strong>Thời hạn chờ 2 ngày:</strong>{' '}
                        {cooldown.isBlocked
                          ? `Còn ${cooldown.remainingText} (mở lại ${formatDateTimeDisplay(cooldown.canReapplyAt)})`
                          : 'Đã đủ 2 ngày — Host có thể gửi lại hồ sơ'}
                      </p>
                    );
                  })()}
                </div>
              )}
            </div>
            {detailTarget.status === 'pending' && (
              <div className="mt-5 flex justify-end gap-2.5 border-t border-neutral-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailTarget;
                    setDetailTarget(null);
                    openReasonModal(target, 'rejected');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-100"
                >
                  <XCircle className="h-4 w-4" /> Từ chối hồ sơ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = detailTarget;
                    setDetailTarget(null);
                    void handleApprove(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" /> Phê duyệt Host
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Host Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Cập nhật hồ sơ Host #{editTarget.userId}</h3>
              <button type="button" onClick={() => setEditTarget(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Họ tên Host"
                value={editForm.fullName}
                onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="tel"
                  required
                  placeholder="Số điện thoại"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Thành phố"
                  value={editForm.city}
                  onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={editForm.bankName}
                  onChange={(e) => setEditForm((f) => ({ ...f, bankName: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  {VIETQR_BANK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Số tài khoản"
                  value={editForm.bankAccount}
                  onChange={(e) =>
                    setEditForm((f) => ({
                      ...f,
                      bankAccount: sanitizeBankAccountInput(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>
              <HostVietQrPreview
                compact
                bankName={editForm.bankName}
                bankAccount={editForm.bankAccount}
                accountHolder={editForm.fullName}
              />
              <select
                value={editForm.propertyType}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    propertyType: e.target.value as HostProfile['propertyType'],
                  }))
                }
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              >
                <option value="entire_home">Toàn bộ nhà riêng</option>
                <option value="apartment">Căn hộ chung cư</option>
                <option value="villa">Biệt thự</option>
                <option value="private_room">Phòng riêng</option>
              </select>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject / Suspend Reason & Confirmation Modal */}
      {actionTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!submittingAction) setActionTarget(null);
            }}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${
                      actionTarget.action === 'suspended'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-rose-100 text-rose-600'
                    }`}
                  >
                    {actionTarget.action === 'suspended' ? (
                      <Ban className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-neutral-900">
                      {actionTarget.action === 'suspended'
                        ? `Tạm khóa tài khoản Host #${actionTarget.profile.userId}`
                        : `Từ chối tài khoản Host #${actionTarget.profile.userId}`}
                    </h3>
                    <p className="text-xs text-neutral-500">
                      {actionTarget.profile.fullName} ·{' '}
                      {formatPhoneDisplay(actionTarget.profile.phone)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submittingAction}
                  onClick={() => setActionTarget(null)}
                  aria-label="Đóng"
                >
                  <X className="h-5 w-5 text-neutral-500" />
                </button>
              </div>

              <form onSubmit={handleConfirmReasonAction} className="space-y-4">
                {actionTarget.action === 'rejected' && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                    Lưu ý: Sau khi xác nhận từ chối, tài khoản này sẽ thấy lý do từ chối và phải
                    chờ đủ <strong>2 ngày</strong> mới được phép đăng ký làm Host lại.
                  </p>
                )}

                <div>
                  <p className="mb-2 text-xs font-semibold text-neutral-700">
                    Chọn nhanh lý do phổ biến:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(actionTarget.action === 'suspended'
                      ? SUSPEND_PRESET_REASONS
                      : REJECT_PRESET_REASONS
                    ).map((preset) => {
                      const active = actionReason.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setActionReason(preset)}
                          className={`rounded-full border px-3 py-1 text-left text-[11px] font-semibold transition ${
                            active
                              ? 'border-rose-600 bg-rose-50 text-rose-700'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-neutral-700">
                    {actionTarget.action === 'suspended' ? 'Lý do tạm khóa *' : 'Lý do từ chối *'}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    placeholder="Nhập lý do chi tiết để gửi thông báo tới chủ nhà..."
                    className="w-full rounded-xl border border-neutral-300 p-3 text-sm focus:border-rose-500 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-800">
                  <input
                    type="checkbox"
                    checked={actionConfirmed}
                    onChange={(e) => setActionConfirmed(e.target.checked)}
                    className="mt-0.5 accent-rose-600"
                  />
                  <span>
                    {actionTarget.action === 'suspended' ? (
                      <>
                        Tôi xác nhận <strong>tạm khóa</strong> tài khoản Host{' '}
                        <strong>{actionTarget.profile.fullName}</strong> với lý do trên.
                      </>
                    ) : (
                      <>
                        Tôi xác nhận <strong>từ chối</strong> hồ sơ Host{' '}
                        <strong>{actionTarget.profile.fullName}</strong> với lý do trên.
                      </>
                    )}
                  </span>
                </label>

                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    disabled={submittingAction}
                    onClick={() => setActionTarget(null)}
                    className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold hover:bg-neutral-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submittingAction || actionReason.trim().length < 5 || !actionConfirmed
                    }
                    className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submittingAction
                      ? 'Đang xử lý...'
                      : actionTarget.action === 'suspended'
                        ? 'Xác nhận tạm khóa'
                        : 'Xác nhận từ chối'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Create New Host Modal */}
      {createHostOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">Thêm tài khoản Host mới</h3>
              <button type="button" onClick={() => setCreateHostOpen(false)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreateHost} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Họ tên Chủ nhà *"
                value={newHostForm.fullName}
                onChange={(e) => setNewHostForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  required
                  placeholder="Email đăng nhập *"
                  value={newHostForm.email}
                  onChange={(e) => setNewHostForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Mật khẩu *"
                  value={newHostForm.password}
                  onChange={(e) => setNewHostForm((f) => ({ ...f, password: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="tel"
                  required
                  placeholder="Số điện thoại *"
                  value={newHostForm.phone}
                  onChange={(e) => setNewHostForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Số CCCD/CMND *"
                  value={newHostForm.identityNumber}
                  onChange={(e) =>
                    setNewHostForm((f) => ({ ...f, identityNumber: e.target.value }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newHostForm.bankName}
                  onChange={(e) => setNewHostForm((f) => ({ ...f, bankName: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  {VIETQR_BANK_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Số tài khoản *"
                  value={newHostForm.bankAccount}
                  onChange={(e) =>
                    setNewHostForm((f) => ({
                      ...f,
                      bankAccount: sanitizeBankAccountInput(e.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 font-mono text-sm"
                />
              </div>
              <HostVietQrPreview
                compact
                bankName={newHostForm.bankName}
                bankAccount={newHostForm.bankAccount}
                accountHolder={newHostForm.fullName}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Thành phố"
                  value={newHostForm.city}
                  onChange={(e) => setNewHostForm((f) => ({ ...f, city: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
                <select
                  value={newHostForm.propertyType}
                  onChange={(e) =>
                    setNewHostForm((f) => ({
                      ...f,
                      propertyType: e.target.value as HostProfile['propertyType'],
                    }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="entire_home">Toàn bộ nhà riêng</option>
                  <option value="apartment">Căn hộ chung cư</option>
                  <option value="villa">Biệt thự</option>
                  <option value="private_room">Phòng riêng</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateHostOpen(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creatingHost}
                  className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {creatingHost ? 'Đang tạo...' : 'Tạo & Kích hoạt Host'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
