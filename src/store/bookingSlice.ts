import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { bookingApi } from '../apis/bookingApi';
import type { BookingItem } from '../types/booking';
import { getErrorMessage } from '../utils/format';

interface BookingState {
  userBookings: BookingItem[];
  allBookings: BookingItem[];
  loading: boolean;
  error: string | null;
}

const initialState: BookingState = {
  userBookings: [],
  allBookings: [],
  loading: false,
  error: null,
};

export const fetchUserBookings = createAsyncThunk(
  'booking/fetchByUser',
  async (userId: number, { rejectWithValue }) => {
    try {
      return await bookingApi.getByUser(userId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải lịch sử đặt phòng'));
    }
  },
);

export const fetchAllBookings = createAsyncThunk(
  'booking/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await bookingApi.getAll();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải danh sách đặt phòng'));
    }
  },
);

const bookingSlice = createSlice({
  name: 'booking',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.userBookings = action.payload;
      })
      .addCase(fetchUserBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Lỗi tải đặt phòng');
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.allBookings = action.payload;
      });
  },
});

export default bookingSlice.reducer;

