import {
  AirVent,
  Car,
  Flame,
  Shirt,
  Tv,
  UtensilsCrossed,
  Waves,
  Wifi,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react';
import type { AmenityKey, RoomItem } from '../types/room';

export interface AmenityMeta {
  key: AmenityKey;
  label: string;
  icon: LucideIcon;
}

export const AMENITIES_META: AmenityMeta[] = [
  { key: 'wifi', label: 'Wi-Fi tốc độ cao', icon: Wifi },
  { key: 'dieuHoa', label: 'Điều hòa nhiệt độ', icon: AirVent },
  { key: 'bep', label: 'Bếp đầy đủ dụng cụ', icon: UtensilsCrossed },
  { key: 'mayGiat', label: 'Máy giặt', icon: WashingMachine },
  { key: 'tivi', label: 'Smart TV', icon: Tv },
  { key: 'doXe', label: 'Chỗ đỗ xe miễn phí', icon: Car },
  { key: 'hoBoi', label: 'Hồ bơi', icon: Waves },
  { key: 'banLa', label: 'Bàn là', icon: Flame },
  { key: 'banUi', label: 'Bàn ủi hơi nước', icon: Shirt },
];

export function getRoomAmenities(room: RoomItem): AmenityMeta[] {
  return AMENITIES_META.filter((item) => Boolean(room[item.key]));
}

