import { axiosClient } from './axiosClient';
import type { ApiResponse } from '../types/api';
import type { CommentItem, CommentPayload } from '../types/comment';

export const commentApi = {
  async getAll(): Promise<CommentItem[]> {
    const { data } = await axiosClient.get<ApiResponse<CommentItem[]>>('/api/binh-luan');
    return data.content;
  },

  async getByRoom(maPhong: number): Promise<CommentItem[]> {
    const { data } = await axiosClient.get<ApiResponse<CommentItem[]>>(
      `/api/binh-luan/lay-binh-luan-theo-phong/${maPhong}`,
    );
    return data.content;
  },

  async create(payload: CommentPayload): Promise<CommentItem> {
    const { data } = await axiosClient.post<ApiResponse<CommentItem>>('/api/binh-luan', payload);
    return data.content;
  },

  async update(id: number, payload: CommentPayload): Promise<CommentItem> {
    const { data } = await axiosClient.put<ApiResponse<CommentItem>>(
      `/api/binh-luan/${id}`,
      payload,
    );
    return data.content;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete(`/api/binh-luan/${id}`);
  },
};

