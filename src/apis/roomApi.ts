import { axiosClient } from './axiosClient';
import type { ApiResponse, PaginatedContent, PaginationParams } from '../types/api';
import type { RoomItem, RoomPayload } from '../types/room';
import { isPlaceholderText } from '../utils/format';
import { storage } from '../utils/storage';
import { matchesVietnameseKeyword } from '../utils/vietnamese';

const isValidRoom = (room: RoomItem): boolean =>
  !isPlaceholderText(room.tenPhong) && Number(room.giaTien) > 0;

const mergeUniqueRooms = (
  apiRooms: RoomItem[],
  localRooms: RoomItem[],
  includeHidden = false,
): RoomItem[] => {
  const hiddenSet = includeHidden ? new Set<number>() : new Set(storage.getHiddenRoomIds());
  const apiIds = new Set(apiRooms.map((r) => r.id));
  const extraLocal = localRooms.filter((r) => !apiIds.has(r.id));
  const combined = [...extraLocal, ...apiRooms];
  return includeHidden
    ? combined
    : combined.filter((r) => !hiddenSet.has(r.id) && isValidRoom(r));
};

export const roomApi = {
  async getAll(includeHidden = false): Promise<RoomItem[]> {
    const { data } = await axiosClient.get<ApiResponse<RoomItem[]>>('/api/phong-thue');
    return mergeUniqueRooms(data.content || [], storage.getLocalHostRooms(), includeHidden);
  },

  async getByLocation(maViTri: number | string): Promise<RoomItem[]> {
    const { data } = await axiosClient.get<ApiResponse<RoomItem[]>>(
      '/api/phong-thue/lay-phong-theo-vi-tri',
      { params: { maViTri } },
    );
    const localForLocation = storage
      .getLocalHostRooms()
      .filter((r) => String(r.maViTri) === String(maViTri));
    return mergeUniqueRooms(data.content || [], localForLocation);
  },

  async getPaginated(
    params: PaginationParams & { includeHidden?: boolean },
  ): Promise<PaginatedContent<RoomItem>> {
    const { includeHidden = false, ...apiParams } = params;
    const { data } = await axiosClient.get<ApiResponse<PaginatedContent<RoomItem>>>(
      '/api/phong-thue/phan-trang-tim-kiem',
      { params: apiParams },
    );
    const localRooms = storage.getLocalHostRooms().filter((r) =>
      apiParams.keyword ? matchesVietnameseKeyword(r.tenPhong, apiParams.keyword) : true,
    );
    const merged = mergeUniqueRooms(
      data.content.data || [],
      (apiParams.pageIndex || 1) === 1 ? localRooms : [],
      includeHidden,
    );
    return {
      ...data.content,
      data: merged,
      totalRow:
        (data.content.totalRow || 0) +
        ((apiParams.pageIndex || 1) === 1 ? localRooms.length : 0),
    };
  },

  async getById(id: number): Promise<RoomItem> {
    const localMatch = storage.getLocalHostRooms().find((r) => r.id === id);
    if (localMatch) return localMatch;
    const { data } = await axiosClient.get<ApiResponse<RoomItem>>(`/api/phong-thue/${id}`);
    return data.content;
  },

  async create(payload: RoomPayload): Promise<RoomItem> {
    const { data } = await axiosClient.post<ApiResponse<RoomItem>>('/api/phong-thue', payload);
    return data.content;
  },

  async update(id: number, payload: RoomPayload): Promise<RoomItem> {
    const { data } = await axiosClient.put<ApiResponse<RoomItem>>(
      `/api/phong-thue/${id}`,
      payload,
    );
    return data.content;
  },

  async remove(id: number): Promise<void> {
    if (storage.getLocalHostRooms().some((r) => r.id === id)) {
      storage.deleteLocalHostRoom(id);
      return;
    }
    await axiosClient.delete(`/api/phong-thue/${id}`);
  },

  async uploadImage(maPhong: number, file: File): Promise<RoomItem> {
    const formData = new FormData();
    formData.append('formFile', file);
    const { data } = await axiosClient.post<ApiResponse<RoomItem>>(
      '/api/phong-thue/upload-hinh-phong',
      formData,
      { params: { maPhong } },
    );
    return data.content;
  },
};
