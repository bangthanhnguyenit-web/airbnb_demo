import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Search, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { bookingApi } from '../../apis/bookingApi';
import { PaginationBar } from '../../components/common/PaginationBar';
import type { BookingItem } from '../../types/booking';
import { formatDateDisplay, formatDateInput, getErrorMessage } from '../../utils/format';

const PAGE_SIZE = 10;

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [pageIndex, setPageIndex] = useState(1);

  const [editing, setEditing] = useState<BookingItem | null>(null);
  const [editForm, setEditForm] = useState({
    maPhong: 1,
    maNguoiDung: 1,
    ngayDen: '',
    ngayDi: '',
    soLuongKhach: 1,
  });
  const [submitting, setSubmitting] = useState(false);

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await bookingApi.getAll();
      setBookings(data.slice().reverse());
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể tải danh sách đặt phòng'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    if (!keyword.trim()) return bookings;
    const q = keyword.trim();
    return bookings.filter(
      (b) =>
        String(b.id).includes(q) ||
        String(b.maPhong).includes(q) ||
        String(b.maNguoiDung).includes(q),
    );
  }, [bookings, keyword]);

  const paginatedBookings = useMemo(() => {
    const start = (pageIndex - 1) * PAGE_SIZE;
    return filteredBookings.slice(start, start + PAGE_SIZE);
  }, [filteredBookings, pageIndex]);

  const openEditModal = (booking: BookingItem) => {
    setEditing(booking);
    setEditForm({
      maPhong: booking.maPhong,
      maNguoiDung: booking.maNguoiDung,
      ngayDen: formatDateInput(booking.ngayDen),
      ngayDi: formatDateInput(booking.ngayDi),
      soLuongKhach: booking.soLuongKhach,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      setSubmitting(true);
      await bookingApi.update(editing.id, {
        id: editing.id,
        maPhong: editForm.maPhong,
        maNguoiDung: editForm.maNguoiDung,
        ngayDen: new Date(editForm.ngayDen).toISOString(),
        ngayDi: new Date(editForm.ngayDi).toISOString(),
        soLuongKhach: editForm.soLuongKhach,
      });
      toast.success('Đã cập nhật đơn đặt phòng');
      setEditing(null);
      void loadBookings();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Cập nhật đặt phòng thất bại'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (booking: BookingItem) => {
    if (!window.confirm(`Xóa đơn đặt phòng #${booking.id}?`)) return;
    try {
      await bookingApi.remove(booking.id);
      toast.success('Đã xóa đặt phòng');
      void loadBookings();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Không thể xóa đặt phòng'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-neutral-900">Quản lý đặt phòng</h1>
        <p className="text-sm text-neutral-500">Tổng số: {filteredBookings.length} lượt đặt</p>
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
          placeholder="Tìm theo mã đặt, mã phòng hoặc mã user..."
          className="w-full rounded-xl border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm focus:border-rose-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-4 py-3.5">Mã đặt</th>
                <th className="px-4 py-3.5">Mã phòng</th>
                <th className="px-4 py-3.5">Mã người dùng</th>
                <th className="px-4 py-3.5">Ngày đến</th>
                <th className="px-4 py-3.5">Ngày đi</th>
                <th className="px-4 py-3.5">Số khách</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : paginatedBookings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-neutral-500">
                    Không có lượt đặt phòng nào.
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((item) => (
                  <tr key={item.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-3 font-semibold">#{item.id}</td>
                    <td className="px-4 py-3">Phòng #{item.maPhong}</td>
                    <td className="px-4 py-3">User #{item.maNguoiDung}</td>
                    <td className="px-4 py-3">{formatDateDisplay(item.ngayDen)}</td>
                    <td className="px-4 py-3">{formatDateDisplay(item.ngayDi)}</td>
                    <td className="px-4 py-3">{item.soLuongKhach} khách</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          title="Sửa"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item)}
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
        totalRow={filteredBookings.length}
        onPageChange={setPageIndex}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Chỉnh sửa đơn đặt #{editing.id}</h3>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Mã phòng</label>
                  <input
                    type="number"
                    required
                    value={editForm.maPhong}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, maPhong: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Mã người dùng</label>
                  <input
                    type="number"
                    required
                    value={editForm.maNguoiDung}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, maNguoiDung: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Ngày đến</label>
                  <input
                    type="date"
                    required
                    value={editForm.ngayDen}
                    onChange={(e) => setEditForm((f) => ({ ...f, ngayDen: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Ngày đi</label>
                  <input
                    type="date"
                    required
                    value={editForm.ngayDi}
                    onChange={(e) => setEditForm((f) => ({ ...f, ngayDi: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Số lượng khách</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={editForm.soLuongKhach}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, soLuongKhach: Number(e.target.value) }))
                  }
                  className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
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

