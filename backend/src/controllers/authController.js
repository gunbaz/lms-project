const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// Email formatı kontrolü
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Audit log kaydı
const createAuditLog = async (userId, action, details) => {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, details) VALUES ($1, $2, $3)',
      [userId, action, JSON.stringify(details)]
    );
  } catch (error) {
    console.error('Audit log hatası:', error);
  }
};

const register = async (req, res) => {
  try {
    const { email, password, name, role } = req.body;

    // Validasyon
    if (!email || !password || !name || !role) {
      return res.status(400).json({ 
        error: 'Tüm alanlar zorunludur (email, password, name, role)' 
      });
    }

    // Email formatı kontrolü
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Geçersiz email formatı' });
    }

    // Şifre uzunluk kontrolü
    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Şifre en az 6 karakter olmalıdır' 
      });
    }

    // Role kontrolü
    if (!['admin', 'instructor', 'student'].includes(role)) {
      return res.status(400).json({ 
        error: 'Geçersiz rol. Rol: admin, instructor veya student olmalıdır' 
      });
    }

    // Email kontrolü
    const emailCheck = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Bu email zaten kullanılıyor' });
    }

    // Şifreyi hashle
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Kullanıcıyı veritabanına ekle
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
      [email, passwordHash, name, role]
    );

    const user = result.rows[0];

    // JWT token oluştur
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Audit log
    await createAuditLog(user.id, 'register', {
      email: user.email,
      role: user.role
    });

    res.status(201).json({
      message: 'Kayıt başarılı',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Register hatası:', error);
    res.status(500).json({ error: 'Kayıt işlemi sırasında bir hata oluştu' });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validasyon
    if (!email || !password) {
      return res.status(400).json({ 
        error: 'Email ve şifre zorunludur' 
      });
    }

    // Email formatı kontrolü
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Geçersiz email formatı' });
    }

    // Kullanıcıyı bul
    const result = await pool.query(
      'SELECT id, email, password_hash, name, role FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Email veya şifre hatalı' });
    }

    const user = result.rows[0];

    // Şifre kontrolü
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Email veya şifre hatalı' });
    }

    // JWT token oluştur
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Audit log
    await createAuditLog(user.id, 'login', {
      email: user.email,
      role: user.role
    });

    res.json({
      message: 'Giriş başarılı',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login hatası:', error);
    res.status(500).json({ error: 'Giriş işlemi sırasında bir hata oluştu' });
  }
};

module.exports = {
  register,
  login
};

