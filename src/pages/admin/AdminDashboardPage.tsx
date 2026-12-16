import { useEffect, useState } from 'react';
import { BedDouble, CalendarCheck2, MapPin, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { bookingApi } from '../../apis/bookingApi';
import { locationApi } from '../../apis/locationApi';
import { roomApi } from '../../apis/roomApi';
import { userApi } from '../../apis/userApi';
import { ROUTES } from '../../constants/routes';
import type { BookingItem } from '../../types/booking';
import { formatDateDisplay } from '../../utils/format';
import {
  parseHostStatusFromRole,
  syncAllHostProfilesFromServer,
} from '../../utils/hostSync';
import { HOST_PROFILES_CHANGED_EVENT, storage } from '../../utils/storage';

export function AdminDashboardPage() {
  const [counts, setCounts] = useState({
    customers: 0,
    admins: 0,
    hosts: 0,
    locations: 0,
    rooms: 0,
    bookings: 0,
  });
  const [recentBookings, setRecentBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingHostsCount, setPendingHostsCount] = useState(
    () => storage.getAllHostProfiles().filter((p) => p.status === 'pending').length,
  );

  useEffect(() => {
    let active = true;

    const loadStats = async () => {
      try {
        setLoading(true);
        const [allUsers, locationsPage, roomsPage, bookings, syncedHosts] = await Promise.all([
          userApi.getAllCached(),
          locationApi.getPaginated({ pageIndex: 1, pageSize: 1 }),
          roomApi.getPaginated({ pageIndex: 1, pageSize: 1, includeHidden: true }),
          bookingApi.getAll(),
          syncAllHostProfilesFromServer(false),
        ]);
        if (!active) return;
        const hostIds = new Set(syncedHosts.map((p) => p.userId));
        setPendingHostsCount(syncedHosts.filter((p) => p.status === 'pending').length);
        const adminCount = allUsers.filter(
          (u) => (u.role || '').toUpperCase() === 'ADMIN',
        ).length;
        const customerCount = allUsers.filter(
          (u) =>
            (u.role || '').toUpperCase() !== 'ADMIN' &&
            !hostIds.has(u.id) &&
            !parseHostStatusFromRole(u.role),
        ).length;
        setCounts({
          customers: customerCount,
          admins: adminCount,
          hosts: hostIds.size,
          locations: locationsPage.totalRow || 0,
          rooms: roomsPage.totalRow || 0,
          bookings: bookings.length,
        });
        setRecentBookings(bookings.slice(-8).reverse());
      } finally {
        if (active) setLoading(false);
      }
    };

    const syncLocalCounts = () => {
      const list = storage.getAllHostProfiles();
      setPendingHostsCount(list.filter((p) => p.status === 'pending').length);
      setCounts((prev) => ({ ...prev, hosts: list.length }));
    };

    void loadStats();
    window.addEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocalCounts);
    window.addEventListener('storage', syncLocalCounts);
    return () => {
      active = false;
      window.removeEventListener(HOST_PROFILES_CHANGED_EVENT, syncLocalCounts);
      window.removeEventListener('storage', syncLocalCounts);
    };
  }, []);

  const cards = [
    {
      label: 'Khách hàng',
      value: counts.customers,
      to: ROUTES.ADMIN_USERS,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Chủ nhà (Host)',
      value: counts.hosts,
      to: ROUTES.ADMIN_HOSTS,
      icon: UserCheck,
      color: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Quản trị viên',
      value: counts.admins,
      to: ROUTES.ADMIN_ADMINS,
      icon: ShieldCheck,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      label: 'Địa điểm',
      value: counts.locations,
      to: ROUTES.ADMIN_LOCATIONS,
      icon: MapPin,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Phòng cho thuê',
      value: counts.rooms,
      to: ROUTES.ADMIN_ROOMS,
      icon: BedDouble,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Lượt đặt phòng',
      value: counts.bookings,
      to: ROUTES.ADMIN_BOOKINGS,
      icon: CalendarCheck2,
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-neutral-900">Bảng điều khiển quản trị</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Thống kê tổng quan dữ liệu từ hệ thống Airbnb CyberSoft
        </p>
      </div>

      {pendingHostsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3 text-sm font-semibold text-amber-900">
            <UserCheck className="h-5 w-5 text-amber-700" />
            <span>Có {pendingHostsCount} hồ sơ đăng ký Host đang chờ Admin phê duyệt.</span>
          </div>
          <Link
            to={ROUTES.ADMIN_HOSTS}
            className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800"
          >
            Kiểm tra & Duyệt ngay
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="rounded-2xl border border-neutral-200 bg-white p-5 transition hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-neutral-500">{card.label}</span>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-neutral-900">
                {loading ? '...' : card.value}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900">Đặt phòng gần đây</h2>
          <Link
            to={ROUTES.ADMIN_BOOKINGS}
            className="text-sm font-semibold text-rose-600 hover:underline"
          >
            Xem tất cả
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                <th className="py-3 pr-4">Mã đặt</th>
                <th className="py-3 pr-4">Mã phòng</th>
                <th className="py-3 pr-4">Mã người dùng</th>
                <th className="py-3 pr-4">Ngày đến</th>
                <th className="py-3 pr-4">Ngày đi</th>
                <th className="py-3">Số khách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recentBookings.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-semibold">#{item.id}</td>
                  <td className="py-3 pr-4">Phòng #{item.maPhong}</td>
                  <td className="py-3 pr-4">User #{item.maNguoiDung}</td>
                  <td className="py-3 pr-4">{formatDateDisplay(item.ngayDen)}</td>
                  <td className="py-3 pr-4">{formatDateDisplay(item.ngayDi)}</td>
                  <td className="py-3">{item.soLuongKhach} khách</td>
                </tr>
              ))}
              {!loading && recentBookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-neutral-500">
                    Chưa có dữ liệu đặt phòng.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
