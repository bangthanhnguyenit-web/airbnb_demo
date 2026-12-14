import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { locationApi } from '../../apis/locationApi';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { PaginationBar } from '../../components/common/PaginationBar';
import { useDebounce } from '../../hooks/useDebounce';
import type { LocationItem } from '../../types/location';
import { getErrorMessage } from '../../utils/format';

const PAGE_SIZE = 10;

export function AdminLocationsPage() {
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [totalRow, setTotalRow] = useState(0);
  const [pageIndex, setPageIndex] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LocationItem | null>(null);
  const [formState, setFormState] = useState({
    tenViTri: '',
    tinhThanh: '',
    quocGia: 'Việt Nam',
    hinhAnh: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 350);

  const loadLocations = useCallback(async () => {
    try {
      setLoading(true);
      const res = await locationApi.getPaginated({
        pageIndex,
        pageSize: PAGE_SIZE,
        keyword: debouncedKeyword || undefined,
      });
      setLocations(res.data || []);
      setTotalRow(res.totalRow || 0);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải danh sách vị trí'));
    } finally {
      setLoading(false);
    }
  }, [pageIndex, debouncedKeyword]);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  const openCreateModal = () => {
    setEditing(null);
    setFormState({ tenViTri: '', tinhThanh: '', quocGia: 'Việt Nam', hinhAnh: '' });
    setFormOpen(true);
  };

  const openEditModal = (loc: LocationItem) => {
    setEditing(loc);
    setFormState({
      tenViTri: loc.tenViTri,
      tinhThanh: loc.tinhThanh,
      quocGia: loc.quocGia,
      hinhAnh: loc.hinhAnh || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editing) {
        await locationApi.update(editing.id, { id: editing.id, ...formState });
        toast.success('Đã cập nhật vị trí');
      } else {
        await locationApi.create({ id: 0, ...formState });
        toast.success('Đã thêm vị trí mới');
      }
      setFormOpen(false);
      void loadLocations();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Lưu vị trí thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (loc: LocationItem) => {
    if (!window.confirm(`Xóa vị trí "${loc.tenViTri}"?`)) return;
    try {
      await locationApi.remove(loc.id);
      toast.success('Đã xóa vị trí');
      void loadLocations();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể xóa vị trí'));
    }
  };

  const handleUploadImage = async (maViTri: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await locationApi.uploadImage(maViTri, file);
      toast.success('Đã cập nhật hình ảnh vị trí');
      void loadLocations();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Upload hình vị trí thất bại'));
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900">Quản lý vị trí</h1>
          <p className="text-sm text-neutral-500">Tổng số: {totalRow} địa điểm</p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <Plus className="h-4 w-4" /> Thêm vị trí
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-neutral-400" />
        <input
          type="text"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPageIndex(1);
          }}
          placeholder="Tìm vị trí..."
          className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-rose-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Hình ảnh</th>
                <th className="px-4 py-3.5">Tên vị trí</th>
                <th className="px-4 py-3.5">Tỉnh / Thành</th>
                <th className="px-4 py-3.5">Quốc gia</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : locations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-neutral-500">
                    Không có vị trí nào.
                  </td>
                </tr>
              ) : (
                locations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 font-semibold">#{loc.id}</td>
                    <td className="px-4 py-3">
                      <ImageWithFallback
                        src={loc.hinhAnh}
                        alt={loc.tenViTri}
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{loc.tenViTri}</td>
                    <td className="px-4 py-3 text-neutral-600">{loc.tinhThanh}</td>
                    <td className="px-4 py-3 text-neutral-600">{loc.quocGia}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <label
                          title="Upload ảnh"
                          className="cursor-pointer rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                        >
                          <Upload className="h-4 w-4" />
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleUploadImage(loc.id, e)}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => openEditModal(loc)}
                          className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          title="Sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(loc)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Xóa"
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

      <PaginationBar
        pageIndex={pageIndex}
        pageSize={PAGE_SIZE}
        totalRow={totalRow}
        onPageChange={setPageIndex}
      />

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editing ? 'Cập nhật vị trí' : 'Thêm vị trí mới'}
              </h3>
              <button type="button" onClick={() => setFormOpen(false)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Tên vị trí (vd: Quận 1)"
                value={formState.tenViTri}
                onChange={(e) => setFormState((f) => ({ ...f, tenViTri: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Tỉnh / Thành phố (vd: Hồ Chí Minh)"
                value={formState.tinhThanh}
                onChange={(e) => setFormState((f) => ({ ...f, tinhThanh: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Quốc gia"
                value={formState.quocGia}
                onChange={(e) => setFormState((f) => ({ ...f, quocGia: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
              <input
                type="url"
                placeholder="URL hình ảnh"
                value={formState.hinhAnh}
                onChange={(e) => setFormState((f) => ({ ...f, hinhAnh: e.target.value }))}
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
              />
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
    </div>
  );
}

