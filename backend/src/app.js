const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Middlewares bảo mật & tiện ích
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Định tuyến API
app.use('/api', routes);

// Route mặc định
app.get('/', (req, res) => {
    res.json({
        message: 'Chào mừng bạn đến với F&B Chain Backend RESTful API',
        docs: '/api/health',
    });
});

// Middleware bắt lỗi tập trung
app.use(errorHandler);

module.exports = app;
