import { useEffect, useState } from 'react';
import { Heart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { roomApi } from '../apis/roomApi';
import { EmptyState } from '../components/common/EmptyState';
import { RoomGridSkeleton } from '../components/common/LoadingSkeleton';
import { RoomCard } from '../components/room/RoomCard';
import { ROUTES } from '../constants/routes';
import { useAppDispatch } from '../hooks/useAppDispatch';
import { useAppSelector } from '../hooks/useAppSelector';
import { clearWishlist } from '../store/wishlistSlice';
import type { RoomItem } from '../types/room';

export function WishlistPage() {
  const dispatch = useAppDispatch();
  const roomIds = useAppSelector((state) => state.wishlist.roomIds);
  const locations = useAppSelector((state) => state.location.locations);

  const [savedRooms, setSavedRooms] = useState<RoomItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (roomIds.length === 0) {
      setSavedRooms([]);
      return;
    }

    let active = true;
    const loadSavedRooms = async () => {
      setLoading(true);
      try {
        const results = await Promise.allSettled(roomIds.map((id) => roomApi.getById(id)));
        if (!active) return;
        const validRooms = results
          .filter((r): r is PromiseFulfilledResult<RoomItem> => r.status === 'fulfilled')
          .map((r) => r.value);
        setSavedRooms(validRooms);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadSavedRooms();
    return () => {
      active = false;
    };
  }, [roomIds]);

  const locationMap = new Map(locations.map((loc) => [loc.id, `${loc.tenViTri}, ${loc.tinhThanh}`]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 sm:text-3xl">
            Danh sách yêu thích
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Bạn đang lưu {roomIds.length} chỗ ở cho chuyến đi sắp tới
          </p>
        </div>

        {roomIds.length > 0 && (
          <button
            type="button"
            onClick={() => dispatch(clearWishlist())}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            <Trash2 className="h-4 w-4 text-rose-600" />
            Xóa tất cả
          </button>
        )}
      </div>

      {loading ? (
        <RoomGridSkeleton count={4} />
      ) : savedRooms.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-10 w-10 text-rose-400" />}
          title="Chưa có phòng nào được lưu"
          description="Nhấn vào biểu tượng trái tim trên bất kỳ chỗ ở nào để lưu lại xem sau."
          action={
            <Link
              to={ROUTES.ROOMS}
              className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Khám phá chỗ ở ngay
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {savedRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              locationName={locationMap.get(room.maViTri)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

