import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../../apis/userApi';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useDebounce } from '../../hooks/useDebounce';
import type { User } from '../../types/user';
import { formatDateDisplay, formatDateInput, getErrorMessage } from '../../utils/format';
import {
  formatPhoneDisplay,
  formatUserRoleLabel,
  isPlaceholderPhone,
  parseHostStatusFromRole,
  syncAllHostProfilesFromServer,
  syncHostRoleToServer,
} from '../../utils/hostSync';
import { storage } from '../../utils/storage';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';
import { PaginationBar } from '../common/PaginationBar';

const PAGE_SIZE = 10;

interface UserFormState {
  id?: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  birthday: string;
  gender: boolean;
  role: string;
}

const EMPTY_USER_FORM: UserFormState = {
  name: '',
  email: '',
  password: '',
  phone: '',
  birthday: '2000-01-01',
  gender: true,
  role: 'USER',
};

interface UserManagementViewProps {
  mode: 'customers' | 'admins';
}

export function UserManagementView({ mode }: UserManagementViewProps) {
  const currentUser = useAppSelector((state) => state.auth.user);
  const isAdminsMode = mode === 'admins';

  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [pageIndex, setPageIndex] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);

  const [hostProfiles, setHostProfiles] = useState(() => storage.getAllHostProfiles());

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [formState, setFormState] = useState<UserFormState>(EMPTY_USER_FORM);
  const [submitting, setSubmitting] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 200);

  const loadUsers = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      const [data, syncedHosts] = await Promise.all([
        userApi.getAllCached(forceRefresh),
        syncAllHostProfilesFromServer(forceRefresh),
      ]);
      setHostProfiles(syncedHosts);
      setAllUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải danh sách tài khoản'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers(false);
  }, [loadUsers]);

  const hostUserIds = useMemo(
    () => new Set(hostProfiles.map((profile) => profile.userId)),
    [hostProfiles],
  );

  const roleUsers = useMemo(() => {
    const filtered = allUsers.filter((u) => {
      const roleUpper = (u.role || 'USER').toUpperCase();
      if (isAdminsMode) return roleUpper === 'ADMIN';
      return roleUpper !== 'ADMIN' && !hostUserIds.has(u.id) && !parseHostStatusFromRole(u.role);
    });

    filtered.sort((a, b) => {
      if (isAdminsMode && currentUser) {
        if (a.id === currentUser.id) return -1;
        if (b.id === currentUser.id) return 1;
      }
      return b.id - a.id;
    });

    return filtered;
  }, [allUsers, isAdminsMode, hostUserIds, currentUser]);

  const filteredUsers = useMemo(() => {
    if (!debouncedKeyword.trim()) return roleUsers;
    return roleUsers.filter((u) =>
      matchesVietnameseKeyword(
        `${u.id} ${u.name || ''} ${u.email || ''} ${u.phone || ''}`,
        debouncedKeyword,
      ),
    );
  }, [roleUsers, debouncedKeyword]);

  const paginatedUsers = useMemo(() => {
    const start = (pageIndex - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, pageIndex]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormState({
      ...EMPTY_USER_FORM,
      role: isAdminsMode ? 'ADMIN' : 'USER',
    });
    setFormOpen(true);
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormState({
      id: user.id,
      name: user.name || '',
      email: user.email || '',
      password: '',
      phone: isPlaceholderPhone(user.phone) ? '' : user.phone,
      birthday: formatDateInput(user.birthday) || '2000-01-01',
      gender: user.gender ?? true,
      role: user.role || (isAdminsMode ? 'ADMIN' : 'USER'),
    });
    setFormOpen(true);
  };

  const handleViewDetails = async (id: number) => {
    try {
      const user = await userApi.getById(id);
      setDetailUser(user);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải chi tiết tài khoản'));
    }
  };

  const handlePromoteToHost = (user: User) => {
    if (
      !window.confirm(
        `Chuyển tài khoản "${user.name}" sang mục Quản lý Host (kích hoạt quyền Chủ nhà)?`,
      )
    ) {
      return;
    }

    storage.saveHostProfile({
      userId: user.id,
      fullName: user.name || `User #${user.id}`,
      email: user.email,
      phone: isPlaceholderPhone(user.phone) ? '' : user.phone.trim(),
      identityNumber: 'Chờ bổ sung CCCD',
      city: 'Hồ Chí Minh',
      propertyType: 'entire_home',
      bankName: 'Vietcombank',
      bankAccount: 'Chờ cập nhật',
      bio: 'Được Admin cấp quyền Host.',
      roomIds: [],
      status: 'approved',
      reviewedAt: new Date().toISOString(),
      registeredAt: new Date().toISOString(),
      syncedToServer: true,
    });
    void syncHostRoleToServer(user, 'approved');
    setHostProfiles(storage.getAllHostProfiles());
    toast.success(`Đã chuyển "${user.name}" sang mục Quản lý Host!`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingUser) {
        await userApi.update(editingUser.id, {
          id: editingUser.id,
          name: formState.name.trim(),
          email: formState.email.trim(),
          phone: formState.phone.trim(),
          birthday: formState.birthday,
          gender: formState.gender,
          role: formState.role,
        });
        toast.success('Đã cập nhật tài khoản');
      } else {
        await userApi.create({
          id: 0,
          name: formState.name.trim(),
          email: formState.email.trim(),
          password: formState.password,
          phone: formState.phone.trim(),
          birthday: formState.birthday,
          gender: formState.gender,
          role: formState.role,
        });
        toast.success(
          formState.role === 'ADMIN' ? 'Đã thêm Quản trị viên mới' : 'Đã thêm Khách hàng mới',
        );
      }
      setFormOpen(false);
      void loadUsers(true);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Lưu tài khoản thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (user: User) => {
    if (currentUser?.id === user.id) {
      toast.error('Không thể tự xóa tài khoản Admin đang đăng nhập');
      return;
    }
    if (!window.confirm(`Bạn có chắc muốn xóa tài khoản "${user.name}"?`)) return;
    try {
      await userApi.remove(user.id);
      toast.success('Đã xóa tài khoản');
      void loadUsers(true);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Xóa tài khoản thất bại'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900">
            {isAdminsMode ? 'Quản lý Quản trị viên (Admin)' : 'Quản lý Khách hàng'}
          </h1>
          <p className="text-sm text-neutral-500">
            {isAdminsMode
              ? `Tổng số: ${roleUsers.length} tài khoản ADMIN (tài khoản đang đăng nhập của bạn được ghim đầu bảng)`
              : `Tổng số: ${roleUsers.length} tài khoản Khách hàng (đã tách riêng Host và Admin)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadUsers(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            title="Làm mới dữ liệu từ server"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
          >
            <Plus className="h-4 w-4" />
            {isAdminsMode ? 'Thêm Quản trị viên' : 'Thêm Khách hàng'}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPageIndex(1);
          }}
          placeholder="Tìm theo ID, tên, email, SĐT..."
          className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-rose-500 focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Họ tên</th>
                <th className="px-4 py-3.5">Email</th>
                <th className="px-4 py-3.5">Số điện thoại</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading && allUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                    Không có tài khoản nào phù hợp.
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3 font-semibold text-neutral-700">#{u.id}</td>
                      <td className="px-4 py-3 font-medium text-neutral-900">
                        {u.name}
                        {isSelf && (
                          <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Bạn (Đang đăng nhập)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-neutral-600">{u.email}</td>
                      <td className="px-4 py-3 text-neutral-600">{formatPhoneDisplay(u.phone)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            isAdminsMode
                              ? 'bg-rose-50 text-rose-600'
                              : 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          {isAdminsMode && <ShieldCheck className="h-3 w-3" />}
                          {isAdminsMode ? 'ADMIN' : 'KHÁCH HÀNG'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {!isAdminsMode && (
                            <button
                              type="button"
                              onClick={() => handlePromoteToHost(u)}
                              title="Chuyển thành Host"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              <UserCheck className="h-3.5 w-3.5" /> Lên Host
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleViewDetails(u.id)}
                            title="Xem chi tiết"
                            className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            title="Chỉnh sửa"
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(u)}
                              title="Xóa"
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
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

      <PaginationBar
        pageIndex={pageIndex}
        pageSize={PAGE_SIZE}
        totalRow={filteredUsers.length}
        onPageChange={setPageIndex}
      />

      {/* Create / Edit Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingUser
                  ? 'Cập nhật tài khoản'
                  : isAdminsMode
                    ? 'Thêm Quản trị viên mới'
                    : 'Thêm Khách hàng mới'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Họ tên"
                value={formState.name}
                onChange={(e) => setFormState((f) => ({ ...f, name: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={formState.email}
                onChange={(e) => setFormState((f) => ({ ...f, email: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              {!editingUser && (
                <input
                  type="password"
                  required
                  placeholder="Mật khẩu"
                  value={formState.password}
                  onChange={(e) => setFormState((f) => ({ ...f, password: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              )}
              <input
                type="tel"
                required
                placeholder="Số điện thoại"
                value={formState.phone}
                onChange={(e) => setFormState((f) => ({ ...f, phone: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={formState.birthday}
                  onChange={(e) => setFormState((f) => ({ ...f, birthday: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
                <select
                  value={formState.gender ? 'true' : 'false'}
                  onChange={(e) =>
                    setFormState((f) => ({ ...f, gender: e.target.value === 'true' }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="true">Nam</option>
                  <option value="false">Nữ</option>
                </select>
              </div>
              <select
                value={formState.role}
                onChange={(e) => setFormState((f) => ({ ...f, role: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              >
                <option value="USER">USER (Khách hàng)</option>
                <option value="ADMIN">ADMIN (Quản trị viên)</option>
              </select>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Chi tiết tài khoản #{detailUser.id}</h3>
              <button type="button" onClick={() => setDetailUser(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <div className="space-y-2 text-sm text-neutral-700">
              <p>
                <strong>Họ tên:</strong> {detailUser.name}
              </p>
              <p>
                <strong>Email:</strong> {detailUser.email}
              </p>
              <p>
                <strong>Số điện thoại:</strong> {formatPhoneDisplay(detailUser.phone)}
              </p>
              <p>
                <strong>Ngày sinh:</strong> {formatDateDisplay(detailUser.birthday)}
              </p>
              <p>
                <strong>Giới tính:</strong> {detailUser.gender ? 'Nam' : 'Nữ'}
              </p>
              <p>
                <strong>Vai trò:</strong> {formatUserRoleLabel(detailUser.role)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
