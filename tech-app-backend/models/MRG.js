const fs = require('fs').promises;
const path = require('path');
const XLSX = require('xlsx');

class MRGModel {
  static dataPath = path.join(__dirname, '..', 'data', 'MRG.json');

  /**
   * Основной метод для обработки Excel файла и возврата данных
   */
  static async processExcelFile(excelBuffer, filename) {
    try {
      // Парсим Excel файл
      const parsedData = await this.parseExcelBuffer(excelBuffer, filename);
      
      // Преобразуем данные в структурированный формат
      const transformedData = this.transformData(parsedData, filename);
      
      // Сохраняем данные в JSON файл
      await this.saveToJson(transformedData);
      
      // Возвращаем результат обработки
      return {
        success: true,
        data: transformedData,
        originalData: parsedData,
        stats: {
          totalSheets: Object.keys(parsedData).length,
          totalRows: transformedData.length,
          filename: filename,
          processedAt: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('Ошибка обработки Excel файла:', error);
      throw error;
    }
  }

  /**
   * Парсинг Excel файла из buffer
   */
  static async parseExcelBuffer(buffer, filename) {
    try {
      const workbook = XLSX.read(buffer, {
        type: 'buffer',
        cellDates: true,
        cellText: false,
        dateNF: 'dd.mm.yyyy'
      });

      const result = {};

      // Обрабатываем каждый лист
      workbook.SheetNames.forEach(sheetName => {
        const worksheet = workbook.Sheets[sheetName];
        
        // Преобразуем в JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, {
          raw: false,
          defval: '',
          header: this.detectHeaderRow(worksheet)
        });

        result[sheetName] = jsonData;
      });

      return result;

    } catch (error) {
      throw new Error(`Ошибка парсинга Excel: ${error.message}`);
    }
  }

  /**
   * Автодетект строки заголовков
   */
  static detectHeaderRow(worksheet) {
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    
    // Проверяем первые 5 строк на наличие заголовков
    for (let row = range.s.r; row <= Math.min(range.s.r + 5, range.e.r); row++) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 });
      const cell = worksheet[cellAddress];
      
      if (cell && cell.v && typeof cell.v === 'string') {
        const value = cell.v.toLowerCase();
        // Ищем характерные названия колонок
        if (value.includes('магистраль') || value.includes('газопровод') || 
            value.includes('точка') || value.includes('подключ')) {
          return row; // Возвращаем номер строки с заголовками
        }
      }
    }
    
    return 0; // По умолчанию первая строка
  }

  /**
 * Преобразование данных в структурированный формат
 */
static transformData(parsedData, filename) {
  const result = [];

  Object.entries(parsedData).forEach(([sheetName, sheetData]) => {
    sheetData.forEach((row, rowIndex) => {
      try {
        // Сохраняем оригинальные ключи для отладки
        const originalKeys = Object.keys(row);
        
        // Создаем normalizedRow с разными вариантами нормализации
        const normalizedRow = {
          original: row, // Оригинальные данные
          lowerCase: {}, // В нижнем регистре без пробелов
          lowerCaseWithSpaces: {}, // В нижнем регистре с пробелами
          exact: {} // Точное совпадение
        };

        // Заполняем normalizedRow разными вариантами
        originalKeys.forEach(key => {
          const lowerNoSpaces = key.toString()
            .toLowerCase()
            .replace(/\s+/g, '')
            .replace(/[^a-zа-я0-9]/gi, '');
          
          const lowerWithSpaces = key.toString().toLowerCase();
          
          normalizedRow.lowerCase[lowerNoSpaces] = row[key];
          normalizedRow.lowerCaseWithSpaces[lowerWithSpaces] = row[key];
          normalizedRow.exact[key] = row[key];
        });

        // Функция для поиска значения с приоритетом разных стратегий
        const findValue = (possibleNames) => {
          // 1. Ищем в lowerCase (без пробелов)
          for (const name of possibleNames) {
            const cleanName = name.toLowerCase().replace(/\s+/g, '').replace(/[^a-zа-я0-9]/gi, '');
            if (normalizedRow.lowerCase[cleanName] !== undefined) {
              return normalizedRow.lowerCase[cleanName];
            }
          }

          // 2. Ищем в lowerCaseWithSpaces (с пробелами)
          for (const name of possibleNames) {
            const lowerName = name.toLowerCase();
            if (normalizedRow.lowerCaseWithSpaces[lowerName] !== undefined) {
              return normalizedRow.lowerCaseWithSpaces[lowerName];
            }
          }

          // 3. Ищем точное совпадение
          for (const name of possibleNames) {
            if (normalizedRow.exact[name] !== undefined) {
              return normalizedRow.exact[name];
            }
          }

          // 4. Ищем частичное совпадение в оригинальных ключах
          for (const name of possibleNames) {
            const foundKey = originalKeys.find(key => 
              key.toLowerCase().includes(name.toLowerCase())
            );
            if (foundKey) {
              return row[foundKey];
            }
          }

          return null;
        };

        // Извлекаем данные с улучшенным поиском
        const transformed = {
          id: Date.now() + rowIndex + Math.random(),
          
          // Магистральный газопровод
          mainPipeline: findValue([
            'Магистральный распределительный газопровод',
            'магистральныйгазопровод', 
            'магистраль', 
            'газопровод',
            'MainPipeline',
            'pipeline',
            'mg',
            'магистральный',
            'распределительный'
          ]),
          
          // Точка подключения
          connectionPoint: findValue([
            'Точка подключения',
            'точкаподключения', 
            'точка', 
            'connectionpoint',
            'point',
            'тчк',
            'мг',
            'подключения'
          ]),
          
          // Км
         km: this.parseKm(findValue([
            'км',
            'km', 
            'kilometer',
            'километр',
            '__EMPTY'
          ])),
          
          
          // Период
          period: this.parseDate(findValue([
            'Период',
            'период', 
            'дата', 
            'date',
            'period'
          ])),
          
          // Уровень загрузки
          loadLevel: this.parseNumber(findValue([
            'Уровень загрузки',
            'уровеньзагрузки', 
            'загрузка', 
            'loadlevel',
            'load',
            'уровень'
          ])),
          
          // Фактический расход
          actualDailyFlow: this.parseNumber(findValue([
            'Факт. среднесут. расход, млн.м3/сут',
            'фактрасход', 
            'расход', 
            'actualdailyflow',
            'flow',
            'факт',
            'среднесут',
            'млн.м3/сут',
            'млн',
            'расход'
          ])),
          
          // ТВПС
          tvpsFlow: this.parseNumber(findValue([
            'ТВПС, млн. м3/сут',
            'твпс', 
            'tvps', 
            'tvpsflow',
            'ТВПС',
            'млн. м3/сут'
          ])),
          
          source: {
            filename: filename,
            sheet: sheetName,
            row: rowIndex + 1,
            importDate: new Date().toISOString(),
            originalKeys: originalKeys // Для отладки
          },
          
          metadata: {
            processingDate: new Date().toISOString(),
            foundKeys: {
              mainPipeline: this.findUsedKey(normalizedRow, [
                'Магистральный распределительный газопровод',
                'магистральныйгазопровод', 
                'магистраль'
              ]),
              actualDailyFlow: this.findUsedKey(normalizedRow, [
                'Факт. среднесут. расход, млн.м3/сут',
                'фактрасход', 
                'расход'
              ]),
              tvpsFlow: this.findUsedKey(normalizedRow, [
                'ТВПС, млн. м3/сут',
                'твпс', 
                'tvps'
              ])
            }
          }
        };

        // Проверяем обязательные поля
        if (transformed.mainPipeline && transformed.connectionPoint) {
          result.push(transformed);
        }

      } catch (error) {
        console.warn(`Ошибка обработки строки ${rowIndex + 1} в листе ${sheetName}:`, error);
      }
    });
  });

  return result;
}

/**
 * Вспомогательная функция для поиска использованного ключа
 */
static findUsedKey(normalizedRow, possibleNames) {
  for (const name of possibleNames) {
    const cleanName = name.toLowerCase().replace(/\s+/g, '').replace(/[^a-zа-я0-9]/gi, '');
    if (normalizedRow.lowerCase[cleanName] !== undefined) {
      return { found: true, key: name, value: normalizedRow.lowerCase[cleanName] };
    }
    
    const lowerName = name.toLowerCase();
    if (normalizedRow.lowerCaseWithSpaces[lowerName] !== undefined) {
      return { found: true, key: name, value: normalizedRow.lowerCaseWithSpaces[lowerName] };
    }
    
    if (normalizedRow.exact[name] !== undefined) {
      return { found: true, key: name, value: normalizedRow.exact[name] };
    }
  }
  
  return { found: false, key: null, value: null };
}

/**
 * Улучшенный метод getValue с логированием
 */
static getValue(normalizedRow, possibleNames) {
  for (const name of possibleNames) {
    // Пробуем разные варианты написания
    const variants = [
      name.toLowerCase().replace(/\s+/g, '').replace(/[^a-zа-я0-9]/gi, ''),
      name.toLowerCase(),
      name,
      name.toUpperCase()
    ];

    for (const variant of variants) {
      if (normalizedRow.lowerCase[variant] !== undefined) {
        return normalizedRow.lowerCase[variant];
      }
      if (normalizedRow.lowerCaseWithSpaces[variant] !== undefined) {
        return normalizedRow.lowerCaseWithSpaces[variant];
      }
      if (normalizedRow.exact[variant] !== undefined) {
        return normalizedRow.exact[variant];
      }
    }

    // Поиск по частичному совпадению
    for (const key in normalizedRow.exact) {
      if (key.toLowerCase().includes(name.toLowerCase())) {
        return normalizedRow.exact[key];
      }
    }
  }

  return null;
}


  /**
   * Парсинг километража
   */
  static parseKm(value) {
   if (value === null || value === undefined || value === '') {
    return null;
  }

  // Преобразуем в строку и очищаем
  const strValue = value.toString().trim();
  
  // Обрабатываем специальные случаи
  if (strValue === '-' || strValue === 'н/д' || strValue === 'N/A') {
    return null;
  }

  // Пробуем разные форматы парсинга

  // 1. Простое число (123)
  const simpleNum = parseInt(strValue);
  if (!isNaN(simpleNum)) {
    return simpleNum;
  }

  // 2. Дробное число с точкой (123.45)
  const floatNumPoint = parseFloat(strValue);
  if (!isNaN(floatNumPoint)) {
    return Math.round(floatNumPoint); // Округляем до целого
  }

  // 3. Дробное число с запятой (123,45)
  const floatNumComma = parseFloat(strValue.replace(',', '.'));
  if (!isNaN(floatNumComma)) {
    return Math.round(floatNumComma);
  }

  // 4. Число с пробелами (1 234)
  const numWithSpaces = parseInt(strValue.replace(/\s/g, ''));
  if (!isNaN(numWithSpaces)) {
    return numWithSpaces;
  }

  // 5. Число с текстом ("км: 123")
  const match = strValue.match(/(\d+[\.,]?\d*)/);
  if (match) {
    const extractedNum = parseFloat(match[1].replace(',', '.'));
    if (!isNaN(extractedNum)) {
      return Math.round(extractedNum);
    }
  }
  return null;
}

// Дополнительно: улучшенный метод getValue для лучшего поиска км
static getValue(normalizedRow, possibleNames) {
  for (const name of possibleNames) {
    // Пробуем разные варианты написания
    const variants = [
      name.toLowerCase().replace(/\s+/g, '').replace(/[^a-zа-я0-9]/gi, ''),
      name.toLowerCase(),
      name,
      name.toUpperCase()
    ];

    for (const variant of variants) {
      if (normalizedRow.lowerCase[variant] !== undefined) {
        return normalizedRow.lowerCase[variant];
      }
      if (normalizedRow.lowerCaseWithSpaces[variant] !== undefined) {
        return normalizedRow.lowerCaseWithSpaces[variant];
      }
      if (normalizedRow.exact[variant] !== undefined) {
        return normalizedRow.exact[variant];
      }
    }

    // Поиск по частичному совпадению
    for (const key in normalizedRow.exact) {
      if (key.toLowerCase().includes(name.toLowerCase())) {
        return normalizedRow.exact[key];
      }
    }
  }

  return null;
}

  /**
   * Парсинг чисел
   */
  static parseNumber(value) {
    if (!value || value === '-' || value === '') return null;
    
    const strValue = value.toString()
      .replace(',', '.')
      .replace(/\s/g, '')
      .replace(/[^\d.-]/g, '');
    
    const num = parseFloat(strValue);
    return isNaN(num) ? null : num;
  }

  /**
   * Парсинг даты
   */
  static parseDate(value) {
    if (!value) return '';
    
    // Если это объект Date из Excel
    if (value instanceof Date) {
      return value.toISOString().split('T')[0];
    }
    
    const strValue = value.toString().trim();
    
    // Формат YYYY-MM-DD
    if (strValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return strValue;
    }
    
    // Формат DD.MM.YYYY
    if (strValue.match(/^\d{1,2}\.\d{1,2}\.\d{4}$/)) {
      const [day, month, year] = strValue.split('.');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // Формат MM/DD/YYYY
    if (strValue.match(/^\d{1,2}\/\d{1,2}\/\d{4}$/)) {
      const [month, day, year] = strValue.split('/');
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    return strValue; // Возвращаем как есть, если формат неизвестен
  }

  /**
   * Сохранение данных в JSON файл
   */
  static async saveToJson(data) {
    try {
      // Создаем директорию если не существует
      const dirPath = path.dirname(this.dataPath);
      await fs.mkdir(dirPath, { recursive: true });
      
      // Читаем существующие данные или создаем новые
      let existingData = { gasPipelineData: [] };
      
      try {
        const fileContent = await fs.readFile(this.dataPath, 'utf8');
        if (fileContent.trim()) {
          existingData = JSON.parse(fileContent);
        }
      } catch (error) {
        // Файл не существует или поврежден - создаем новый
        console.log('Создаем новый файл данных');
      }
      
      // Добавляем новые данные
      existingData.gasPipelineData = [
        ...existingData.gasPipelineData,
        ...data
      ];
      
      // Сохраняем с форматированием
      await fs.writeFile(this.dataPath, JSON.stringify(existingData, null, 2), 'utf8');
    
      
    } catch (error) {
      console.error('Ошибка сохранения в JSON:', error);
      throw error;
    }
  }

  /**
   * Получение всех данных из JSON файла
   */
  static async getAllData() {
    try {
      const data = await fs.readFile(this.dataPath, 'utf8');
      
      if (!data.trim()) {
        return { gasPipelineData: [] };
      }
      
      return JSON.parse(data);
      
    } catch (error) {
      if (error.code === 'ENOENT') {
        // Файл не существует
        return { gasPipelineData: [] };
      }
      console.error('Ошибка чтения данных:', error);
      throw error;
    }
  }

  /**
   * Получение статистики по данным
   */
  static async getStats() {
    const data = await this.getAllData();
    const pipelineData = data.gasPipelineData || [];
    
    return {
      totalRecords: pipelineData.length,
      uniquePipelines: [...new Set(pipelineData.map(item => item.mainPipeline))].length,
      uniquePoints: [...new Set(pipelineData.map(item => item.connectionPoint))].length,
      dateRange: this.getDateRange(pipelineData),
      fileCount: [...new Set(pipelineData.map(item => item.source?.filename))].length
    };
  }

  /**
   * Получение диапазона дат
   */
  static getDateRange(data) {
    const dates = data
      .map(item => item.period)
      .filter(date => date && date.match(/^\d{4}-\d{2}-\d{2}$/))
      .sort();
    
    return dates.length > 0 
      ? { min: dates[0], max: dates[dates.length - 1] }
      : { min: null, max: null };
  }
}

module.exports = MRGModel;