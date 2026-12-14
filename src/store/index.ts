import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import bookingReducer from './bookingSlice';
import currencyReducer from './currencySlice';
import locationReducer from './locationSlice';
import roomReducer from './roomSlice';
import wishlistReducer from './wishlistSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    location: locationReducer,
    room: roomReducer,
    booking: bookingReducer,
    currency: currencyReducer,
    wishlist: wishlistReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

