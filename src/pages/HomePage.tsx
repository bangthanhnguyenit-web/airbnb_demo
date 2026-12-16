import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AirVent,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  LayoutGrid,
  Sparkles,
  Tv,
  UtensilsCrossed,
  WashingMachine,
  Waves,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { locationApi } from '../apis/locationApi';
import { roomApi } from '../apis/roomApi';
import { EmptyState } from '../components/common/EmptyState';
import { ImageWithFallback } from '../components/common/ImageWithFallback';
import { RoomGridSkeleton } from '../components/common/LoadingSkeleton';
import { RoomCard } from '../components/room/RoomCard';
import { ROUTES } from '../constants/routes';
import type { HostPost } from '../types/activity';
import type { LocationItem } from '../types/location';
import type { RoomItem } from '../types/room';
import { formatDateDisplay, formatLocationSubtitle } from '../utils/format';
import { HOST_CONTENT_CHANGED_EVENT, storage } from '../utils/storage';

interface CategoryFilter {
  id: string;
  label: string;
  icon: LucideIcon;
  match: (room: RoomItem) => boolean;
}

const HOME_CATEGORIES: CategoryFilter[] = [
  { id: 'all', label: 'Tất cả', icon: LayoutGrid, match: () => true },
  { id: 'pool', label: 'Hồ bơi', icon: Waves, match: (r) => r.hoBoi },
  { id: 'kitchen', label: 'Bếp riêng', icon: UtensilsCrossed, match: (r) => r.bep },
  { id: 'ac', label: 'Điều hòa', icon: AirVent, match: (r) => r.dieuHoa },
  { id: 'wifi', label: 'Wi-Fi nhanh', icon: Wifi, match: (r) => r.wifi },
  { id: 'parking', label: 'Đỗ xe miễn phí', icon: Car, match: (r) => r.doXe },
  { id: 'tv', label: 'Smart TV', icon: Tv, match: (r) => r.tivi },
  { id: 'laundry', label: 'Máy giặt', icon: WashingMachine, match: (r) => r.mayGiat },
  { id: 'budget', label: 'Giá tốt', icon: Sparkles, match: (r) => r.giaTien <= 50 },
];

interface LocationRoomRowProps {
  title: string;
  to: string;
  rooms: RoomItem[];
  locationLabel?: string;
}

function LocationRoomRow({ title, to, rooms, locationLabel }: LocationRoomRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const scrollRow = (direction: 'left' | 'right') => {
    if (!rowRef.current) return;
    const distance = direction === 'left' ? -640 : 640;
    rowRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Link
          to={to}
          className="group inline-flex items-center gap-2 text-lg font-bold text-neutral-900 sm:text-[20px]"
        >
          <span>{title}</span>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 transition group-hover:bg-neutral-200">
            <ChevronRight className="h-4 w-4" />
          </span>
        </Link>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scrollRow('left')}
            aria-label="Cuộn trái"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-400 hover:shadow-xs"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollRow('right')}
            aria-label="Cuộn phải"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-400 hover:shadow-xs"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={rowRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
      >
        {rooms.map((room) => (
          <div
            key={room.id}
            className="w-[66%] shrink-0 snap-start sm:w-[40%] md:w-[28%] lg:w-[21%] xl:w-[16%]"
          >
            <RoomCard room={room} locationName={locationLabel} compact />
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activePost, setActivePost] = useState<HostPost | null>(null);
  const [hostPosts, setHostPosts] = useState<HostPost[]>(() =>
    storage
      .getHostPosts()
      .filter((p) => p.status === 'published' && storage.isHostUserApproved(p.hostUserId)),
  );

  const locationRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    const loadHomeData = async (showLoading = true) => {
      try {
        if (showLoading) setLoading(true);
        const [locList, roomList] = await Promise.all([
          locationApi.getAll(),
          roomApi.getAll(),
        ]);
        if (!active) return;
        setLocations(Array.isArray(locList) ? locList : []);
        setRooms(Array.isArray(roomList) ? roomList : []);
      } catch {
        if (!active) return;
        setLocations([]);
        setRooms([]);
      } finally {
        if (active && showLoading) setLoading(false);
      }
    };

    const syncHostContent = () => {
      setHostPosts(
        storage
          .getHostPosts()
          .filter((p) => p.status === 'published' && storage.isHostUserApproved(p.hostUserId)),
      );
      void loadHomeData(false);
    };

    void loadHomeData(true);
    window.addEventListener(HOST_CONTENT_CHANGED_EVENT, syncHostContent);
    window.addEventListener('storage', syncHostContent);
    window.addEventListener('focus', syncHostContent);
    return () => {
      active = false;
      window.removeEventListener(HOST_CONTENT_CHANGED_EVENT, syncHostContent);
      window.removeEventListener('storage', syncHostContent);
      window.removeEventListener('focus', syncHostContent);
    };
  }, []);

  const locationNameMap = useMemo(
    () => new Map(locations.map((loc) => [loc.id, `${loc.tenViTri}, ${loc.tinhThanh}`])),
    [locations],
  );

  const locationRows = useMemo(() => {
    const roomsByLocation = new Map<number, RoomItem[]>();
    rooms.forEach((room) => {
      const list = roomsByLocation.get(room.maViTri) || [];
      list.push(room);
      roomsByLocation.set(room.maViTri, list);
    });

    return locations
      .map((loc) => ({
        location: loc,
        rooms: roomsByLocation.get(loc.id) || [],
      }))
      .filter((group) => group.rooms.length > 0);
  }, [locations, rooms]);

  const activeCategoryObj = useMemo(
    () => HOME_CATEGORIES.find((c) => c.id === selectedCategory) || HOME_CATEGORIES[0],
    [selectedCategory],
  );

  const categoryFilteredRooms = useMemo(() => {
    if (selectedCategory === 'all') return [];
    return rooms.filter(activeCategoryObj.match);
  }, [rooms, selectedCategory, activeCategoryObj]);

  const topSections = locationRows.slice(0, 2);
  const remainingSections = locationRows.slice(2);

  const scrollLocations = (direction: 'left' | 'right') => {
    if (!locationRowRef.current) return;
    locationRowRef.current.scrollBy({
      left: direction === 'left' ? -560 : 560,
      behavior: 'smooth',
    });
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-12 pt-4 sm:px-8 lg:px-12">
      {/* Airbnb Category Icon Bar */}
      <div className="no-scrollbar mb-7 flex items-center gap-7 overflow-x-auto border-b border-neutral-100 pb-2">
        {HOME_CATEGORIES.map((category) => {
          const Icon = category.icon;
          const active = selectedCategory === category.id;
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedCategory(category.id)}
              className={`group relative flex shrink-0 flex-col items-center gap-1.5 pb-2.5 text-xs font-semibold transition ${
                active ? 'text-neutral-950' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Icon className={`h-5 w-5 transition ${active ? 'text-neutral-950' : 'text-neutral-500 group-hover:text-neutral-900'}`} />
              <span>{category.label}</span>
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-neutral-950" />
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-10">
          <RoomGridSkeleton count={4} />
          <RoomGridSkeleton count={4} />
        </div>
      ) : selectedCategory !== 'all' ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-neutral-900">
                Danh mục: {activeCategoryObj.label}
              </h1>
              <p className="text-sm text-neutral-500">
                Tìm thấy {categoryFilteredRooms.length} chỗ ở phù hợp
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-800 hover:bg-neutral-50"
            >
              Xem tất cả khu vực
            </button>
          </div>

          {categoryFilteredRooms.length === 0 ? (
            <EmptyState
              icon={<Compass className="h-10 w-10 text-[#FF385C]" />}
              title="Chưa có phòng thuộc danh mục này"
              description="Vui lòng chọn danh mục khác hoặc xem toàn bộ danh sách phòng."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {categoryFilteredRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  locationName={locationNameMap.get(room.maViTri)}
                  compact
                />
              ))}
            </div>
          )}
        </section>
      ) : locationRows.length === 0 && rooms.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-10 w-10 text-[#FF385C]" />}
          title="Chưa có dữ liệu chỗ ở"
          description="Vui lòng kiểm tra kết nối API hoặc thử tải lại trang sau ít phút."
          action={
            <Link
              to={ROUTES.ROOMS}
              className="rounded-full bg-[#FF385C] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
            >
              Xem danh sách phòng
            </Link>
          }
        />
      ) : (
        <div className="space-y-10">
          {/* First Location Carousels */}
          {topSections.map(({ location, rooms: locRooms }, idx) => (
            <LocationRoomRow
              key={location.id}
              title={
                idx === 0
                  ? `Nơi ở tại ${location.tinhThanh || location.tenViTri}`
                  : `Nơi lưu trú được ưa chuộng tại ${location.tenViTri}`
              }
              to={`${ROUTES.ROOMS}/${location.id}`}
              rooms={locRooms}
              locationLabel={location.tinhThanh}
            />
          ))}

          {/* Explore Destinations Strip */}
          {locations.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <Link
                  to={ROUTES.ROOMS}
                  className="group inline-flex items-center gap-2 text-lg font-bold text-neutral-900 sm:text-[20px]"
                >
                  <span>Khám phá điểm đến gần đó</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-neutral-800 transition group-hover:bg-neutral-200">
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </Link>

                <div className="hidden items-center gap-1.5 sm:flex">
                  <button
                    type="button"
                    onClick={() => scrollLocations('left')}
                    aria-label="Cuộn trái"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-400"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollLocations('right')}
                    aria-label="Cuộn phải"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-400"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                ref={locationRowRef}
                className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2"
              >
                {locations.map((loc) => (
                  <Link
                    key={loc.id}
                    to={`${ROUTES.ROOMS}/${loc.id}`}
                    className="group w-[44%] shrink-0 snap-start sm:w-[26%] md:w-[19%] lg:w-[14%] xl:w-[11.5%]"
                  >
                    <div className="aspect-square overflow-hidden rounded-2xl bg-neutral-100">
                      <ImageWithFallback
                        src={loc.hinhAnh}
                        alt={loc.tenViTri}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <h3 className="mt-2 truncate text-[13px] font-semibold text-neutral-900">
                      {loc.tenViTri}
                    </h3>
                    <p className="truncate text-[12px] text-neutral-500">
                      {formatLocationSubtitle(loc.tinhThanh, loc.quocGia)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Remaining Location Carousels */}
          {remainingSections.map(({ location, rooms: locRooms }, idx) => (
            <LocationRoomRow
              key={location.id}
              title={
                idx % 2 === 0
                  ? `Còn phòng tại ${location.tenViTri} vào tháng tới`
                  : `Nơi lưu trú tại ${location.tinhThanh || location.tenViTri}`
              }
              to={`${ROUTES.ROOMS}/${location.id}`}
              rooms={locRooms}
              locationLabel={location.tinhThanh}
            />
          ))}

          {/* Fallback All Rooms Carousel */}
          {locationRows.length === 0 && rooms.length > 0 && (
            <LocationRoomRow
              title="Tất cả chỗ ở nổi bật"
              to={ROUTES.ROOMS}
              rooms={rooms.slice(0, 12)}
            />
          )}

          {/* Published Articles from Approved Hosts */}
          {hostPosts.length > 0 && (
            <section className="space-y-4 border-t border-neutral-200 pt-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-neutral-900 sm:text-[20px]">
                    <FileText className="h-5 w-5 text-[#FF385C]" />
                    Cẩm nang & Bài viết từ Chủ nhà
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Gợi ý lịch trình, địa điểm ăn uống và câu chuyện không gian do Host chia sẻ
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {hostPosts.slice(0, 6).map((post) => (
                  <article
                    key={post.id}
                    onClick={() => setActivePost(post)}
                    className="group cursor-pointer overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:shadow-md"
                  >
                    <div className="aspect-[16/9] overflow-hidden bg-neutral-100">
                      <ImageWithFallback
                        src={post.image}
                        alt={post.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF385C]">
                        {post.category} · {post.city}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-base font-bold text-neutral-900 group-hover:text-[#FF385C]">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-xs text-neutral-600">{post.content}</p>
                      <p className="mt-3 text-[11px] font-semibold text-neutral-500">
                        Bởi Host {post.hostName} · {formatDateDisplay(post.createdAt)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Bottom Browse All CTA */}
          <div className="flex flex-col items-center justify-center border-t border-neutral-200 pt-10 text-center">
            <h2 className="text-lg font-bold text-neutral-900">
              Tiếp tục khám phá hàng loạt chỗ ở ấn tượng
            </h2>
            <Link
              to={ROUTES.ROOMS}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-neutral-800"
            >
              Xem tất cả phòng cho thuê
            </Link>
          </div>
        </div>
      )}

      {/* Host Article Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setActivePost(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-64 w-full bg-neutral-100">
              <ImageWithFallback
                src={activePost.image}
                alt={activePost.title}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow-md"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-6 sm:p-8">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FF385C]">
                {activePost.category} · {activePost.city}
              </p>
              <h2 className="text-2xl font-extrabold text-neutral-950">{activePost.title}</h2>
              <p className="text-xs text-neutral-500">
                Chia sẻ bởi <strong>Host {activePost.hostName}</strong> ·{' '}
                {formatDateDisplay(activePost.createdAt)}
              </p>
              <p className="whitespace-pre-line break-words [overflow-wrap:anywhere] text-sm leading-relaxed text-neutral-700">
                {activePost.content}
              </p>
              {activePost.linkedRoomId && (
                <div className="border-t border-neutral-200 pt-4">
                  <Link
                    to={`/room/${activePost.linkedRoomId}`}
                    onClick={() => setActivePost(null)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF385C] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#E31C5F]"
                  >
                    Xem phòng cho thuê của Host →
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
