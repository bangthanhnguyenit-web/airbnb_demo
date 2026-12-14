import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { locationApi } from '../apis/locationApi';
import type { LocationItem } from '../types/location';
import { getErrorMessage } from '../utils/format';

interface LocationState {
  locations: LocationItem[];
  loading: boolean;
  error: string | null;
}

const initialState: LocationState = {
  locations: [],
  loading: false,
  error: null,
};

export const fetchAllLocations = createAsyncThunk(
  'location/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await locationApi.getAll();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, 'Không thể tải danh sách vị trí'));
    }
  },
);

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAllLocations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllLocations.fulfilled, (state, action) => {
        state.loading = false;
        state.locations = action.payload;
      })
      .addCase(fetchAllLocations.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || 'Lỗi tải vị trí');
      });
  },
});

export default locationSlice.reducer;

