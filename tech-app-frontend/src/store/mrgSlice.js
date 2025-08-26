import { createSlice } from '@reduxjs/toolkit';

const mrgSlice = createSlice({
  name: 'mrg',
  initialState: {
    data: [], // Данные для таблицы
    loading: false,
    error: null,
    filters: {},
    sort: {
      field: null,
      direction: 'asc'
    }
  },
  reducers: {
    setMRGData: (state, action) => {
      state.data = action.payload;
    },
    
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setFilters: (state, action) => {
      state.filters = action.payload;
    },
    setSort: (state, action) => {
      state.sort = action.payload;
    }
  }
});

export const {
  setMRGData,
  setLoading,
  setError,
  clearError,
  setFilters,
  setSort
} = mrgSlice.actions;

// Селекторы
export const selectMRGData = (state) => state.mrg.data;
export const selectMRGLoading = (state) => state.mrg.loading;
export const selectMRGError = (state) => state.mrg.error;
export const selectMRGFilters = (state) => state.mrg.filters;
export const selectMRGSort = (state) => state.mrg.sort;

export default mrgSlice.reducer;