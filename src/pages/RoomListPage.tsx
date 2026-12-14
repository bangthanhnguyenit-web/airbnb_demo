import { useEffect, useMemo, useState } from 'react';
import {
  BedDouble,
  CalendarDays,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useParams, useSearchParams } from 'react-router-dom';
import { bookingApi } from '../apis/bookingApi';
import { EmptyState } from '../components/common/EmptyState';
import { RoomGridSkeleton } from '../components/common/LoadingSkeleton';
import { PaginationBar } from '../components/common/PaginationBar';
import { RoomCard } from '../components/room/RoomCard';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { useDebounce } from '../hooks/useDebounce';
import { fetchPaginatedRooms, fetchRoomsByLocation } from '../store/roomSlice';
import type { BookingItem } from '../types/booking';
import type { AmenityKey } from '../types/room';
import { AMENITIES_META } from '../utils/amenities';
import { calculateNights, formatShortDateVi, hasDateOverlap } from '../utils/format';

const PAGE_SIZE = 12;

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'guests-desc';

export function RoomListPage() {
  const { locationId } = useParams<{ locationId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useAppDispatch();

  const { rooms, totalRow, loading } = useAppSelector((state) => state.room);
  const locations = useAppSelector((state) => state.location.locations);
  const currentUser = useAppSelector((state) => state.auth.user);

  const initialKeyword = searchParams.get('keyword') || '';
  const initialGuests = Number(searchParams.get('guests') || 1);
  const checkInParam = searchParams.get('checkIn') || '';
  const checkOutParam = searchParams.get('checkOut') || '';

  const [pageIndex, setPageIndex] = useState(1);
  const [keyword, setKeyword] = useState(initialKeyword);
  const [minGuests, setMinGuests] = useState(initialGuests);
  const [minBedrooms, setMinBedrooms] = useState(0);
  const [minBathrooms, setMinBathrooms] = useState(0);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState<number>(500);
  const [selectedAmenities, setSelectedAmenities] = useState<AmenityKey[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [showTotalStayPrice, setShowTotalStayPrice] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [allBookings, setAllBookings] = useState<BookingItem[]>([]);

  const debouncedKeyword = useDebounce(keyword, 350);

  const searchedNights = useMemo(
    () => calculateNights(checkInParam, checkOutParam),
    [checkInParam, checkOutParam],
  );

  useEffect(() => {
    setPageIndex(1);
  }, [locationId, debouncedKeyword]);

  useEffect(() => {
    if (locationId) {
      void dispatch(fetchRoomsByLocation(locationId));
    } else {
      void dispatch(
        fetchPaginatedRooms({
          pageIndex,
          pageSize: PAGE_SIZE,
          keyword: debouncedKeyword || undefined,
        }),
      );
    }
  }, [dispatch, locationId, pageIndex, debouncedKeyword]);

  useEffect(() => {
    if (!checkInParam || !checkOutParam) {
      setAllBookings([]);
      return;
    }
    let active = true;
    bookingApi
      .getAll()
      .then((data) => {
        if (active) setAllBookings(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setAllBookings([]);
      });
    return () => {
      active = false;
    };
  }, [checkInParam, checkOutParam]);

  const unavailableRoomIds = useMemo(() => {
    if (!checkInParam || !checkOutParam || searchedNights <= 0 || !currentUser?.id) {
      return new Set<number>();
    }
    const blocked = new Set<number>();
    allBookings.forEach((b) => {
      if (
        b.maNguoiDung === currentUser.id &&
        hasDateOverlap(checkInParam, checkOutParam, b.ngayDen, b.ngayDi)
      ) {
        blocked.add(b.maPhong);
      }
    });
    return blocked;
  }, [allBookings, checkInParam, checkOutParam, searchedNights, currentUser?.id]);

  const currentLocation = useMemo(
    () => locations.find((loc) => String(loc.id) === String(locationId)),
    [locations, locationId],
  );

  const locationMap = useMemo(
    () => new Map(locations.map((loc) => [loc.id, `${loc.tenViTri}, ${loc.tinhThanh}`])),
    [locations],
  );

  const filteredRooms = useMemo(() => {
    const filtered = rooms.filter((room) => {
      if (unavailableRoomIds.has(room.id)) return false;
      if (room.khach < minGuests) return false;
      if (room.phongNgu < minBedrooms) return false;
      if (room.phongTam < minBathrooms) return false;
      if (room.giaTien < minPrice) return false;
      if (maxPrice < 500 && room.giaTien > maxPrice) return false;
      if (selectedAmenities.some((key) => !room[key])) return false;
      return true;
    });

    const sorted = [...filtered];
    if (sortBy === 'price-asc') sorted.sort((a, b) => a.giaTien - b.giaTien);
    if (sortBy === 'price-desc') sorted.sort((a, b) => b.giaTien - a.giaTien);
    if (sortBy === 'guests-desc') sorted.sort((a, b) => b.khach - a.khach);
    return sorted;
  }, [
    rooms,
    unavailableRoomIds,
    minGuests,
    minBedrooms,
    minBathrooms,
    minPrice,
    maxPrice,
    selectedAmenities,
    sortBy,
  ]);

  const activeFilterCount = useMemo(() => {
    let count = selectedAmenities.length;
    if (minGuests > 1) count += 1;
    if (minBedrooms > 0) count += 1;
    if (minBathrooms > 0) count += 1;
    if (minPrice > 0 || maxPrice < 500) count += 1;
    return count;
  }, [selectedAmenities, minGuests, minBedrooms, minBathrooms, minPrice, maxPrice]);

  const toggleAmenity = (key: AmenityKey) => {
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const resetFilters = () => {
    setKeyword('');
    setMinGuests(1);
    setMinBedrooms(0);
    setMinBathrooms(0);
    setMinPrice(0);
    setMaxPrice(500);
    setSelectedAmenities([]);
    setSortBy('default');
    setShowTotalStayPrice(false);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const mapQuery = currentLocation
    ? `${currentLocation.tenViTri}, ${currentLocation.tinhThanh}, ${currentLocation.quocGia}`
    : debouncedKeyword || 'Vietnam';

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-neutral-200 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FF385C]">
            {currentLocation
              ? `${currentLocation.tinhThanh}, ${currentLocation.quocGia}`
              : 'Khám phá chỗ ở'}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-neutral-900 sm:text-3xl">
            {currentLocation ? `Chỗ ở tại ${currentLocation.tenViTri}` : 'Tất cả phòng cho thuê'}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-neutral-500">
            <span>Hiển thị {filteredRooms.length} chỗ ở phù hợp</span>
            {searchedNights > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-[#FF385C]">
                <CalendarDays className="h-3.5 w-3.5" />
                Trống từ {formatShortDateVi(checkInParam)} – {formatShortDateVi(checkOutParam)} (
                {searchedNights} đêm)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!locationId && (
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm theo tên phòng..."
                className="w-full rounded-full border border-neutral-300 py-2 pl-9 pr-4 text-sm focus:border-[#FF385C] focus:outline-none"
              />
            </div>
          )}

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sắp xếp phòng"
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 focus:outline-none"
          >
            <option value="default">Sắp xếp: Nổi bật</option>
            <option value="price-asc">Giá: Thấp đến cao</option>
            <option value="price-desc">Giá: Cao đến thấp</option>
            <option value="guests-desc">Sức chứa lớn nhất</option>
          </select>

          <button
            type="button"
            onClick={() => setFilterModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 transition hover:border-neutral-900"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Bộ lọc
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-neutral-900 px-1.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowMap((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              showMap
                ? 'border-neutral-900 bg-neutral-900 text-white'
                : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            {showMap ? 'Ẩn bản đồ' : 'Bản đồ'}
          </button>
        </div>
      </div>

      {/* Quick Amenity Chips & Total Stay Toggle */}
      <div className="my-5 flex flex-wrap items-center justify-between gap-4">
        <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto pb-1">
          {AMENITIES_META.map((amenity) => {
            const active = selectedAmenities.includes(amenity.key);
            const Icon = amenity.icon;
            return (
              <button
                key={amenity.key}
                type="button"
                onClick={() => toggleAmenity(amenity.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {amenity.label}
              </button>
            );
          })}
        </div>

        {searchedNights > 1 && (
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-800">
            <input
              type="checkbox"
              checked={showTotalStayPrice}
              onChange={(e) => setShowTotalStayPrice(e.target.checked)}
              className="accent-[#FF385C]"
            />
            Hiển thị tổng {searchedNights} đêm
          </label>
        )}
      </div>

      {/* Content + Optional Map Split */}
      <div className={`grid gap-8 ${showMap ? 'lg:grid-cols-12' : 'grid-cols-1'}`}>
        <div className={showMap ? 'lg:col-span-7' : ''}>
          {loading ? (
            <RoomGridSkeleton count={8} />
          ) : filteredRooms.length === 0 ? (
            <EmptyState
              icon={<BedDouble className="h-10 w-10" />}
              title="Không tìm thấy phòng phù hợp"
              description="Thử thay đổi bộ lọc tiện nghi, khoảng giá, ngày nhận phòng hoặc chọn khu vực khác."
              action={
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"
                >
                  <RotateCcw className="h-4 w-4" /> Xóa tất cả bộ lọc
                </button>
              }
            />
          ) : (
            <div
              className={`grid grid-cols-1 gap-6 sm:grid-cols-2 ${
                showMap ? 'xl:grid-cols-2' : 'lg:grid-cols-3 xl:grid-cols-4'
              }`}
            >
              {filteredRooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  locationName={locationMap.get(room.maViTri)}
                  nights={showTotalStayPrice && searchedNights > 1 ? searchedNights : 1}
                />
              ))}
            </div>
          )}

          {!locationId && !loading && (
            <PaginationBar
              pageIndex={pageIndex}
              pageSize={PAGE_SIZE}
              totalRow={totalRow}
              onPageChange={(nextPage) => {
                setPageIndex(nextPage);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>

        {showMap && (
          <div className="lg:col-span-5">
            <div className="sticky top-28 h-[480px] overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm lg:h-[calc(100vh-140px)]">
              <iframe
                title="Bản đồ khu vực"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=&z=12&ie=UTF8&iwloc=&output=embed`}
                className="h-full w-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        )}
      </div>

      {/* Advanced Filters Modal */}
      {filterModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setFilterModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between border-b border-neutral-200 pb-3">
              <h3 className="text-lg font-extrabold text-neutral-900">Bộ lọc tìm kiếm</h3>
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="rounded-full p-1.5 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Price Range */}
              <div>
                <h4 className="mb-3 text-sm font-bold text-neutral-900">Khoảng giá mỗi đêm ($ USD)</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-neutral-500">Giá tối thiểu</label>
                    <input
                      type="number"
                      min={0}
                      max={maxPrice}
                      value={minPrice}
                      onChange={(e) => setMinPrice(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-neutral-500">
                      Giá tối đa {maxPrice >= 500 ? '(500+)' : ''}
                    </label>
                    <input
                      type="number"
                      min={minPrice}
                      max={500}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Rooms and Guests */}
              <div className="border-t border-neutral-200 pt-5">
                <h4 className="mb-3 text-sm font-bold text-neutral-900">Phòng và sức chứa</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block text-xs text-neutral-500">Khách tối thiểu</label>
                    <select
                      value={minGuests}
                      onChange={(e) => setMinGuests(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      {[1, 2, 3, 4, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>
                          {n}+ khách
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-neutral-500">Phòng ngủ</label>
                    <select
                      value={minBedrooms}
                      onChange={(e) => setMinBedrooms(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n === 0 ? 'Bất kỳ' : `${n}+ phòng`}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-neutral-500">Phòng tắm</label>
                    <select
                      value={minBathrooms}
                      onChange={(e) => setMinBathrooms(Number(e.target.value))}
                      className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                    >
                      {[0, 1, 2, 3, 4].map((n) => (
                        <option key={n} value={n}>
                          {n === 0 ? 'Bất kỳ' : `${n}+ phòng`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Amenities */}
              <div className="border-t border-neutral-200 pt-5">
                <h4 className="mb-3 text-sm font-bold text-neutral-900">Tiện nghi</h4>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {AMENITIES_META.map((amenity) => {
                    const active = selectedAmenities.includes(amenity.key);
                    const Icon = amenity.icon;
                    return (
                      <button
                        key={amenity.key}
                        type="button"
                        onClick={() => toggleAmenity(amenity.key)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? 'border-neutral-900 bg-neutral-900 text-white'
                            : 'border-neutral-200 text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{amenity.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-4">
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-semibold text-neutral-700 underline hover:text-neutral-950"
              >
                Xóa tất cả
              </button>
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                className="rounded-xl bg-neutral-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-neutral-800"
              >
                Hiển thị {filteredRooms.length} chỗ ở
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
