import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { roomApi } from '../apis/roomApi';
import type { PaginationParams } from '../types/api';
import type { RoomItem } from '../types/room';
import { getErrorMessage } from '../utils/format';

interface RoomState {
  rooms: RoomItem[];
  selectedRoom: RoomItem | null;
  totalRow: number;
  loading: boolean;
  error: string | null;
}

const initialState: RoomState = {
  rooms: [],
  selectedRoom: null,
  totalRow: 0,
  loading: false,
  error: null,
};

export const fetchPaginatedRooms = createAsyncThunk(
  'room/fetchPaginated',
  async (params: PaginationParams, { rejectWithValue }) => {
    try {
      return await roomApi.getPaginated(params);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải danh sách phòng'));
    }
  },
);

export const fetchRoomsByLocation = createAsyncThunk(
  'room/fetchByLocation',
  async (locationId: number | string, { rejectWithValue }) => {
    try {
      return await roomApi.getByLocation(locationId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải phòng theo vị trí'));
    }
  },
);

export const fetchRoomById = createAsyncThunk(
  'room/fetchById',
  async (roomId: number, { rejectWithValue }) => {
    try {
      return await roomApi.getById(roomId);
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không tìm thấy thông tin phòng'));
    }
  },
);

const roomSlice = createSlice({
  name: 'room',
  initialState,
  reducers: {
    clearSelectedRoom(state) {
      state.selectedRoom = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPaginatedRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPaginatedRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = action.payload.data;
        state.totalRow = action.payload.totalRow;
      })
      .addCase(fetchPaginatedRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Lỗi tải phòng');
      })
      .addCase(fetchRoomsByLocation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoomsByLocation.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = action.payload;
        state.totalRow = action.payload.length;
      })
      .addCase(fetchRoomsByLocation.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Lỗi tải phòng theo vị trí');
      })
      .addCase(fetchRoomById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoomById.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedRoom = action.payload;
      })
      .addCase(fetchRoomById.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Lỗi tải chi tiết phòng');
      });
  },
});

export const { clearSelectedRoom } = roomSlice.actions;
export default roomSlice.reducer;

