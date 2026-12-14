import { axiosClient } from './axiosClient';
import type { ApiResponse } from '../types/api';
import type { AuthResponseContent, LoginPayload, RegisterPayload } from '../types/auth';
import type { User } from '../types/user';

export const authApi = {
  async signIn(payload: LoginPayload): Promise<AuthResponseContent> {
    const { data } = await axiosClient.post<ApiResponse<AuthResponseContent>>(
      '/api/auth/signin',
      payload,
    );
    return data.content;
  },

  async signUp(payload: RegisterPayload): Promise<User> {
    const { data } = await axiosClient.post<ApiResponse<User>>(
      '/api/auth/signup',
      payload,
    );
    return data.content;
  },
};

