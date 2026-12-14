import { Heart, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { useAppDispatch } from '../../hooks/useAppDispatch';
import { useAppSelector } from '../../hooks/useAppSelector';
import { toggleWishlist } from '../../store/wishlistSlice';
import type { RoomItem } from '../../types/room';
import { formatPrice } from '../../utils/format';
import { ImageWithFallback } from '../common/ImageWithFallback';

interface RoomCardProps {
  room: RoomItem;
  locationName?: string;
  compact?: boolean;
  nights?: number;
}

export function RoomCard({ room, locationName, compact = false, nights = 1 }: RoomCardProps) {
  const dispatch = useAppDispatch();
  const isSaved = useAppSelector((state) => state.wishlist.roomIds.includes(room.id));
  const currency = useAppSelector((state) => state.currency.code);
  const isGuestFavorite = room.hoBoi || room.giaTien >= 45 || room.id % 2 === 0;
  const displayRating = (4.7 + (room.id % 4) * 0.08).toFixed(2).replace('.', ',');

  const handleToggleWishlist = () => {
    dispatch(toggleWishlist(room.id));
    if (isSaved) {
      toast('Đã xóa khỏi danh sách yêu thích');
    } else {
      toast.success('Đã lưu vào danh sách yêu thích');
    }
  };

  const displayNights = nights > 1 ? nights : 1;
  const displayTotal = room.giaTien * displayNights;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[20/19] overflow-hidden rounded-2xl bg-neutral-100">
        <Link to={`/room/${room.id}`} className="block h-full w-full">
          <ImageWithFallback
            src={room.hinhAnh}
            alt={room.tenPhong}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        </Link>

        {isGuestFavorite && (
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-xs">
            Được khách yêu thích
          </span>
        )}

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isSaved ? 'Bỏ lưu phòng' : 'Lưu phòng yêu thích'}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full transition hover:scale-110"
        >
          <Heart
            className={`h-5 w-5 drop-shadow-sm ${
              isSaved
                ? 'fill-[#FF385C] text-[#FF385C]'
                : 'fill-black/45 stroke-[2] text-white'
            }`}
          />
        </button>
      </div>

      <Link to={`/room/${room.id}`} className="mt-2.5 flex flex-1 flex-col">
        <h3
          className={`line-clamp-1 font-semibold text-neutral-900 ${
            compact ? 'text-[14px]' : 'text-[15px]'
          }`}
        >
          {room.tenPhong}
        </h3>

        <p className="mt-0.5 line-clamp-1 text-[13px] text-neutral-500">
          {locationName ? `${locationName} · ` : ''}
          {room.khach} khách · {room.phongNgu} phòng ngủ
        </p>

        <div className="mt-1 flex items-center justify-between text-[13px] text-neutral-700">
          <span>
            <strong className="font-semibold text-neutral-950">
              {formatPrice(displayTotal, currency)}
            </strong>{' '}
            {displayNights > 1 ? `cho ${displayNights} đêm` : 'cho 1 đêm'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-neutral-800">
            <Star className="h-3 w-3 fill-neutral-800 text-neutral-800" />
            {displayRating}
          </span>
        </div>
      </Link>
    </article>
  );
}
