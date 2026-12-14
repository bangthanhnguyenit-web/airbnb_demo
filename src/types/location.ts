export interface LocationItem {
  id: number;
  tenViTri: string;
  tinhThanh: string;
  quocGia: string;
  hinhAnh: string;
}

export type LocationPayload = Omit<LocationItem, 'id'> & { id?: number };

