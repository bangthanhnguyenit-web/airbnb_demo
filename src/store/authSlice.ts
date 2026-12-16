import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { authApi } from '../apis/authApi';
import { userApi } from '../apis/userApi';
import type { LoginPayload, RegisterPayload } from '../types/auth';
import type { User } from '../types/user';
import { getErrorMessage } from '../utils/format';
import { storage } from '../utils/storage';

interface AuthState {
  user: User | null;
  token: string;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: storage.getUser(),
  token: storage.getAccessToken(),
  loading: false,
  error: null,
};

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const content = await authApi.signIn(payload);
      storage.setUser(content.user);
      storage.setAccessToken(content.token);
      return content;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Đăng nhập thất bại'));
    }
  },
);

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload: RegisterPayload, { rejectWithValue }) => {
    try {
      return await authApi.signUp(payload);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Đăng ký thất bại'));
    }
  },
);

export const refreshUserProfile = createAsyncThunk(
  'auth/refreshUserProfile',
  async (userId: number, { rejectWithValue }) => {
    try {
      const user = await userApi.getById(userId);
      storage.setUser(user);
      return user;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải thông tin tài khoản'));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = '';
      state.error = null;
      storage.clearAuth();
    },
    updateStoredUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      storage.setUser(action.payload);
    },
    setAuthSession(state, action: PayloadAction<{ user: User; token: string }>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
      storage.setUser(action.payload.user);
      storage.setAccessToken(action.payload.token);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Đăng nhập thất bại');
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Đăng ký thất bại');
      })
      .addCase(refreshUserProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { logout, updateStoredUser, setAuthSession, clearAuthError } = authSlice.actions;
export default authSlice.reducer;

