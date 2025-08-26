import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';


const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3600';

export const uploadFile = createAsyncThunk(
  'upload/excel',
  async ({ endpoint, formData, onProgress }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}${endpoint}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress?.(percent);
        },
      });
      
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const uploadSlice = createSlice({
  name: 'upload',
  initialState: {
    loading: false,
    error: null,
    progress: 0,
  },
  reducers: {
    setUploadProgress: (state, action) => {
      state.progress = action.payload;
    },
    resetUpload: (state) => {
      state.loading = false;
      state.progress = 0;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(uploadFile.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.progress = 0;
      })
      .addCase(uploadFile.fulfilled, (state) => {
        state.loading = false;
        state.progress = 100;
      })
      .addCase(uploadFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setUploadProgress,
  resetUpload,
  clearError,
} = uploadSlice.actions;

export const selectUploadProgress = (state) => state.upload.progress;
export const selectUploadLoading = (state) => state.upload.loading;
export const selectUploadError = (state) => state.upload.error;

export default uploadSlice.reducer;