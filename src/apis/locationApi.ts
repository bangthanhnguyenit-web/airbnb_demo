import { axiosClient } from './axiosClient';
import type { ApiResponse, PaginatedContent, PaginationParams } from '../types/api';
import type { LocationItem, LocationPayload } from '../types/location';
import { isPlaceholderText } from '../utils/format';

const isValidLocation = (loc: LocationItem): boolean =>
  !isPlaceholderText(loc.tenViTri) && !isPlaceholderText(loc.tinhThanh);

export const locationApi = {
  async getAll(): Promise<LocationItem[]> {
    const { data } = await axiosClient.get<ApiResponse<LocationItem[]>>('/api/vi-tri');
    return (data.content || [])
      .filter(isValidLocation)
      .map((loc) => ({
        ...loc,
        quocGia: isPlaceholderText(loc.quocGia) ? '' : loc.quocGia.trim(),
      }));
  },

  async getPaginated(params: PaginationParams): Promise<PaginatedContent<LocationItem>> {
    const { data } = await axiosClient.get<ApiResponse<PaginatedContent<LocationItem>>>(
      '/api/vi-tri/phan-trang-tim-kiem',
      { params },
    );
    return data.content;
  },

  async getById(id: number): Promise<LocationItem> {
    const { data } = await axiosClient.get<ApiResponse<LocationItem>>(`/api/vi-tri/${id}`);
    return data.content;
  },

  async create(payload: LocationPayload): Promise<LocationItem> {
    const { data } = await axiosClient.post<ApiResponse<LocationItem>>('/api/vi-tri', payload);
    return data.content;
  },

  async update(id: number, payload: LocationPayload): Promise<LocationItem> {
    const { data } = await axiosClient.put<ApiResponse<LocationItem>>(
      `/api/vi-tri/${id}`,
      payload,
    );
    return data.content;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/api/vi-tri/${id}`);
  },

  async uploadImage(maViTri: number, file: File): Promise<LocationItem> {
    const formData = new FormData();
    formData.append('formFile', file);
    const { data } = await axiosClient.post<ApiResponse<LocationItem>>(
      '/api/vi-tri/upload-hinh-vitri',
      formData,
      { params: { maViTri } },
    );
    return data.content;
  },
};

