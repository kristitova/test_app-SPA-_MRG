import axios from 'axios';
import React, { useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { uploadFile, resetUpload, clearError } from '../store/uploadSlice';
import { 
  selectUploadProgress, 
  selectUploadLoading, 
  selectUploadError, 
  selectCurrentUpload, 
  selectCompletedUploads 
} from '../store/uploadSlice';

const API_BASE_URL = 'http://localhost:3600';

export const UploadExcelFile = ({ endpoint = '/api/upload/excel', options = {}, onSuccess, accept = '.xlsx,.xls,.csv' }) => {
  const dispatch = useDispatch();
  const progress = useSelector(selectUploadProgress);
  const loading = useSelector(selectUploadLoading);
  const error = useSelector(selectUploadError);
  const currentUpload = useSelector(selectCurrentUpload);
  const completedUploads = useSelector(selectCompletedUploads);
  
  const [file, setFile] = useState(null);
  const [additionalData, setAdditionalData] = useState({});

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Проверка размера файла
      if (selectedFile.size > 10 * 1024 * 1024) {
        alert('Размер файла превышает 10MB');
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleInputChange = (e) => {
    setAdditionalData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleUpload = useCallback(async () => {
    if (!file) {
      alert('Пожалуйста, выберите файл');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('excelFile', file);
      
      if (Object.keys(additionalData).length > 0) {
        formData.append('metadata', JSON.stringify(additionalData));
      }

      if (options.additionalData) {
        Object.keys(options.additionalData).forEach(key => {
          formData.append(key, options.additionalData[key]);
        });
      }

      const result = await dispatch(uploadFile({
        endpoint,
        formData,
        onProgress: (percent) => {
          options.onProgress?.(percent);
        }
      })).unwrap();

      onSuccess?.(result);
      
      return {
        success: true,
        data: result,
        file: file.name
      };


    } catch (error) {
      console.error('Ошибка загрузки:', error);
      return {
        success: false,
        error: error.message || 'Произошла ошибка при загрузке файла'
      };
    }
  }, [dispatch, endpoint, file, additionalData, options, onSuccess]);

  const triggerFileInput = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = handleFileChange;
    input.click();
  };

  const handleReset = () => {
    dispatch(resetUpload());
    setFile(null);
    setAdditionalData({});
  };

  const handleClearError = () => {
    dispatch(clearError());
  };

}