const express = require('express');
const app = express();
const apiRoutes = require('./routes/api');
const cors = require('cors'); 

app.use(express.json());

app.use(cors());

app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Ошибка' });
});

module.exports = app;