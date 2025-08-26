export const syncMiddleware = store => next => action => {
  const result = next(action);
  
  // Если это успешная загрузка файла и есть данные
  if (action.type === 'upload/excel/fulfilled' && action.payload) {
    // Диспатчим действие для сохранения данных в MRG slice
    store.dispatch({
      type: 'mrg/setMRGData',
      payload: action.payload.dataSample
    });
  }
  
  return result;
};