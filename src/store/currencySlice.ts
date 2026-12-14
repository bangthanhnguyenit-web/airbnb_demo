import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { STORAGE_KEYS } from '../constants/apiConfig';

export type CurrencyCode = 'USD' | 'VND';

const getInitialCurrency = (): CurrencyCode => {
  const saved = localStorage.getItem(STORAGE_KEYS.CURRENCY);
  return saved === 'VND' ? 'VND' : 'USD';
};

interface CurrencyState {
  code: CurrencyCode;
}

const initialState: CurrencyState = {
  code: getInitialCurrency(),
};

const currencySlice = createSlice({
  name: 'currency',
  initialState,
  reducers: {
    setCurrency(state, action: PayloadAction<CurrencyCode>) {
      state.code = action.payload;
      localStorage.setItem(STORAGE_KEYS.CURRENCY, action.payload);
    },
  },
});

export const { setCurrency } = currencySlice.actions;
export default currencySlice.reducer;

