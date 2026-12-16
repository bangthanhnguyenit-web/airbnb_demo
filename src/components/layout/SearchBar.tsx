import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import dayjs from 'dayjs';
import { Compass, MapPin, Minus, Plus, Search, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { useAppSelector } from '../../hooks/useAppSelector';
import { formatLocationSubtitle, formatShortDateVi } from '../../utils/format';
import { matchesVietnameseKeyword } from '../../utils/vietnamese';

type ActivePanel = 'location' | 'dates' | 'guests' | null;

export function SearchBar() {
  const navigate = useNavigate();
  const locations = useAppSelector((state) => state.location.locations);

  const [locationQuery, setLocationQuery] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState<number | null>(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(1);
  const [childrenCount, setChildrenCount] = useState(0);
  const [infants, setInfants] = useState(0);

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const containerRef = useRef<HTMLFormElement>(null);
  const today = dayjs().format('YYYY-MM-DD');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setActivePanel(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredLocations = useMemo(() => {
    if (!locationQuery.trim()) return locations.slice(0, 8);
    return locations.filter(
      (loc) =>
        matchesVietnameseKeyword(loc.tenViTri, locationQuery) ||
        matchesVietnameseKeyword(loc.tinhThanh, locationQuery) ||
        matchesVietnameseKeyword(loc.quocGia, locationQuery),
    );
  }, [locations, locationQuery]);

  const totalGuests = adults + childrenCount;

  const dateLabel = useMemo(() => {
    if (checkIn && checkOut) {
      return `${formatShortDateVi(checkIn)} – ${formatShortDateVi(checkOut)}`;
    }
    if (checkIn) {
      return `Từ ${formatShortDateVi(checkIn)}`;
    }
    return 'Thêm ngày';
  }, [checkIn, checkOut]);

  const guestLabel = useMemo(() => {
    if (totalGuests <= 1 && infants === 0 && activePanel !== 'guests') {
      return 'Thêm khách';
    }
    const base = `${totalGuests} khách`;
    return infants > 0 ? `${base}, ${infants} em bé` : base;
  }, [totalGuests, infants, activePanel]);

  const executeSearch = (e?: FormEvent) => {
    e?.preventDefault();
    setActivePanel(null);
    setMobileModalOpen(false);

    const searchParams = new URLSearchParams();
    if (checkIn) searchParams.set('checkIn', checkIn);
    if (checkOut) searchParams.set('checkOut', checkOut);
    if (totalGuests > 1) searchParams.set('guests', String(totalGuests));

    if (selectedLocationId) {
      const qs = searchParams.toString();
      navigate(`${ROUTES.ROOMS}/${selectedLocationId}${qs ? `?${qs}` : ''}`);
      return;
    }

    if (locationQuery.trim()) {
      searchParams.set('keyword', locationQuery.trim());
    }
    const qs = searchParams.toString();
    navigate(`${ROUTES.ROOMS}${qs ? `?${qs}` : ''}`);
  };

  return (
    <>
      {/* Mobile Compact Search Trigger */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setMobileModalOpen(true)}
          className="flex w-full items-center gap-3 rounded-full border border-neutral-200 bg-white px-4 py-2.5 text-left airbnb-shadow"
        >
          <Search className="h-4 w-4 shrink-0 text-[#FF385C]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-neutral-900">
              {locationQuery || 'Bạn muốn đi đâu?'}
            </p>
            <p className="truncate text-xs text-neutral-500">
              {dateLabel} · {guestLabel}
            </p>
          </div>
        </button>
      </div>

      {/* Desktop Pill SearchBar */}
      <form
        ref={containerRef}
        onSubmit={executeSearch}
        className="relative mx-auto hidden max-w-[850px] items-center rounded-full border border-neutral-200/90 bg-white p-1.5 airbnb-shadow md:flex"
      >
        {/* Địa điểm */}
        <div
          onClick={() => setActivePanel('location')}
          className={`relative flex-[1.3] cursor-pointer rounded-full px-6 py-2 transition ${
            activePanel === 'location' ? 'bg-neutral-100' : 'hover:bg-neutral-100/70'
          }`}
        >
          <label className="block cursor-pointer text-[12px] font-bold text-neutral-900">
            Địa điểm
          </label>
          <input
            type="text"
            value={locationQuery}
            onFocus={() => setActivePanel('location')}
            onChange={(e) => {
              setLocationQuery(e.target.value);
              setSelectedLocationId(null);
              setActivePanel('location');
            }}
            placeholder="Tìm kiếm điểm đến"
            className="w-full bg-transparent text-[13px] text-neutral-800 placeholder:text-neutral-500 focus:outline-none"
          />

          {activePanel === 'location' && (
            <div className="absolute left-0 top-full z-40 mt-3 max-h-96 w-88 overflow-y-auto rounded-3xl border border-neutral-200 bg-white p-3 shadow-2xl">
              <button
                type="button"
                onClick={(ev) => {
                  ev.stopPropagation();
                  setSelectedLocationId(null);
                  setLocationQuery('');
                  setActivePanel('dates');
                }}
                className="mb-1 flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-neutral-100"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-[#FF385C]">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-neutral-900">Khám phá lân cận</p>
                  <p className="text-xs text-neutral-500">Xem tất cả chỗ ở đang có sẵn</p>
                </div>
              </button>

              <div className="px-3 py-1.5 text-xs font-bold text-neutral-500">
                Điểm đến nổi bật
              </div>
              {filteredLocations.length === 0 ? (
                <div className="px-3 py-4 text-sm text-neutral-500">
                  Không tìm thấy địa điểm phù hợp
                </div>
              ) : (
                filteredLocations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setSelectedLocationId(loc.id);
                      setLocationQuery(`${loc.tenViTri}, ${loc.tinhThanh}`);
                      setActivePanel('dates');
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition hover:bg-neutral-100"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100">
                      {loc.hinhAnh ? (
                        <img
                          src={loc.hinhAnh}
                          alt={loc.tenViTri}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <MapPin className="h-4 w-4 text-neutral-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-neutral-900">
                        {loc.tenViTri}
                      </p>
                      <p className="truncate text-xs text-neutral-500">
                        {formatLocationSubtitle(loc.tinhThanh, loc.quocGia)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-neutral-200" />

        {/* Thời gian */}
        <div className="relative flex-1">
          <button
            type="button"
            onClick={() => setActivePanel((prev) => (prev === 'dates' ? null : 'dates'))}
            className={`w-full rounded-full px-6 py-2 text-left transition ${
              activePanel === 'dates' ? 'bg-neutral-100' : 'hover:bg-neutral-100/70'
            }`}
          >
            <span className="block text-[12px] font-bold text-neutral-900">Thời gian</span>
            <span
              className={`block truncate text-[13px] ${
                checkIn || checkOut ? 'font-medium text-neutral-900' : 'text-neutral-500'
              }`}
            >
              {dateLabel}
            </span>
          </button>

          {activePanel === 'dates' && (
            <div className="absolute left-1/2 top-full z-40 mt-3 w-80 -translate-x-1/2 rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl">
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Ngày nhận phòng
                  </label>
                  <input
                    type="date"
                    min={today}
                    value={checkIn}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCheckIn(val);
                      if (checkOut && !dayjs(checkOut).isAfter(dayjs(val))) {
                        setCheckOut(dayjs(val).add(1, 'day').format('YYYY-MM-DD'));
                      }
                    }}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-neutral-700">
                    Ngày trả phòng
                  </label>
                  <input
                    type="date"
                    min={checkIn ? dayjs(checkIn).add(1, 'day').format('YYYY-MM-DD') : today}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckIn('');
                      setCheckOut('');
                    }}
                    className="text-xs font-semibold text-neutral-500 underline hover:text-neutral-900"
                  >
                    Xóa ngày
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePanel('guests')}
                    className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Tiếp theo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-neutral-200" />

        {/* Khách + Search Circle Button */}
        <div
          className={`relative flex flex-1 items-center justify-between gap-2 rounded-full py-1 pl-6 pr-1.5 transition ${
            activePanel === 'guests' ? 'bg-neutral-100' : 'hover:bg-neutral-100/70'
          }`}
        >
          <button
            type="button"
            onClick={() => setActivePanel((prev) => (prev === 'guests' ? null : 'guests'))}
            className="flex-1 text-left"
          >
            <span className="block text-[12px] font-bold text-neutral-900">Khách</span>
            <span
              className={`block truncate text-[13px] ${
                totalGuests > 1 || infants > 0 ? 'font-medium text-neutral-900' : 'text-neutral-500'
              }`}
            >
              {guestLabel}
            </span>
          </button>

          {activePanel === 'guests' && (
            <div className="absolute right-0 top-full z-40 mt-3 w-80 space-y-4 rounded-3xl border border-neutral-200 bg-white p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Người lớn</p>
                  <p className="text-xs text-neutral-500">Từ 13 tuổi trở lên</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={adults <= 1}
                    onClick={() => setAdults((v) => Math.max(1, v - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{adults}</span>
                  <button
                    type="button"
                    disabled={totalGuests >= 16}
                    onClick={() => setAdults((v) => v + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Trẻ em</p>
                  <p className="text-xs text-neutral-500">Độ tuổi 2 – 12</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={childrenCount <= 0}
                    onClick={() => setChildrenCount((v) => Math.max(0, v - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{childrenCount}</span>
                  <button
                    type="button"
                    disabled={totalGuests >= 16}
                    onClick={() => setChildrenCount((v) => v + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Em bé</p>
                  <p className="text-xs text-neutral-500">Dưới 2 tuổi</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={infants <= 0}
                    onClick={() => setInfants((v) => Math.max(0, v - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{infants}</span>
                  <button
                    type="button"
                    disabled={infants >= 5}
                    onClick={() => setInfants((v) => v + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 hover:border-neutral-900 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FF385C] text-white shadow-sm transition hover:bg-[#E31C5F]"
          >
            <Search className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </form>

      {/* Mobile Full-Screen Search Drawer */}
      {mobileModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex flex-col bg-neutral-100 p-4 md:hidden">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setMobileModalOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 bg-white"
              aria-label="Đóng tìm kiếm"
            >
              <X className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-neutral-900">Tìm kiếm chỗ ở</span>
            <span className="w-9" />
          </div>

          <form onSubmit={executeSearch} className="flex flex-1 flex-col gap-4 overflow-y-auto">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <label className="mb-2 block text-sm font-bold text-neutral-900">
                Bạn muốn đi đâu?
              </label>
              <input
                type="text"
                value={locationQuery}
                onChange={(e) => {
                  setLocationQuery(e.target.value);
                  setSelectedLocationId(null);
                }}
                placeholder="Tìm kiếm điểm đến"
                className="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm"
              />
              <div className="mt-3 max-h-40 space-y-1 overflow-y-auto">
                {filteredLocations.slice(0, 5).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setSelectedLocationId(loc.id);
                      setLocationQuery(`${loc.tenViTri}, ${loc.tinhThanh}`);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm ${
                      selectedLocationId === loc.id ? 'bg-rose-50 font-semibold text-[#FF385C]' : ''
                    }`}
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-neutral-400" />
                    <span className="truncate">
                      {loc.tenViTri}, {loc.tinhThanh}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="mb-3 text-sm font-bold text-neutral-900">Khi nào bạn đi?</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-neutral-500">Nhận phòng</label>
                  <input
                    type="date"
                    min={today}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-2.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-neutral-500">Trả phòng</label>
                  <input
                    type="date"
                    min={checkIn || today}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-neutral-300 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-neutral-900">Số lượng khách</p>
                  <p className="text-xs text-neutral-500">Người lớn & trẻ em</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={adults <= 1}
                    onClick={() => setAdults((v) => Math.max(1, v - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-sm font-bold">{totalGuests}</span>
                  <button
                    type="button"
                    disabled={totalGuests >= 16}
                    onClick={() => setAdults((v) => v + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF385C] py-3.5 text-sm font-bold text-white"
            >
              <Search className="h-4 w-4" /> Tìm kiếm
            </button>
          </form>
        </div>,
          document.body,
        )}
    </>
  );
}
