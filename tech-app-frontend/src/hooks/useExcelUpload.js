import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { uploadFile } from '../store/uploadSlice';

export const useExcelUpload = () => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const upload = async (endpoint, file, additionalData = {}) => {
    setLoading(true);
    setProgress(0);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('excelFile', file);
      
      if (Object.keys(additionalData).length > 0) {
        formData.append('metadata', JSON.stringify(additionalData));
      }

      const result = await dispatch(uploadFile({
        endpoint,
        formData,
        onProgress: (percent) => {
          setProgress(percent);
        }
      })).unwrap();

      setResult(result);
      return {
        success: true,
        data: result,
        file: file.name
      };

    } catch (error) {
      const errorMessage = error.message || 'Произошла ошибка при загрузке файла';
      setError(errorMessage);
      const errorResult = {
        success: false,
        error: errorMessage
      };
      setResult(errorResult);
      return errorResult;
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setLoading(false);
    setProgress(0);
    setError(null);
    setResult(null);
  };

  return {
    upload,
    loading,
    progress,
    error,
    result,
    reset
  };
};