export interface RoomItem {
  id: number;
  tenPhong: string;
  khach: number;
  phongNgu: number;
  giuong: number;
  phongTam: number;
  moTa: string;
  giaTien: number;
  mayGiat: boolean;
  banLa: boolean;
  tivi: boolean;
  dieuHoa: boolean;
  wifi: boolean;
  bep: boolean;
  doXe: boolean;
  hoBoi: boolean;
  banUi: boolean;
  maViTri: number;
  hinhAnh: string;
}

export type RoomPayload = Omit<RoomItem, 'id'> & { id?: number };

export type AmenityKey =
  | 'wifi'
  | 'dieuHoa'
  | 'bep'
  | 'mayGiat'
  | 'tivi'
  | 'doXe'
  | 'hoBoi'
  | 'banLa'
  | 'banUi';

