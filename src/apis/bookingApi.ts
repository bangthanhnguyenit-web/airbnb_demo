import { axiosClient } from './axiosClient';
import type { ApiResponse } from '../types/api';
import type { BookingItem, BookingPayload } from '../types/booking';

export const bookingApi = {
  async getAll(): Promise<BookingItem[]> {
    const { data } = await axiosClient.get<ApiResponse<BookingItem[]>>('/api/dat-phong');
    return data.content;
  },

  async getById(id: number): Promise<BookingItem> {
    const { data } = await axiosClient.get<ApiResponse<BookingItem>>(`/api/dat-phong/${id}`);
    return data.content;
  },

  async getByUser(maNguoiDung: number): Promise<BookingItem[]> {
    const { data } = await axiosClient.get<ApiResponse<BookingItem[]>>(
      `/api/dat-phong/lay-theo-nguoi-dung/${maNguoiDung}`,
    );
    return data.content;
  },

  async create(payload: BookingPayload): Promise<BookingItem> {
    const { data } = await axiosClient.post<ApiResponse<BookingItem>>('/api/dat-phong', payload);
    return data.content;
  },

  async update(id: number, payload: BookingPayload): Promise<BookingItem> {
    const { data } = await axiosClient.put<ApiResponse<BookingItem>>(
      `/api/dat-phong/${id}`,
      payload,
    );
    return data.content;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/api/dat-phong/${id}`);
  },
};

