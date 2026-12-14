import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { storage } from '../utils/storage';

interface WishlistState {
  roomIds: number[];
}

const initialState: WishlistState = {
  roomIds: storage.getWishlistIds(),
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    toggleWishlist(state, action: PayloadAction<number>) {
      const id = action.payload;
      if (state.roomIds.includes(id)) {
        state.roomIds = state.roomIds.filter((item) => item !== id);
      } else {
        state.roomIds.push(id);
      }
      storage.setWishlistIds(state.roomIds);
    },
    clearWishlist(state) {
      state.roomIds = [];
      storage.setWishlistIds([]);
    },
  },
});

export const { toggleWishlist, clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;

