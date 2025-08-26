import React, { useState, useEffect } from "react";
import "./MRG.css";
import { useSelector } from "react-redux";        
import { selectMRGData, selectMRGLoading, selectMRGError  } from "../../store/mrgSlice";

export const MRGData = () => {

    const data = useSelector(selectMRGData);
    const loading = useSelector(selectMRGLoading);
    const error = useSelector(selectMRGError);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [filteredData, setFilteredData] = useState(data);

  // Инициализация данных при изменении входных данных
  useEffect(() => {
    if(data.length!==0) {
        setFilteredData(data);
        setCurrentPage(1); 
    }
  }, [data]);

  // Вычисление общего количества страниц
  const totalPages = Math.ceil(filteredData.length / pageSize);
  
  // Получение данных для текущей страницы
  const getCurrentPageData = () => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredData.slice(startIndex, endIndex);
  };
  
  // Функция для рендеринга значения ячейки
  const renderCellValue = (value, type) => {
    if (value === null || value === undefined || value === '') {
      return <span className="empty-value">—</span>;
    }
    
    if (type === 'km') {
      return value;
    }
    
    if (type === 'date') {
      try {
        const dateParts = value.split('/');
        let [month, day, year] = dateParts;
        // Преобразуем год в четырехзначный формат
        if (year && year.length === 2) {
          year = parseInt(year) < 50 ? '20' + year : '19' + year;
        }
        
        // Добавляем ведущие нули к месяцу и дню
        month = month?.padStart(2, '0') || '01';
        day = day?.padStart(2, '0') || '01';
       
        // Форматируем результат
        return `${day}.${month}.${year}`;
      } catch (error) {
        return <span className="empty-value">—</span>;
      }
    }
    
    if (type === 'load-level') {
      const numericValue = Number(value);
      return (
        <div className="load-level-container">
          <progress value={numericValue} max="100">
            <span id="value">{numericValue}</span>%
          </progress>
          <span className="load-level-text">{numericValue}%</span>
        </div>
      );
    }
    
    return value;
  };

  // Функция для изменения страницы
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  // Функция для изменения количества элементов на странице
  const handlePageSizeChange = (e) => {
    const newSize = parseInt(e.target.value, 10);
    setPageSize(newSize);
    setCurrentPage(1);
  };

  // Генерация кнопок пагинации
  const renderPaginationButtons = () => {
    if (totalPages <= 1) return null;
    
    const buttons = [];
    const maxVisibleButtons = 5;
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisibleButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxVisibleButtons - 1);
    
    if (endPage - startPage + 1 < maxVisibleButtons) {
      startPage = Math.max(1, endPage - maxVisibleButtons + 1);
    }
    
    // Кнопка "Назад"
    buttons.push(
      <button
        key="prev"
        className="pagination-btn"
        disabled={currentPage === 1}
        onClick={() => handlePageChange(currentPage - 1)}
      >
        &laquo;
      </button>
    );
    
    if (startPage > 1) {
      buttons.push(
        <button
          key={1}
          className="pagination-btn"
          onClick={() => handlePageChange(1)}
        >
          1
        </button>
      );
      
      if (startPage > 2) {
        buttons.push(
          <span key="start-ellipsis" className="pagination-ellipsis">
            ...
          </span>
        );
      }
    }
    
    for (let i = startPage; i <= endPage; i++) {
      buttons.push(
        <button
          key={i}
          className={`pagination-btn ${currentPage === i ? 'active' : ''}`}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      );
    }
    
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        buttons.push(
          <span key="end-ellipsis" className="pagination-ellipsis">
            ...
          </span>
        );
      }
      
      buttons.push(
        <button
          key={totalPages}
          className="pagination-btn"
          onClick={() => handlePageChange(totalPages)}
        >
          {totalPages}
        </button>
      );
    }
    
    buttons.push(
      <button
        key="next"
        className="pagination-btn"
        disabled={currentPage === totalPages || totalPages === 0}
        onClick={() => handlePageChange(currentPage + 1)}
      >
        &raquo;
      </button>
    );
    
    return buttons;
  };

  // Получаем данные для текущей страницы
  const currentData = getCurrentPageData();
  
  // Вычисляем информацию для отображения
  const startItem = filteredData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, filteredData.length);

   if (loading) {
    return (
      <div className="table-section">
        <div className="loading">
          Загрузка данных...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="table-section">
        <div className="error">
          Ошибка: {error}
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="table-section">
        <div className="no-data">
        </div>
      </div>
    );
  }

  return (
    <div>
      
      <div className="table-section">
        <div className="table-container">
          <table className="data-table">
            <thead className="table-header"> 
              <tr>
                <th rowSpan="2">Магистральный распределительный газопровод</th>
                <th colSpan="2">Точка подключения</th>
                <th rowSpan="2">Период</th>
                <th rowSpan="2">Уровень загрузки</th>
                <th rowSpan="2">Факт. среднесут. расход, млн.м³/сут</th>
                <th rowSpan="2">ТВПС, млн.м³/сут</th>
              </tr>
              <tr>
                <th>МГ (РГ, КС, УРГ)</th>
                <th>Км</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {currentData.map((item, index) => (
                <tr key={item.id || index} className={index % 2 === 0 ? 'even' : 'odd'}>
                  <td className="main-pipeline">{renderCellValue(item.mainPipeline)}</td>
                  <td className="connection-point">{renderCellValue(item.connectionPoint)}</td>
                  <td className="km">{renderCellValue(item.km, 'km')}</td>
                  <td className="period">{renderCellValue(item.period, 'date')}</td>
                  <td className="load-level">{renderCellValue(item.loadLevel, 'load-level')}</td>
                  <td className="actual-flow">{renderCellValue(item.actualDailyFlow)}</td>
                  <td className="tvps-flow">{renderCellValue(item.tvpsFlow)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredData.length > 0 && (
          <div className="table-footer">
            <div className="pagination-info">
              Показано {startItem}-{endItem} из {filteredData.length} записей
            </div>
            
            <div className="pagination">
              {renderPaginationButtons()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};