import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Info,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { locationApi } from '../../apis/locationApi';
import { roomApi } from '../../apis/roomApi';
import { CurrencyPriceInput } from '../../components/common/CurrencyPriceInput';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { PaginationBar } from '../../components/common/PaginationBar';
import { useAppSelector } from '../../hooks/useAppSelector';
import { useDebounce } from '../../hooks/useDebounce';
import type { RoomOwnerRole } from '../../types/activity';
import type { LocationItem } from '../../types/location';
import type { RoomItem, RoomPayload } from '../../types/room';
import { AMENITIES_META } from '../../utils/amenities';
import { formatPrice, getErrorMessage } from '../../utils/format';
import { HOST_CONTENT_CHANGED_EVENT, storage } from '../../utils/storage';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';

const PAGE_SIZE = 10;

const EMPTY_ROOM_FORM: RoomPayload = {
  tenPhong: '',
  khach: 2,
  phongNgu: 1,
  giuong: 1,
  phongTam: 1,
  moTa: '',
  giaTien: 50,
  mayGiat: false,
  banLa: false,
  tivi: true,
  dieuHoa: true,
  wifi: true,
  bep: false,
  doXe: false,
  hoBoi: false,
  banUi: false,
  maViTri: 1,
  hinhAnh: '',
};

export function AdminRoomsPage() {
  const currency = useAppSelector((state) => state.currency.code);

  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [totalRow, setTotalRow] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<'all' | RoomOwnerRole>('all');
  const [hiddenIds, setHiddenIds] = useState<number[]>(() => storage.getHiddenRoomIds());
  const [loading, setLoading] = useState(false);

  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [formState, setFormState] = useState<RoomPayload>(EMPTY_ROOM_FORM);
  const [submitting, setSubmitting] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 350);

  const loadRooms = useCallback(async () => {
    try {
      setLoading(true);
      storage.reclaimUnapprovedHostRooms();
      setHiddenIds(storage.getHiddenRoomIds());

      const isBlockedUnapprovedHostRoom = (roomId: number) => {
        const owner = storage.getRoomOwner(roomId);
        if (owner.ownerRole !== 'HOST' || !owner.ownerId) return false;
        const hp = storage.getHostProfile(owner.ownerId);
        return hp?.status === 'pending' || hp?.status === 'rejected';
      };

      if (ownerFilter !== 'all') {
        const all = await roomApi.getAll(true);
        const filtered = all.filter((r) => {
          const owner = storage.getRoomOwner(r.id);
          if (owner.ownerRole !== ownerFilter) return false;
          if (isBlockedUnapprovedHostRoom(r.id)) return false;
          if (
            debouncedKeyword.trim() &&
            !matchesVietnameseKeyword(`${r.tenPhong} ${owner.ownerName}`, debouncedKeyword)
          ) {
            return false;
          }
          return true;
        });
        const start = (pageIndex - 1) * PAGE_SIZE;
        setRooms(filtered.slice(start, start + PAGE_SIZE));
        setTotalRow(filtered.length);
      } else {
        const res = await roomApi.getPaginated({
          pageIndex,
          pageSize: PAGE_SIZE,
          keyword: debouncedKeyword || undefined,
          includeHidden: true,
        });
        const cleanData = (res.data || []).filter((r) => !isBlockedUnapprovedHostRoom(r.id));
        const removedCount = (res.data || []).length - cleanData.length;
        setRooms(cleanData);
        setTotalRow(Math.max(0, (res.totalRow || 0) - removedCount));
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải danh sách phòng'));
    } finally {
      setLoading(false);
    }
  }, [pageIndex, debouncedKeyword, ownerFilter]);

  useEffect(() => {
    void loadRooms();

    const handleRoomSync = () => {
      void loadRooms();
    };

    window.addEventListener(HOST_CONTENT_CHANGED_EVENT, handleRoomSync);
    window.addEventListener('storage', handleRoomSync);
    window.addEventListener('focus', handleRoomSync);
    return () => {
      window.removeEventListener(HOST_CONTENT_CHANGED_EVENT, handleRoomSync);
      window.removeEventListener('storage', handleRoomSync);
      window.removeEventListener('focus', handleRoomSync);
    };
  }, [loadRooms]);

  useEffect(() => {
    locationApi
      .getAll()
      .then(setLocations)
      .catch(() => setLocations([]));
  }, []);

  const locationMap = useMemo(
    () => new Map(locations.map((loc) => [loc.id, `${loc.tenViTri}, ${loc.tinhThanh}`])),
    [locations],
  );

  const openEditModal = (room: RoomItem) => {
    setEditingRoom(room);
    setFormState({ ...room });
  };

  const handleSubmitEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingRoom) return;
    try {
      setSubmitting(true);
      if (storage.getLocalHostRooms().some((r) => r.id === editingRoom.id)) {
        storage.saveLocalHostRoom({ ...formState, id: editingRoom.id });
      } else {
        await roomApi.update(editingRoom.id, { ...formState, id: editingRoom.id });
      }
      toast.success('Đã cập nhật thông tin phòng');
      setEditingRoom(null);
      void loadRooms();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Cập nhật phòng thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = (room: RoomItem) => {
    const nowHidden = storage.toggleRoomHidden(room.id);
    setHiddenIds(storage.getHiddenRoomIds());
    toast.success(
      nowHidden
        ? `Đã ẩn phòng "${room.tenPhong}" khỏi trang công khai`
        : `Đã hiển thị lại phòng "${room.tenPhong}"`,
    );
  };

  const handleDelete = async (room: RoomItem) => {
    if (!window.confirm(`Xóa phòng "${room.tenPhong}"?`)) return;
    try {
      await roomApi.remove(room.id);
      toast.success('Đã xóa phòng');
      void loadRooms();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể xóa phòng'));
    }
  };

  const handleUploadImage = async (maPhong: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await roomApi.uploadImage(maPhong, file);
      toast.success('Đã cập nhật ảnh phòng');
      void loadRooms();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Upload ảnh phòng thất bại'));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-neutral-900">Quản lý & Kiểm duyệt phòng</h1>
        <p className="text-sm text-neutral-500">
          Tổng số: {totalRow} phòng cho thuê — hiển thị rõ người đăng (Host / Hệ thống)
        </p>
      </div>

      {/* Role Separation Note */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>
          Phòng mới do <strong>Chủ nhà (Host)</strong> tự đăng tại Trung tâm Chủ nhà (
          <code>/hosting</code>). Quản trị viên chỉ kiểm duyệt (Ẩn/Hiện), chỉnh sửa thông tin và
          xóa phòng vi phạm tại đây.
        </span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPageIndex(1);
            }}
            placeholder="Tìm kiếm tên phòng hoặc tên Host..."
            className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-rose-500 focus:outline-none"
          />
        </div>

        <select
          value={ownerFilter}
          onChange={(e) => {
            setOwnerFilter(e.target.value as 'all' | RoomOwnerRole);
            setPageIndex(1);
          }}
          aria-label="Lọc theo người đăng"
          className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700"
        >
          <option value="all">Người đăng: Tất cả</option>
          <option value="HOST">Phòng do Host đăng</option>
          <option value="SYSTEM">Phòng hệ thống CyberSoft</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Ảnh</th>
                <th className="px-4 py-3.5">Tên phòng</th>
                <th className="px-4 py-3.5">Người đăng</th>
                <th className="px-4 py-3.5">Vị trí</th>
                <th className="px-4 py-3.5">Giá / đêm</th>
                <th className="px-4 py-3.5">Hiển thị</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-neutral-500">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : rooms.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-neutral-500">
                    Không có phòng nào phù hợp.
                  </td>
                </tr>
              ) : (
                rooms.map((room) => {
                  const owner = storage.getRoomOwner(room.id);
                  const isHidden = hiddenIds.includes(room.id);
                  const ownerHostProfile =
                    owner.ownerRole === 'HOST' && owner.ownerId
                      ? storage.getHostProfile(owner.ownerId)
                      : null;
                  const hostPendingApproval =
                    owner.ownerRole === 'HOST' && ownerHostProfile?.status !== 'approved';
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
                      <td className="max-w-xs truncate px-4 py-3 font-semibold text-neutral-900">
                        {room.tenPhong}
                      </td>
                      <td className="px-4 py-3">
                        {owner.ownerRole === 'HOST' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-700">
                            <UserCheck className="h-3 w-3" />
                            Host: {owner.ownerName}
                            {owner.ownerId ? ` (#${owner.ownerId})` : ''}
                          </span>
                        ) : owner.ownerRole === 'ADMIN' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600">
                            <ShieldCheck className="h-3 w-3" />
                            Admin: {owner.ownerName}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-semibold text-neutral-600">
                            {owner.ownerName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-neutral-600">
                        {locationMap.get(room.maViTri) || `Mã #${room.maViTri}`}
                      </td>
                      <td className="px-4 py-3 font-bold text-neutral-900">
                        {formatPrice(room.giaTien, currency)}
                      </td>
                      <td className="px-4 py-3">
                        {isHidden ? (
                          <span className="rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-bold text-neutral-600">
                            Đã ẩn
                          </span>
                        ) : hostPendingApproval ? (
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                            {ownerHostProfile?.status === 'rejected'
                              ? 'Host bị từ chối'
                              : ownerHostProfile?.status === 'suspended'
                                ? 'Host tạm khóa'
                                : 'Chờ Host duyệt'}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            Đang hiển thị
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(room)}
                            className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                            title={isHidden ? 'Hiện phòng' : 'Ẩn phòng'}
                          >
                            {isHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <label
                            title="Upload ảnh phòng"
                            className="cursor-pointer rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <Upload className="h-4 w-4" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => void handleUploadImage(room.id, e)}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => openEditModal(room)}
                            className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                            title="Sửa thông tin"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(room)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Xóa phòng"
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

      <PaginationBar
        pageIndex={pageIndex}
        pageSize={PAGE_SIZE}
        totalRow={totalRow}
        onPageChange={setPageIndex}
      />

      {editingRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Chỉnh sửa thông tin phòng #{editingRoom.id}</h3>
                <p className="text-xs text-neutral-500">
                  Người đăng: <strong>{storage.getRoomOwner(editingRoom.id).ownerName}</strong>
                </p>
              </div>
              <button type="button" onClick={() => setEditingRoom(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Tên phòng
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.tenPhong}
                    onChange={(e) => setFormState((f) => ({ ...f, tenPhong: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Vị trí
                  </label>
                  <select
                    value={formState.maViTri}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, maViTri: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.tenViTri} — {loc.tinhThanh}
                      </option>
                    ))}
                  </select>
                </div>

                <CurrencyPriceInput
                  label="Giá tiền"
                  unitSuffix="/ đêm"
                  valueUsd={formState.giaTien}
                  minUsd={1}
                  required
                  onChangeUsd={(nextUsd) => setFormState((f) => ({ ...f, giaTien: nextUsd }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">Khách</label>
                  <input
                    type="number"
                    min={1}
                    value={formState.khach}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, khach: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Phòng ngủ
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.phongNgu}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, phongNgu: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Giường
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formState.giuong}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, giuong: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Phòng tắm
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formState.phongTam}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, phongTam: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">
                  URL Hình ảnh
                </label>
                <input
                  type="url"
                  value={formState.hinhAnh}
                  onChange={(e) => setFormState((f) => ({ ...f, hinhAnh: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-neutral-700">Mô tả</label>
                <textarea
                  rows={3}
                  value={formState.moTa}
                  onChange={(e) => setFormState((f) => ({ ...f, moTa: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-neutral-700">Tiện nghi</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {AMENITIES_META.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs font-medium"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(formState[item.key])}
                        onChange={(e) =>
                          setFormState((f) => ({ ...f, [item.key]: e.target.checked }))
                        }
                        className="accent-rose-600"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRoom(null)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
