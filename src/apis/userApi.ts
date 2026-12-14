import { axiosClient } from './axiosClient';
import type { ApiResponse, PaginatedContent, PaginationParams } from '../types/api';
import type { CreateUserPayload, UpdateUserPayload, User } from '../types/user';

const CACHE_TTL_MS = 60_000;
let cachedUsers: User[] | null = null;
let cacheUpdatedAt = 0;

const invalidateUsersCache = () => {
  cachedUsers = null;
  cacheUpdatedAt = 0;
};

export const userApi = {
  async getAll(): Promise<User[]> {
    const { data } = await axiosClient.get<ApiResponse<User[]>>('/api/users');
    cachedUsers = data.content;
    cacheUpdatedAt = Date.now();
    return data.content;
  },

  async getAllCached(forceRefresh = false): Promise<User[]> {
    const isValid =
      !forceRefresh && cachedUsers !== null && Date.now() - cacheUpdatedAt < CACHE_TTL_MS;
    if (isValid && cachedUsers) {
      return cachedUsers;
    }
    return this.getAll();
  },

  async getPaginated(params: PaginationParams): Promise<PaginatedContent<User>> {
    const { data } = await axiosClient.get<ApiResponse<PaginatedContent<User>>>(
      '/api/users/phan-trang-tim-kiem',
      { params },
    );
    return data.content;
  },

  async getById(id: number): Promise<User> {
    const { data } = await axiosClient.get<ApiResponse<User>>(`/api/users/${id}`);
    return data.content;
  },

  async searchByName(tenNguoiDung: string): Promise<User[]> {
    const { data } = await axiosClient.get<ApiResponse<User[]>>(
      `/api/users/search/${encodeURIComponent(tenNguoiDung)}`,
    );
    return data.content;
  },

  async create(payload: CreateUserPayload): Promise<User> {
    const { data } = await axiosClient.post<ApiResponse<User>>('/api/users', payload);
    invalidateUsersCache();
    return data.content;
  },

  async update(id: number, payload: UpdateUserPayload): Promise<User> {
    const { data } = await axiosClient.put<ApiResponse<User>>(`/api/users/${id}`, payload);
    invalidateUsersCache();
    return data.content;
  },

  async remove(id: number): Promise<void> {
    await axiosClient.delete('/api/users', { params: { id } });
    invalidateUsersCache();
  },

  async uploadAvatar(file: File): Promise<User> {
    const formData = new FormData();
    formData.append('formFile', file);
    const { data } = await axiosClient.post<ApiResponse<User>>(
      '/api/users/upload-avatar',
      formData,
    );
    invalidateUsersCache();
    return data.content;
  },
};
