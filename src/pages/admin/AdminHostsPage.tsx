import { useMemo, useState, type FormEvent } from 'react';
import {
  Ban,
  Check,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../apis/userApi';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import type { HostApprovalStatus, HostPost, HostProfile } from '../../types/activity';
import { formatDateDisplay, getErrorMessage } from '../../utils/format';
import { storage } from '../../utils/storage';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';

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

const BANKS = ['Vietcombank', 'Techcombank', 'MB Bank', 'ACB', 'VPBank', 'BIDV', 'TPBank'];

export function AdminHostsPage() {
  const [activeTab, setActiveTab] = useState<'hosts' | 'posts'>('hosts');
  const [profiles, setProfiles] = useState<HostProfile[]>(() => storage.getAllHostProfiles());
  const [posts, setPosts] = useState<HostPost[]>(() => storage.getHostPosts());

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

  const [createHostOpen, setCreateHostOpen] = useState(false);
  const [creatingHost, setCreatingHost] = useState(false);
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

  const refreshAll = () => {
    setProfiles(storage.getAllHostProfiles());
    setPosts(storage.getHostPosts());
  };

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

  const counts = useMemo(
    () => ({
      total: profiles.length,
      pending: profiles.filter((p) => p.status === 'pending').length,
      approved: profiles.filter((p) => p.status === 'approved').length,
      blocked: profiles.filter((p) => p.status === 'rejected' || p.status === 'suspended').length,
    }),
    [profiles],
  );

  const handleApprove = (profile: HostProfile) => {
    storage.updateHostStatus(profile.userId, 'approved');
    refreshAll();
    toast.success(`Đã kích hoạt quyền Host cho ${profile.fullName}`);
  };

  const handleConfirmReasonAction = () => {
    if (!actionTarget) return;
    const defaultMsg =
      actionTarget.action === 'suspended'
        ? 'Tạm khóa bởi quản trị viên'
        : 'Thông tin xác minh chưa hợp lệ';
    storage.updateHostStatus(
      actionTarget.profile.userId,
      actionTarget.action,
      actionReason.trim() || defaultMsg,
    );
    refreshAll();
    toast.success(
      actionTarget.action === 'suspended'
        ? `Đã tạm khóa Host ${actionTarget.profile.fullName}`
        : `Đã từ chối hồ sơ của ${actionTarget.profile.fullName}`,
    );
    setActionTarget(null);
    setActionReason('');
  };

  const openEditModal = (profile: HostProfile) => {
    setEditTarget(profile);
    setEditForm({
      fullName: profile.fullName,
      phone: profile.phone,
      city: profile.city,
      bankName: profile.bankName,
      bankAccount: profile.bankAccount,
      propertyType: profile.propertyType,
    });
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    storage.saveHostProfile({
      ...editTarget,
      ...editForm,
    });
    refreshAll();
    setEditTarget(null);
    toast.success('Đã cập nhật thông tin Host');
  };

  const handleDeleteHost = (profile: HostProfile) => {
    if (!window.confirm(`Xóa hoàn toàn hồ sơ Host "${profile.fullName}"?`)) return;
    storage.removeHostProfile(profile.userId);
    refreshAll();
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
        role: 'USER',
      });

      storage.saveHostProfile({
        userId: createdUser.id,
        fullName: newHostForm.fullName.trim(),
        email: createdUser.email,
        phone: newHostForm.phone.trim(),
        identityNumber: newHostForm.identityNumber.trim(),
        city: newHostForm.city.trim(),
        propertyType: newHostForm.propertyType,
        bankName: newHostForm.bankName,
        bankAccount: newHostForm.bankAccount.trim(),
        bio: 'Tạo trực tiếp từ Quản lý Host.',
        roomIds: [],
        status: 'approved',
        reviewedAt: new Date().toISOString(),
        registeredAt: new Date().toISOString(),
      });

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

        <button
          type="button"
          onClick={() => setCreateHostOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <Plus className="h-4 w-4" /> Thêm Host mới
        </button>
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
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('hosts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'hosts'
                ? 'bg-neutral-900 text-white'
                : 'bg-white text-neutral-700 border border-neutral-300'
            }`}
          >
            <UserCheck className="h-4 w-4" />
            Danh sách Host ({profiles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('posts')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              activeTab === 'posts'
                ? 'bg-neutral-900 text-white'
                : 'bg-white text-neutral-700 border border-neutral-300'
            }`}
          >
            <FileText className="h-4 w-4" />
            Bài viết của Host ({posts.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={
              activeTab === 'hosts' ? 'Tìm tên, SĐT, CCCD...' : 'Tìm tiêu đề, tên Host...'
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
                    <th className="px-4 py-3.5">Phòng / Bài</th>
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
                      const hostPostCount = posts.filter(
                        (p) => p.hostUserId === profile.userId,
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
                            <p>SĐT: {profile.phone}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-neutral-700">
                            <p className="font-semibold">{profile.bankName}</p>
                            <p>{profile.bankAccount}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-neutral-700">
                            {profile.roomIds.length} phòng · {hostPostCount} bài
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
                                  onClick={() =>
                                    setActionTarget({ profile, action: 'suspended' })
                                  }
                                  title="Tạm khóa quyền Host"
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  <Ban className="h-3.5 w-3.5" /> Khóa
                                </button>
                              )}

                              {profile.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionTarget({ profile, action: 'rejected' })
                                  }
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
                      Chưa có bài viết nào do Host đăng.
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
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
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
                <strong>SĐT:</strong> {detailTarget.phone}
              </p>
              <p>
                <strong>CCCD/CMND:</strong> {detailTarget.identityNumber}
              </p>
              <p>
                <strong>Thành phố & Loại nhà:</strong> {detailTarget.city} ·{' '}
                {PROPERTY_TYPE_LABELS[detailTarget.propertyType]}
              </p>
              <p>
                <strong>Tài khoản ngân hàng:</strong> {detailTarget.bankName} —{' '}
                {detailTarget.bankAccount}
              </p>
              <p>
                <strong>Giới thiệu:</strong> {detailTarget.bio || 'Không có'}
              </p>
              <p>
                <strong>Ngày đăng ký:</strong> {formatDateDisplay(detailTarget.registeredAt)}
              </p>
              {detailTarget.rejectionReason && (
                <p className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
                  <strong>Lý do khóa/từ chối:</strong> {detailTarget.rejectionReason}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Host Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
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
                  {BANKS.map((b) => (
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
                  onChange={(e) => setEditForm((f) => ({ ...f, bankAccount: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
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

      {/* Reject / Suspend Reason Modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">
                {actionTarget.action === 'suspended'
                  ? `Tạm khóa Host #${actionTarget.profile.userId}`
                  : `Từ chối hồ sơ Host #${actionTarget.profile.userId}`}
              </h3>
              <button type="button" onClick={() => setActionTarget(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <p className="mb-3 text-xs text-neutral-600">
              Nhập lý do áp dụng cho <strong>{actionTarget.profile.fullName}</strong>:
            </p>
            <textarea
              rows={3}
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              placeholder="Ví dụ: Thông tin chưa chính xác hoặc vi phạm quy định..."
              className="w-full rounded-xl border border-neutral-300 p-3 text-sm focus:border-rose-500 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmReasonAction}
                className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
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
                  {BANKS.map((b) => (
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
                  onChange={(e) => setNewHostForm((f) => ({ ...f, bankAccount: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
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
