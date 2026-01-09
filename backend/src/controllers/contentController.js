const pool = require('../config/db');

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

// Ders bölümlerini getir
const getSectionsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    const result = await pool.query(
      `SELECT 
        id,
        course_id,
        title,
        week_number,
        description,
        order_index,
        created_at,
        updated_at
      FROM course_sections
      WHERE course_id = $1
      ORDER BY order_index ASC, week_number ASC`,
      [courseId]
    );

    res.json({ sections: result.rows });
  } catch (error) {
    console.error('Get sections hatası:', error);
    res.status(500).json({ error: 'Bölümler getirilirken bir hata oluştu' });
  }
};

// Bölüm oluştur
const createSection = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, week_number, description } = req.body;
    const userId = req.user.id;

    // Ders sahibi kontrolü
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [courseId]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    const instructorId = courseCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu derse bölüm ekleme yetkiniz yok' });
    }

    // Bölüm oluştur
    const result = await pool.query(
      `INSERT INTO course_sections (course_id, title, week_number, description, order_index)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [courseId, title, week_number, description || null, week_number]
    );

    const section = result.rows[0];

    await createAuditLog(userId, 'section_create', {
      section_id: section.id,
      course_id: courseId,
      title: section.title
    });

    res.status(201).json({
      message: 'Bölüm başarıyla oluşturuldu',
      section
    });
  } catch (error) {
    console.error('Create section hatası:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(400).json({ error: 'Bu hafta numarası zaten kullanılıyor' });
    }
    res.status(500).json({ error: 'Bölüm oluşturulurken bir hata oluştu' });
  }
};

// Bölüm güncelle
const updateSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { title, description } = req.body;
    const userId = req.user.id;

    // Bölüm ve ders kontrolü
    const sectionCheck = await pool.query(
      `SELECT cs.*, c.instructor_id
       FROM course_sections cs
       JOIN courses c ON cs.course_id = c.id
       WHERE cs.id = $1`,
      [sectionId]
    );

    if (sectionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Bölüm bulunamadı' });
    }

    const instructorId = sectionCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu bölümü güncelleme yetkiniz yok' });
    }

    const result = await pool.query(
      `UPDATE course_sections
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [title, description, sectionId]
    );

    await createAuditLog(userId, 'section_update', {
      section_id: sectionId,
      title: result.rows[0].title
    });

    res.json({
      message: 'Bölüm başarıyla güncellendi',
      section: result.rows[0]
    });
  } catch (error) {
    console.error('Update section hatası:', error);
    res.status(500).json({ error: 'Bölüm güncellenirken bir hata oluştu' });
  }
};

// Bölüm sil
const deleteSection = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const userId = req.user.id;

    // Bölüm ve ders kontrolü
    const sectionCheck = await pool.query(
      `SELECT cs.*, c.instructor_id
       FROM course_sections cs
       JOIN courses c ON cs.course_id = c.id
       WHERE cs.id = $1`,
      [sectionId]
    );

    if (sectionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Bölüm bulunamadı' });
    }

    const instructorId = sectionCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu bölümü silme yetkiniz yok' });
    }

    await pool.query('DELETE FROM course_sections WHERE id = $1', [sectionId]);

    await createAuditLog(userId, 'section_delete', {
      section_id: sectionId
    });

    res.json({ message: 'Bölüm başarıyla silindi' });
  } catch (error) {
    console.error('Delete section hatası:', error);
    res.status(500).json({ error: 'Bölüm silinirken bir hata oluştu' });
  }
};

// Bölüm içeriklerini getir
const getContentsBySection = async (req, res) => {
  try {
    const { sectionId } = req.params;

    const result = await pool.query(
      `SELECT 
        id,
        section_id,
        content_type,
        title,
        url,
        file_path,
        file_size,
        description,
        order_index,
        created_at,
        updated_at
      FROM course_contents
      WHERE section_id = $1
      ORDER BY order_index ASC, created_at ASC`,
      [sectionId]
    );

    res.json({ contents: result.rows });
  } catch (error) {
    console.error('Get contents hatası:', error);
    res.status(500).json({ error: 'İçerikler getirilirken bir hata oluştu' });
  }
};

// İçerik oluştur
const createContent = async (req, res) => {
  try {
    const { sectionId } = req.params;
    const { content_type, title, url, description, order_index } = req.body;
    const userId = req.user.id;

    // Bölüm ve ders kontrolü
    const sectionCheck = await pool.query(
      `SELECT cs.*, c.instructor_id
       FROM course_sections cs
       JOIN courses c ON cs.course_id = c.id
       WHERE cs.id = $1`,
      [sectionId]
    );

    if (sectionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Bölüm bulunamadı' });
    }

    const instructorId = sectionCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu bölüme içerik ekleme yetkiniz yok' });
    }

    // Validasyon
    if (!content_type || !title) {
      return res.status(400).json({ error: 'İçerik tipi ve başlık zorunludur' });
    }

    if (!['pdf', 'video', 'link', 'document'].includes(content_type)) {
      return res.status(400).json({ error: 'Geçersiz içerik tipi' });
    }

    const result = await pool.query(
      `INSERT INTO course_contents (section_id, content_type, title, url, description, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [sectionId, content_type, title, url || null, description || null, order_index || 0]
    );

    const content = result.rows[0];

    await createAuditLog(userId, 'content_create', {
      content_id: content.id,
      section_id: sectionId,
      content_type,
      title: content.title
    });

    res.status(201).json({
      message: 'İçerik başarıyla oluşturuldu',
      content
    });
  } catch (error) {
    console.error('Create content hatası:', error);
    res.status(500).json({ error: 'İçerik oluşturulurken bir hata oluştu' });
  }
};

// İçerik güncelle
const updateContent = async (req, res) => {
  try {
    const { contentId } = req.params;
    const { title, url, description } = req.body;
    const userId = req.user.id;

    // İçerik ve ders kontrolü
    const contentCheck = await pool.query(
      `SELECT cc.*, c.instructor_id
       FROM course_contents cc
       JOIN course_sections cs ON cc.section_id = cs.id
       JOIN courses c ON cs.course_id = c.id
       WHERE cc.id = $1`,
      [contentId]
    );

    if (contentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İçerik bulunamadı' });
    }

    const instructorId = contentCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu içeriği güncelleme yetkiniz yok' });
    }

    const result = await pool.query(
      `UPDATE course_contents
       SET title = COALESCE($1, title),
           url = COALESCE($2, url),
           description = COALESCE($3, description),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [title, url, description, contentId]
    );

    await createAuditLog(userId, 'content_update', {
      content_id: contentId,
      title: result.rows[0].title
    });

    res.json({
      message: 'İçerik başarıyla güncellendi',
      content: result.rows[0]
    });
  } catch (error) {
    console.error('Update content hatası:', error);
    res.status(500).json({ error: 'İçerik güncellenirken bir hata oluştu' });
  }
};

// İçerik sil
const deleteContent = async (req, res) => {
  try {
    const { contentId } = req.params;
    const userId = req.user.id;

    // İçerik ve ders kontrolü
    const contentCheck = await pool.query(
      `SELECT cc.*, c.instructor_id
       FROM course_contents cc
       JOIN course_sections cs ON cc.section_id = cs.id
       JOIN courses c ON cs.course_id = c.id
       WHERE cc.id = $1`,
      [contentId]
    );

    if (contentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İçerik bulunamadı' });
    }

    const instructorId = contentCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu içeriği silme yetkiniz yok' });
    }

    await pool.query('DELETE FROM course_contents WHERE id = $1', [contentId]);

    await createAuditLog(userId, 'content_delete', {
      content_id: contentId
    });

    res.json({ message: 'İçerik başarıyla silindi' });
  } catch (error) {
    console.error('Delete content hatası:', error);
    res.status(500).json({ error: 'İçerik silinirken bir hata oluştu' });
  }
};

// Not oluştur/güncelle
const saveNote = async (req, res) => {
  try {
    const { contentId } = req.params;
    const { note_text, page_number, timestamp_seconds } = req.body;
    const userId = req.user.id;

    // Öğrenci kontrolü
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler not ekleyebilir' });
    }

    if (!note_text) {
      return res.status(400).json({ error: 'Not metni zorunludur' });
    }

    // Not var mı kontrol et
    const existingNote = await pool.query(
      `SELECT id FROM content_notes
       WHERE content_id = $1 AND student_id = $2
       AND (page_number = $3 OR ($3 IS NULL AND page_number IS NULL))
       AND (timestamp_seconds = $4 OR ($4 IS NULL AND timestamp_seconds IS NULL))`,
      [contentId, userId, page_number || null, timestamp_seconds || null]
    );

    if (existingNote.rows.length > 0) {
      // Güncelle
      const result = await pool.query(
        `UPDATE content_notes
         SET note_text = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [note_text, existingNote.rows[0].id]
      );

      res.json({
        message: 'Not başarıyla güncellendi',
        note: result.rows[0]
      });
    } else {
      // Yeni not oluştur
      const result = await pool.query(
        `INSERT INTO content_notes (content_id, student_id, note_text, page_number, timestamp_seconds)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [contentId, userId, note_text, page_number || null, timestamp_seconds || null]
      );

      res.status(201).json({
        message: 'Not başarıyla kaydedildi',
        note: result.rows[0]
      });
    }
  } catch (error) {
    console.error('Save note hatası:', error);
    res.status(500).json({ error: 'Not kaydedilirken bir hata oluştu' });
  }
};

// İçerik notlarını getir
const getNotesByContent = async (req, res) => {
  try {
    const { contentId } = req.params;
    const userId = req.user.id;

    // Öğrenci kontrolü
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler notlarını görebilir' });
    }

    const result = await pool.query(
      `SELECT 
        id,
        content_id,
        note_text,
        page_number,
        timestamp_seconds,
        created_at,
        updated_at
      FROM content_notes
      WHERE content_id = $1 AND student_id = $2
      ORDER BY page_number ASC NULLS LAST, timestamp_seconds ASC NULLS LAST, created_at ASC`,
      [contentId, userId]
    );

    res.json({ notes: result.rows });
  } catch (error) {
    console.error('Get notes hatası:', error);
    res.status(500).json({ error: 'Notlar getirilirken bir hata oluştu' });
  }
};

// Not sil
const deleteNote = async (req, res) => {
  try {
    const { noteId } = req.params;
    const userId = req.user.id;

    // Not sahibi kontrolü
    const noteCheck = await pool.query(
      'SELECT id FROM content_notes WHERE id = $1 AND student_id = $2',
      [noteId, userId]
    );

    if (noteCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Not bulunamadı veya silme yetkiniz yok' });
    }

    await pool.query('DELETE FROM content_notes WHERE id = $1', [noteId]);

    res.json({ message: 'Not başarıyla silindi' });
  } catch (error) {
    console.error('Delete note hatası:', error);
    res.status(500).json({ error: 'Not silinirken bir hata oluştu' });
  }
};

// İndirme kaydı oluştur
const recordDownload = async (req, res) => {
  try {
    const { contentId } = req.params;
    const { file_path } = req.body;
    const userId = req.user.id;

    // Öğrenci kontrolü
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler indirme yapabilir' });
    }

    // İndirme kaydı oluştur veya güncelle
    const result = await pool.query(
      `INSERT INTO content_downloads (content_id, student_id, file_path)
       VALUES ($1, $2, $3)
       ON CONFLICT (content_id, student_id)
       DO UPDATE SET downloaded_at = NOW(), file_path = $3
       RETURNING *`,
      [contentId, userId, file_path || null]
    );

    res.json({
      message: 'İndirme kaydedildi',
      download: result.rows[0]
    });
  } catch (error) {
    console.error('Record download hatası:', error);
    res.status(500).json({ error: 'İndirme kaydedilirken bir hata oluştu' });
  }
};

// İndirme geçmişini getir
const getDownloadHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    // Öğrenci kontrolü
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler indirme geçmişini görebilir' });
    }

    const result = await pool.query(
      `SELECT 
        cd.id,
        cd.content_id,
        cd.downloaded_at,
        cd.file_path,
        cc.title as content_title,
        cc.content_type,
        cc.url
      FROM content_downloads cd
      JOIN course_contents cc ON cd.content_id = cc.id
      WHERE cd.student_id = $1
      ORDER BY cd.downloaded_at DESC`,
      [userId]
    );

    res.json({ downloads: result.rows });
  } catch (error) {
    console.error('Get download history hatası:', error);
    res.status(500).json({ error: 'İndirme geçmişi getirilirken bir hata oluştu' });
  }
};

module.exports = {
  getSectionsByCourse,
  createSection,
  updateSection,
  deleteSection,
  getContentsBySection,
  createContent,
  updateContent,
  deleteContent,
  saveNote,
  getNotesByContent,
  deleteNote,
  recordDownload,
  getDownloadHistory,
};

