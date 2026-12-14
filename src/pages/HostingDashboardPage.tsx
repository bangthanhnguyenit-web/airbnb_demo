import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BedDouble,
  Building2,
  CalendarCheck2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Pencil,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { bookingApi } from '../apis/bookingApi';
import { locationApi } from '../apis/locationApi';
import { roomApi } from '../apis/roomApi';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { ROUTES } from '../constants/routes';
import { useAppSelector } from '../hooks/useAppSelector';
import type { HostPost } from '../types/activity';
import type { BookingItem } from '../types/booking';
import type { LocationItem } from '../types/location';
import type { RoomItem, RoomPayload } from '../types/room';
import { AMENITIES_META } from '../utils/amenities';
import { formatDateDisplay, formatPrice } from '../utils/format';
import { storage } from '../utils/storage';

type HostingTab = 'rooms' | 'posts' | 'bookings';

const POST_CATEGORIES = [
  'Cẩm nang du lịch',
  'Giới thiệu chỗ ở',
  'Ẩm thực địa phương',
  'Mẹo đặt phòng',
];

const EMPTY_ROOM_FORM: RoomPayload = {
  tenPhong: '',
  khach: 2,
  phongNgu: 1,
  giuong: 1,
  phongTam: 1,
  moTa: '',
  giaTien: 60,
  mayGiat: true,
  banLa: false,
  tivi: true,
  dieuHoa: true,
  wifi: true,
  bep: true,
  doXe: false,
  hoBoi: false,
  banUi: false,
  maViTri: 1,
  hinhAnh:
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80',
};

export function HostingDashboardPage() {
  const user = useAppSelector((state) => state.auth.user);
  const currency = useAppSelector((state) => state.currency.code);
  const [hostProfile, setHostProfile] = useState(() => storage.getHostProfile(user?.id));

  const [activeTab, setActiveTab] = useState<HostingTab>('rooms');
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [posts, setPosts] = useState<HostPost[]>(() =>
    storage.getHostPosts().filter((p) => p.hostUserId === user?.id),
  );
  const [loading, setLoading] = useState(true);

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomItem | null>(null);
  const [roomForm, setRoomForm] = useState<RoomPayload>(EMPTY_ROOM_FORM);
  const [submittingRoom, setSubmittingRoom] = useState(false);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<HostPost | null>(null);
  const [postForm, setPostForm] = useState({
    title: '',
    category: POST_CATEGORIES[0],
    city: 'Hồ Chí Minh',
    image:
      'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
    content: '',
    linkedRoomId: '',
  });

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isHostAuthorized = Boolean(!isAdmin && hostProfile?.status === 'approved');

  const refreshPosts = useCallback(() => {
    const all = storage.getHostPosts();
    setPosts(all.filter((p) => p.hostUserId === user?.id));
  }, [user?.id]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [allRooms, allLocations, allBookings] = await Promise.all([
        roomApi.getAll(true),
        locationApi.getAll(),
        bookingApi.getAll().catch(() => [] as BookingItem[]),
      ]);
      setLocations(allLocations);
      if (allLocations.length > 0) {
        setRoomForm((prev) => ({ ...prev, maViTri: allLocations[0].id }));
      }
      const ownedRooms = hostProfile?.roomIds?.length
        ? allRooms.filter((r) => hostProfile.roomIds.includes(r.id))
        : [];
      setRooms(ownedRooms);

      const ownedRoomIds = new Set(ownedRooms.map((r) => r.id));
      setBookings(
        allBookings
          .filter((b) => ownedRoomIds.has(b.maPhong))
          .slice()
          .reverse(),
      );
    } finally {
      setLoading(false);
    }
  }, [hostProfile?.roomIds]);

  useEffect(() => {
    refreshPosts();
    if (isHostAuthorized) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [isHostAuthorized, loadData, refreshPosts]);

  const roomNameMap = useMemo(
    () => new Map(rooms.map((r) => [r.id, r.tenPhong])),
    [rooms],
  );

  if (!isHostAuthorized) {
    if (isAdmin) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-20">
          <EmptyState
            icon={<ShieldAlert className="h-12 w-12 text-[#FF385C]" />}
            title="Admin chỉ thực hiện quản lý & kiểm duyệt"
            description="Quyền đăng phòng cho thuê và đăng bài viết thuộc về tài khoản Chủ nhà (Host). Tài khoản Admin quản lý danh sách Host và phòng tại Trang Quản trị."
            action={
              <Link
                to={ROUTES.ADMIN}
                className="rounded-full bg-neutral-900 px-6 py-3 text-sm font-bold text-white hover:bg-neutral-800"
              >
                Đi tới Trang Quản trị Admin
              </Link>
            }
          />
        </div>
      );
    }
    const isSuspended = hostProfile?.status === 'suspended';
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState
          icon={
            isSuspended ? (
              <ShieldAlert className="h-12 w-12 text-rose-600" />
            ) : (
              <UserCheck className="h-12 w-12 text-[#FF385C]" />
            )
          }
          title={
            isSuspended
              ? 'Tài khoản Host đang bị tạm khóa'
              : hostProfile?.status === 'pending'
                ? 'Hồ sơ Host đang chờ Admin duyệt'
                : 'Bạn chưa có quyền Host'
          }
          description={
            isSuspended
              ? `Quyền Host tạm thời bị khóa${hostProfile?.rejectionReason ? `: ${hostProfile.rejectionReason}` : ''}. Vui lòng liên hệ Admin.`
              : 'Bạn cần hoàn tất đăng ký và được Admin phê duyệt để sử dụng chức năng đăng phòng và đăng bài viết.'
          }
          action={
            <Link
              to={ROUTES.BECOME_HOST}
              className="rounded-full bg-[#FF385C] px-6 py-3 text-sm font-bold text-white hover:bg-[#E31C5F]"
            >
              Kiểm tra hồ sơ Host
            </Link>
          }
        />
      </div>
    );
  }

  const openCreateRoom = () => {
    setEditingRoom(null);
    setRoomForm({
      ...EMPTY_ROOM_FORM,
      maViTri: locations[0]?.id || 1,
    });
    setRoomModalOpen(true);
  };

  const openEditRoom = (room: RoomItem) => {
    setEditingRoom(room);
    setRoomForm({ ...room });
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      setSubmittingRoom(true);
      let savedRoomId = editingRoom?.id;

      if (editingRoom) {
        if (storage.getLocalHostRooms().some((r) => r.id === editingRoom.id)) {
          storage.saveLocalHostRoom({ ...roomForm, id: editingRoom.id });
        } else {
          try {
            await roomApi.update(editingRoom.id, { ...roomForm, id: editingRoom.id });
          } catch {
            storage.saveLocalHostRoom({ ...roomForm, id: editingRoom.id });
          }
        }
        toast.success('Đã cập nhật phòng cho thuê');
      } else {
        try {
          const created = await roomApi.create({ ...roomForm, id: 0 });
          savedRoomId = created.id;
        } catch {
          const localId = 900000 + (Date.now() % 99000);
          savedRoomId = localId;
          storage.saveLocalHostRoom({ ...roomForm, id: localId });
        }
        if (savedRoomId) {
          storage.saveRoomOwner({
            roomId: savedRoomId,
            ownerId: user.id,
            ownerName: hostProfile?.fullName || user.name,
            ownerRole: isAdmin ? 'ADMIN' : 'HOST',
            ownerEmail: user.email,
            createdAt: new Date().toISOString(),
          });
        }
        if (hostProfile && savedRoomId && !hostProfile.roomIds.includes(savedRoomId)) {
          const updatedProfile = {
            ...hostProfile,
            roomIds: [savedRoomId, ...hostProfile.roomIds],
          };
          storage.saveHostProfile(updatedProfile);
          setHostProfile(updatedProfile);
        }
        toast.success('Đã đăng bài cho thuê phòng mới thành công!');
      }

      setRoomModalOpen(false);
      void loadData();
    } finally {
      setSubmittingRoom(false);
    }
  };

  const handleDeleteRoom = async (room: RoomItem) => {
    if (!window.confirm(`Bạn có chắc muốn xóa phòng "${room.tenPhong}"?`)) return;
    try {
      await roomApi.remove(room.id);
    } catch {
      storage.deleteLocalHostRoom(room.id);
    }
    if (hostProfile) {
      const updatedProfile = {
        ...hostProfile,
        roomIds: hostProfile.roomIds.filter((id) => id !== room.id),
      };
      storage.saveHostProfile(updatedProfile);
      setHostProfile(updatedProfile);
    }
    toast.success('Đã xóa phòng');
    void loadData();
  };

  const openCreatePost = () => {
    setEditingPost(null);
    setPostForm({
      title: '',
      category: POST_CATEGORIES[0],
      city: hostProfile?.city || 'Hồ Chí Minh',
      image:
        'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=900&q=80',
      content: '',
      linkedRoomId: rooms[0]?.id ? String(rooms[0].id) : '',
    });
    setPostModalOpen(true);
  };

  const openEditPost = (post: HostPost) => {
    setEditingPost(post);
    setPostForm({
      title: post.title,
      category: post.category,
      city: post.city,
      image: post.image,
      content: post.content,
      linkedRoomId: post.linkedRoomId ? String(post.linkedRoomId) : '',
    });
    setPostModalOpen(true);
  };

  const handleSavePost = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const now = new Date().toISOString();
    const post: HostPost = {
      id: editingPost?.id || `POST-${Date.now()}`,
      hostUserId: editingPost?.hostUserId || user.id,
      hostName: editingPost?.hostName || hostProfile?.fullName || user.name,
      title: postForm.title.trim(),
      category: postForm.category,
      city: postForm.city.trim(),
      image: postForm.image.trim(),
      content: postForm.content.trim(),
      linkedRoomId: postForm.linkedRoomId ? Number(postForm.linkedRoomId) : undefined,
      status: editingPost?.status || 'published',
      createdAt: editingPost?.createdAt || now,
      updatedAt: now,
    };
    storage.saveHostPost(post);
    refreshPosts();
    setPostModalOpen(false);
    toast.success(editingPost ? 'Đã cập nhật bài viết' : 'Đã đăng bài viết thành công!');
  };

  const handleTogglePostStatus = (post: HostPost) => {
    const nextStatus: HostPost['status'] = post.status === 'published' ? 'hidden' : 'published';
    storage.saveHostPost({ ...post, status: nextStatus, updatedAt: new Date().toISOString() });
    refreshPosts();
    toast.success(nextStatus === 'published' ? 'Đã hiển thị bài viết' : 'Đã ẩn bài viết');
  };

  const handleDeletePost = (post: HostPost) => {
    if (!window.confirm(`Xóa bài viết "${post.title}"?`)) return;
    storage.deleteHostPost(post.id);
    refreshPosts();
    toast.success('Đã xóa bài viết');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-8">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Host đã được Admin phê duyệt
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-neutral-950 sm:text-3xl">
            Trung tâm Chủ nhà — {hostProfile?.fullName || user?.name}
          </h1>
          <p className="text-sm text-neutral-500">
            Đăng bài cho thuê chỗ ở, viết cẩm nang chia sẻ và theo dõi lượt đặt phòng
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={openCreatePost}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-900 bg-white px-4 py-2.5 text-sm font-bold text-neutral-900 hover:bg-neutral-50"
          >
            <FileText className="h-4 w-4" /> Đăng bài viết
          </button>
          <button
            type="button"
            onClick={openCreateRoom}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
          >
            <Plus className="h-4 w-4" /> Đăng phòng cho thuê
          </button>
        </div>
      </div>

      {/* Host Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <p className="text-xs font-semibold text-neutral-500">Phòng đang cho thuê</p>
          <p className="mt-2 text-2xl font-extrabold text-neutral-950">{rooms.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <p className="text-xs font-semibold text-neutral-500">Bài viết đã đăng</p>
          <p className="mt-2 text-2xl font-extrabold text-neutral-950">{posts.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <p className="text-xs font-semibold text-neutral-500">Đơn khách đặt</p>
          <p className="mt-2 text-2xl font-extrabold text-neutral-950">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <p className="text-xs font-semibold text-neutral-500">Tài khoản nhận tiền</p>
          <p className="mt-2 flex items-center gap-1.5 truncate text-sm font-bold text-neutral-900">
            <Building2 className="h-4 w-4 shrink-0 text-[#FF385C]" />
            {hostProfile
              ? `${hostProfile.bankName} · ${hostProfile.bankAccount}`
              : 'Quản trị viên'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
        {[
          { id: 'rooms', label: `Phòng cho thuê (${rooms.length})`, icon: BedDouble },
          { id: 'posts', label: `Bài viết của Host (${posts.length})`, icon: FileText },
          { id: 'bookings', label: `Lịch khách đặt (${bookings.length})`, icon: CalendarCheck2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as HostingTab)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Rooms */}
      {activeTab === 'rooms' && (
        <div>
          {loading ? (
            <div className="h-40 animate-pulse rounded-2xl bg-neutral-200" />
          ) : rooms.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="h-10 w-10" />}
              title="Chưa có phòng cho thuê nào"
              description="Bấm 'Đăng phòng cho thuê' để đăng tải chỗ ở của bạn lên hệ thống."
              action={
                <button
                  type="button"
                  onClick={openCreateRoom}
                  className="rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white"
                >
                  Đăng phòng ngay
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="overflow-hidden rounded-2xl border border-neutral-200 bg-white airbnb-card-shadow"
                >
                  <ImageWithFallback
                    src={room.hinhAnh}
                    alt={room.tenPhong}
                    className="h-44 w-full object-cover"
                  />
                  <div className="p-4">
                    <h3 className="truncate font-bold text-neutral-900">{room.tenPhong}</h3>
                    <p className="mt-1 text-xs text-neutral-500">
                      {room.khach} khách · {room.phongNgu} PN ·{' '}
                      <strong className="text-neutral-900">
                        {formatPrice(room.giaTien, currency)}/đêm
                      </strong>
                    </p>
                    <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                      <Link
                        to={`/room/${room.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#FF385C] hover:underline"
                      >
                        Xem trang phòng <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditRoom(room)}
                          className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          title="Chỉnh sửa phòng"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRoom(room)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Xóa phòng"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Host Articles */}
      {activeTab === 'posts' && (
        <div>
          {posts.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-10 w-10" />}
              title="Bạn chưa đăng bài viết nào"
              description="Chia sẻ cẩm nang du lịch, quán ăn địa phương hoặc giới thiệu phong cách không gian của bạn tới du khách."
              action={
                <button
                  type="button"
                  onClick={openCreatePost}
                  className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white"
                >
                  Viết bài đầu tiên
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white airbnb-card-shadow sm:flex-row"
                >
                  <ImageWithFallback
                    src={post.image}
                    alt={post.title}
                    className="h-44 w-full shrink-0 object-cover sm:h-auto sm:w-44"
                  />
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-[#FF385C]">
                          {post.category} · {post.city}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            post.status === 'published'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-neutral-100 text-neutral-500'
                          }`}
                        >
                          {post.status === 'published' ? 'Đang hiển thị' : 'Đang ẩn'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-neutral-900">
                        {post.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-neutral-600">{post.content}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                      <span className="text-[11px] text-neutral-400">
                        {formatDateDisplay(post.createdAt)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleTogglePostStatus(post)}
                          className="rounded-lg p-1.5 text-neutral-600 hover:bg-neutral-100"
                          title={post.status === 'published' ? 'Ẩn bài' : 'Hiện bài'}
                        >
                          {post.status === 'published' ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditPost(post)}
                          className="rounded-lg p-1.5 text-blue-600 hover:bg-blue-50"
                          title="Sửa bài"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Xóa bài"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Customer Bookings for Host's Rooms */}
      {activeTab === 'bookings' && (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="px-4 py-3.5">Mã đặt</th>
                  <th className="px-4 py-3.5">Phòng</th>
                  <th className="px-4 py-3.5">Khách hàng</th>
                  <th className="px-4 py-3.5">Nhận phòng</th>
                  <th className="px-4 py-3.5">Trả phòng</th>
                  <th className="px-4 py-3.5">Số khách</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-neutral-500">
                      Chưa có khách nào đặt phòng của bạn.
                    </td>
                  </tr>
                ) : (
                  bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-semibold">#{b.id}</td>
                      <td className="px-4 py-3 font-medium">
                        {roomNameMap.get(b.maPhong) || `Phòng #${b.maPhong}`}
                      </td>
                      <td className="px-4 py-3 text-neutral-600">User #{b.maNguoiDung}</td>
                      <td className="px-4 py-3">{formatDateDisplay(b.ngayDen)}</td>
                      <td className="px-4 py-3">{formatDateDisplay(b.ngayDi)}</td>
                      <td className="px-4 py-3">{b.soLuongKhach} khách</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Room Create / Edit Modal */}
      {roomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingRoom ? 'Chỉnh sửa phòng cho thuê' : 'Đăng bài cho thuê phòng mới'}
              </h3>
              <button type="button" onClick={() => setRoomModalOpen(false)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSaveRoom} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Tên chỗ ở *
                  </label>
                  <input
                    type="text"
                    required
                    value={roomForm.tenPhong}
                    onChange={(e) => setRoomForm((r) => ({ ...r, tenPhong: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Vị trí
                  </label>
                  <select
                    value={roomForm.maViTri}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, maViTri: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.tenViTri} — {loc.tinhThanh}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-neutral-700">
                    Giá ($/đêm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={roomForm.giaTien}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, giaTien: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Khách</label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.khach}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, khach: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Phòng ngủ</label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.phongNgu}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, phongNgu: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Giường</label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.giuong}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, giuong: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Phòng tắm</label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.phongTam}
                    onChange={(e) =>
                      setRoomForm((r) => ({ ...r, phongTam: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">URL Hình ảnh</label>
                <input
                  type="url"
                  value={roomForm.hinhAnh}
                  onChange={(e) => setRoomForm((r) => ({ ...r, hinhAnh: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Mô tả chi tiết</label>
                <textarea
                  rows={3}
                  value={roomForm.moTa}
                  onChange={(e) => setRoomForm((r) => ({ ...r, moTa: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold">Tiện nghi đi kèm</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {AMENITIES_META.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(roomForm[item.key])}
                        onChange={(e) =>
                          setRoomForm((r) => ({ ...r, [item.key]: e.target.checked }))
                        }
                        className="accent-[#FF385C]"
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRoomModalOpen(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingRoom}
                  className="rounded-xl bg-[#FF385C] px-5 py-2 text-sm font-bold text-white hover:bg-[#E31C5F]"
                >
                  {submittingRoom ? 'Đang lưu...' : editingRoom ? 'Lưu thay đổi' : 'Đăng phòng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Article Create / Edit Modal */}
      {postModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingPost ? 'Chỉnh sửa bài viết' : 'Đăng bài viết mới của Host'}
              </h3>
              <button type="button" onClick={() => setPostModalOpen(false)}>
                <X className="h-5 w-5 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleSavePost} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold">Tiêu đề bài viết *</label>
                <input
                  type="text"
                  required
                  value={postForm.title}
                  onChange={(e) => setPostForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ví dụ: Top 5 quán ăn đêm phải thử khi ở Quận 1"
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Danh mục</label>
                  <select
                    value={postForm.category}
                    onChange={(e) => setPostForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  >
                    {POST_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Thành phố</label>
                  <input
                    type="text"
                    required
                    value={postForm.city}
                    onChange={(e) => setPostForm((p) => ({ ...p, city: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">URL Ảnh bìa</label>
                <input
                  type="url"
                  required
                  value={postForm.image}
                  onChange={(e) => setPostForm((p) => ({ ...p, image: e.target.value }))}
                  className="w-full rounded-xl border border-neutral-300 px-3.5 py-2 text-sm"
                />
              </div>
              {rooms.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Gắn kèm phòng cho thuê của bạn (tùy chọn)
                  </label>
                  <select
                    value={postForm.linkedRoomId}
                    onChange={(e) => setPostForm((p) => ({ ...p, linkedRoomId: e.target.value }))}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  >
                    <option value="">Không gắn phòng</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.tenPhong}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold">Nội dung bài viết *</label>
                <textarea
                  rows={5}
                  required
                  value={postForm.content}
                  onChange={(e) => setPostForm((p) => ({ ...p, content: e.target.value }))}
                  placeholder="Chia sẻ kinh nghiệm, lịch trình hoặc câu chuyện về không gian của bạn..."
                  className="w-full rounded-xl border border-neutral-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPostModalOpen(false)}
                  className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#FF385C] px-5 py-2 text-sm font-bold text-white hover:bg-[#E31C5F]"
                >
                  {editingPost ? 'Cập nhật bài' : 'Đăng bài ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
