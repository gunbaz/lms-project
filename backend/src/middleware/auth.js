const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Token bulunamadı. Lütfen giriş yapın.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(401).json({ error: 'Geçersiz veya süresi dolmuş token' });
      }

      req.user = decoded;
      next();
    });
  } catch (error) {
    console.error('Auth middleware hatası:', error);
    return res.status(401).json({ error: 'Kimlik doğrulama hatası' });
  }
};

module.exports = {
  authenticateToken
};

