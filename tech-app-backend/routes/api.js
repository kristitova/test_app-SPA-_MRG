const express = require('express');
const multer = require('multer');
const MRGModel = require('../models/MRG');
const router = express.Router();

// Настройка multer
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.includes('excel') || file.mimetype.includes('spreadsheet') || 
        file.originalname.match(/\.(xlsx|xls|csv)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только Excel файлы'), false);
    }
  }
});

// POST /upload/excel - обработка Excel файла
router.post('/upload/excel', upload.single('excelFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Файл не был загружен'
      });
    }

    // Используем обновленный метод processExcelFile
    const result = await MRGModel.processExcelFile(
      req.file.buffer, 
      req.file.originalname
    );

    res.json({
      success: true,
      message: 'Файл успешно обработан и данные сохранены',
      originalFilename: req.file.originalname,
      fileSize: req.file.size,
      processingResult: result.stats,
      dataSample: result.data
    });

  } catch (error) {
    console.error('Ошибка обработки файла:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// GET /mrg - получение всех данных
router.get('/mrg', async (req, res) => {
  try {
    const data = await MRGModel.getAllData();
    const stats = await MRGModel.getStats();
    
    res.json({
      success: true,
      data: data,
      stats: stats,
      totalRecords: data.gasPipelineData.length
    });

  } catch (error) {
    console.error('Ошибка получения данных:', error);
    res.status(500).json({
      success: false,
      error: 'Ошибка при получении данных'
    });
  }
});

module.exports = router;