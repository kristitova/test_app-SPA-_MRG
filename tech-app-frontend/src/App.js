import './App.css';
import { useExcelUpload } from './hooks/useExcelUpload';
import { MRGData } from './components/MRG';

function App() {
  const { upload, loading, progress, error } = useExcelUpload();

  const handleUpload = async () => {
    // Создаем input для выбора файла
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    
    input.onchange = async (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const result = await upload('/api/upload/excel', file, {
        uploadDate: new Date().toISOString(),
        type: 'mrg-data'
      });
    };
    
    input.click();
  };

  return (
    <div className="layout">
      <div className="layout-inner">
        <button 
          onClick={handleUpload}
          disabled={loading}
          className="load-btn"
        >
          {loading ? `Загрузка... ${progress}%` : 'Выбрать файл Excel'}
        </button>

        {error && (
          <div className="error-message">
            Ошибка: {error}
          </div>
        )}

        <MRGData />
      </div>
    </div>
  );
}

export default App;