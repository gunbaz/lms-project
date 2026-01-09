const pool = require('../config/db');
const path = require('path');
const fs = require('fs');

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

// Haftanın içeriklerini getir
const getContentsByWeek = async (req, res) => {
  try {
    const { weekId } = req.params;

    const result = await pool.query(
      `SELECT 
        wc.id,
        wc.week_id,
        wc.content_type,
        wc.title,
        wc.file_path,
        wc.youtube_url,
        wc.created_at,
        u.name as created_by_name
      FROM week_contents wc
      LEFT JOIN users u ON wc.created_by = u.id
      WHERE wc.week_id = $1
      ORDER BY wc.created_at ASC`,
      [weekId]
    );

    res.json({ contents: result.rows });
  } catch (error) {
    console.error('Get contents hatası:', error);
    res.status(500).json({ error: 'İçerikler getirilirken bir hata oluştu' });
  }
};

// PDF yükle
const addPDF = async (req, res) => {
  try {
    const { weekId } = req.params;
    const { title } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ error: 'PDF dosyası yüklenmedi' });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Başlık zorunludur' });
    }

    // Hafta ve ders kontrolü
    const weekCheck = await pool.query(
      `SELECT cw.*, c.instructor_id
       FROM course_weeks cw
       JOIN courses c ON cw.course_id = c.id
       WHERE cw.id = $1`,
      [weekId]
    );

    if (weekCheck.rows.length === 0) {
      // Yüklenen dosyayı sil
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Hafta bulunamadı' });
    }

    const instructorId = weekCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      // Yüklenen dosyayı sil
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ error: 'Bu haftaya içerik ekleme yetkiniz yok' });
    }

    // Dosya yolunu kaydet
    const filePath = `/uploads/pdfs/${req.file.filename}`;

    const result = await pool.query(
      `INSERT INTO week_contents (week_id, content_type, title, file_path, created_by)
       VALUES ($1, 'pdf', $2, $3, $4)
       RETURNING *`,
      [weekId, title.trim(), filePath, userId]
    );

    await createAuditLog(userId, 'content_add_pdf', {
      content_id: result.rows[0].id,
      week_id: weekId,
      title: title.trim()
    });

    res.status(201).json({
      message: 'PDF başarıyla eklendi',
      content: result.rows[0]
    });
  } catch (error) {
    console.error('Add PDF hatası:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'PDF eklenirken bir hata oluştu' });
  }
};

// Video yükle (dosya)
const addVideo = async (req, res) => {
  try {
    const { weekId } = req.params;
    const { title } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({ error: 'Video dosyası yüklenmedi' });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Başlık zorunludur' });
    }

    // Hafta ve ders kontrolü
    const weekCheck = await pool.query(
      `SELECT cw.*, c.instructor_id
       FROM course_weeks cw
       JOIN courses c ON cw.course_id = c.id
       WHERE cw.id = $1`,
      [weekId]
    );

    if (weekCheck.rows.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Hafta bulunamadı' });
    }

    const instructorId = weekCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      fs.unlinkSync(req.file.path);
      return res.status(403).json({ error: 'Bu haftaya içerik ekleme yetkiniz yok' });
    }

    // Video dosya formatı kontrolü
    const allowedMimeTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
    if (!allowedMimeTypes.includes(req.file.mimetype)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Sadece MP4, MOV, AVI, WEBM formatları desteklenir' });
    }

    const filePath = `/uploads/videos/${req.file.filename}`;

    const result = await pool.query(
      `INSERT INTO week_contents (week_id, content_type, title, file_path, created_by)
       VALUES ($1, 'video', $2, $3, $4)
       RETURNING *`,
      [weekId, title.trim(), filePath, userId]
    );

    await createAuditLog(userId, 'content_add_video', {
      content_id: result.rows[0].id,
      week_id: weekId,
      title: title.trim()
    });

    res.status(201).json({
      message: 'Video başarıyla eklendi',
      content: result.rows[0]
    });
  } catch (error) {
    console.error('Add video hatası:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Video eklenirken bir hata oluştu' });
  }
};

// YouTube linki ekle
const addYouTube = async (req, res) => {
  try {
    const { weekId } = req.params;
    const { title, youtube_url } = req.body;
    const userId = req.user.id;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Başlık zorunludur' });
    }

    if (!youtube_url || !youtube_url.trim()) {
      return res.status(400).json({ error: 'YouTube URL zorunludur' });
    }

    // YouTube URL validasyonu
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    if (!youtubeRegex.test(youtube_url.trim())) {
      return res.status(400).json({ error: 'Geçersiz YouTube URL formatı' });
    }

    // Hafta ve ders kontrolü
    const weekCheck = await pool.query(
      `SELECT cw.*, c.instructor_id
       FROM course_weeks cw
       JOIN courses c ON cw.course_id = c.id
       WHERE cw.id = $1`,
      [weekId]
    );

    if (weekCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Hafta bulunamadı' });
    }

    const instructorId = weekCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu haftaya içerik ekleme yetkiniz yok' });
    }

    const result = await pool.query(
      `INSERT INTO week_contents (week_id, content_type, title, youtube_url, created_by)
       VALUES ($1, 'youtube', $2, $3, $4)
       RETURNING *`,
      [weekId, title.trim(), youtube_url.trim(), userId]
    );

    await createAuditLog(userId, 'content_add_youtube', {
      content_id: result.rows[0].id,
      week_id: weekId,
      title: title.trim()
    });

    res.status(201).json({
      message: 'YouTube linki başarıyla eklendi',
      content: result.rows[0]
    });
  } catch (error) {
    console.error('Add YouTube hatası:', error);
    res.status(500).json({ error: 'YouTube linki eklenirken bir hata oluştu' });
  }
};

// İçerik sil
const deleteContent = async (req, res) => {
  try {
    const { contentId } = req.params;
    const userId = req.user.id;

    // İçerik ve ders kontrolü
    const contentCheck = await pool.query(
      `SELECT wc.*, c.instructor_id, wc.file_path
       FROM week_contents wc
       JOIN course_weeks cw ON wc.week_id = cw.id
       JOIN courses c ON cw.course_id = c.id
       WHERE wc.id = $1`,
      [contentId]
    );

    if (contentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İçerik bulunamadı' });
    }

    const instructorId = contentCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu içeriği silme yetkiniz yok' });
    }

    // PDF dosyasını sil
    if (contentCheck.rows[0].file_path) {
      const filePath = path.join(__dirname, '..', contentCheck.rows[0].file_path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await pool.query('DELETE FROM week_contents WHERE id = $1', [contentId]);

    await createAuditLog(userId, 'content_delete', {
      content_id: contentId
    });

    res.json({ message: 'İçerik başarıyla silindi' });
  } catch (error) {
    console.error('Delete content hatası:', error);
    res.status(500).json({ error: 'İçerik silinirken bir hata oluştu' });
  }
};

module.exports = {
  getContentsByWeek,
  addPDF,
  addVideo,
  addYouTube,
  deleteContent,
};

