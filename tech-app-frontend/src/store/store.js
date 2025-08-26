import { configureStore } from '@reduxjs/toolkit';
import mrgReducer  from './mrgSlice';
import uploadReducer from './uploadSlice';
import { syncMiddleware } from './syncMiddleware';

export const store = configureStore({
  reducer: {
    upload: uploadReducer,
    mrg: mrgReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(syncMiddleware),
});

export default store;