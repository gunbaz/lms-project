const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const limiter = require('./middleware/rateLimiter');
const authRoutes = require('./routes/authRoutes');
const courseRoutes = require('./routes/courseRoutes');
const examRoutes = require('./routes/examRoutes');
const questionRoutes = require('./routes/questionRoutes');
const opticalResultRoutes = require('./routes/opticalResultRoutes');
const studentRoutes = require('./routes/studentRoutes');
const pushNotificationRoutes = require('./routes/pushNotificationRoutes');
const weekRoutes = require('./routes/weekRoutes');
const enrollmentRoutes = require('./routes/enrollmentRoutes');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: '*',
  credentials: true,
  exposedHeaders: ['Content-Disposition']
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/', limiter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/optical-results', opticalResultRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/push-tokens', pushNotificationRoutes);
app.use('/api', weekRoutes);
app.use('/api/enrollments', enrollmentRoutes);

// Static file serving - PDF, Video ve ödev dosyaları için
// Token query parameter veya Authorization header ile kontrol edilir
app.use('/uploads', (req, res, next) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  
  // CSP için frame izni
  res.setHeader('Content-Security-Policy', "frame-ancestors *");
  res.setHeader('X-Frame-Options', 'ALLOWALL');
  
  // Token query parameter'dan veya header'dan al
  const token = req.query.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);
  
  if (token) {
    // Token varsa doğrula ama zorunlu değil (public erişim için)
    const jwt = require('jsonwebtoken');
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (!err) {
        req.user = decoded;
      }
      // Token geçersiz olsa bile dosyayı göster
      next();
    });
  } else {
    // Token yoksa da dosyayı göster (public erişim)
    next();
  }
}, express.static(path.join(__dirname, 'uploads'), {
  setHeaders: (res, filePath) => {
    const ext = path.extname(filePath).toLowerCase();
    
    // PDF dosyaları için Content-Disposition: inline ayarla
    // Bu sayede tarayıcı PDF'i indirmek yerine doğrudan gösterir
    if (filePath.includes('/pdfs/') || filePath.includes('\\pdfs\\') || ext === '.pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
    }
    
    // Video dosyaları için Content-Type header'ı ayarla
    // iOS AVFoundation için bu gerekli
    // Not: Eski video dosyaları uzantısız kaydedilmiş olabilir
    if (filePath.includes('/videos/') || filePath.includes('\\videos\\')) {
      const mimeTypes = {
        '.mp4': 'video/mp4',
        '.mov': 'video/quicktime',
        '.avi': 'video/x-msvideo',
        '.webm': 'video/webm',
      };
      
      // Uzantıya göre Content-Type belirle
      // Uzantısız dosyalar için varsayılan olarak video/mp4 kullan
      // (eski yüklemeler uzantısız kaydedilmiş olabilir)
      const contentType = ext ? (mimeTypes[ext] || 'video/mp4') : 'video/mp4';
      res.setHeader('Content-Type', contentType);
      
      // Video streaming için Accept-Ranges header'ı ekle
      res.setHeader('Accept-Ranges', 'bytes');
    }
  }
}));

// Server başlat - Tüm ağlara açık (0.0.0.0)
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server ${PORT} portunda çalışıyor`);
  console.log(`Mobil cihazlardan erişim için: http://[BILGISAYAR_IP]:${PORT}`);
});

module.exports = app;

