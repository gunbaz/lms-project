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

// Haftanın ödevlerini getir
const getAssignmentsByWeek = async (req, res) => {
  try {
    const { weekId } = req.params;

    const result = await pool.query(
      `SELECT 
        a.id,
        a.week_id,
        a.title,
        a.description,
        a.due_date,
        a.created_at,
        u.name as created_by_name
      FROM assignments a
      LEFT JOIN users u ON a.created_by = u.id
      WHERE a.week_id = $1
      ORDER BY a.due_date ASC`,
      [weekId]
    );

    res.json({ assignments: result.rows });
  } catch (error) {
    console.error('Get assignments hatası:', error);
    res.status(500).json({ error: 'Ödevler getirilirken bir hata oluştu' });
  }
};

// Ödev oluştur
const createAssignment = async (req, res) => {
  try {
    const { weekId } = req.params;
    const { title, description, due_date } = req.body;
    const userId = req.user.id;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Başlık zorunludur' });
    }

    if (!due_date) {
      return res.status(400).json({ error: 'Son tarih zorunludur' });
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
      return res.status(403).json({ error: 'Bu haftaya ödev ekleme yetkiniz yok' });
    }

    const result = await pool.query(
      `INSERT INTO assignments (week_id, title, description, due_date, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [weekId, title.trim(), description || null, new Date(due_date), userId]
    );

    await createAuditLog(userId, 'assignment_create', {
      assignment_id: result.rows[0].id,
      week_id: weekId,
      title: title.trim()
    });

    res.status(201).json({
      message: 'Ödev başarıyla oluşturuldu',
      assignment: result.rows[0]
    });
  } catch (error) {
    console.error('Create assignment hatası:', error);
    res.status(500).json({ error: 'Ödev oluşturulurken bir hata oluştu' });
  }
};

// Ödev sil
const deleteAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    // Ödev ve ders kontrolü
    const assignmentCheck = await pool.query(
      `SELECT a.*, c.instructor_id
       FROM assignments a
       JOIN course_weeks cw ON a.week_id = cw.id
       JOIN courses c ON cw.course_id = c.id
       WHERE a.id = $1`,
      [assignmentId]
    );

    if (assignmentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ödev bulunamadı' });
    }

    const instructorId = assignmentCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu ödevi silme yetkiniz yok' });
    }

    // Teslim dosyalarını sil
    const submissions = await pool.query(
      'SELECT file_path FROM assignment_submissions WHERE assignment_id = $1',
      [assignmentId]
    );

    for (const submission of submissions.rows) {
      const filePath = path.join(__dirname, '..', submission.file_path);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await pool.query('DELETE FROM assignments WHERE id = $1', [assignmentId]);

    await createAuditLog(userId, 'assignment_delete', {
      assignment_id: assignmentId
    });

    res.json({ message: 'Ödev başarıyla silindi' });
  } catch (error) {
    console.error('Delete assignment hatası:', error);
    res.status(500).json({ error: 'Ödev silinirken bir hata oluştu' });
  }
};

// Ödev teslim et
const submitAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler ödev teslim edebilir' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Dosya yüklenmedi' });
    }

    // Ödev kontrolü
    const assignmentCheck = await pool.query(
      'SELECT * FROM assignments WHERE id = $1',
      [assignmentId]
    );

    if (assignmentCheck.rows.length === 0) {
      // Yüklenen dosyayı sil
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Ödev bulunamadı' });
    }

    const assignment = assignmentCheck.rows[0];
    const dueDate = new Date(assignment.due_date);
    const now = new Date();
    const isLate = now > dueDate;

    // Geç teslim edilebilir ama is_late=true olarak işaretlenecek

    // Zaten teslim edilmiş mi kontrol et
    const existingSubmission = await pool.query(
      'SELECT id FROM assignment_submissions WHERE assignment_id = $1 AND student_id = $2',
      [assignmentId, userId]
    );

    const filePath = `/uploads/submissions/${req.file.filename}`;

    if (existingSubmission.rows.length > 0) {
      // Eski dosyayı sil
      const oldSubmission = await pool.query(
        'SELECT file_path FROM assignment_submissions WHERE id = $1',
        [existingSubmission.rows[0].id]
      );
      if (oldSubmission.rows[0].file_path) {
        const oldFilePath = path.join(__dirname, '..', oldSubmission.rows[0].file_path);
        if (fs.existsSync(oldFilePath)) {
          fs.unlinkSync(oldFilePath);
        }
      }

      // Güncelle
      const result = await pool.query(
        `UPDATE assignment_submissions
         SET file_path = $1, submitted_at = NOW(), is_late = $2
         WHERE id = $3
         RETURNING *`,
        [filePath, false, existingSubmission.rows[0].id]
      );

      await createAuditLog(userId, 'assignment_submit_update', {
        assignment_id: assignmentId,
        submission_id: result.rows[0].id
      });

      res.json({
        message: 'Ödev teslimi güncellendi',
        submission: result.rows[0]
      });
    } else {
      // Yeni teslim
      const result = await pool.query(
        `INSERT INTO assignment_submissions (assignment_id, student_id, file_path, is_late)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [assignmentId, userId, filePath, isLate]
      );

      await createAuditLog(userId, 'assignment_submit', {
        assignment_id: assignmentId,
        submission_id: result.rows[0].id
      });

      res.status(201).json({
        message: 'Ödev başarıyla teslim edildi',
        submission: result.rows[0]
      });
    }
  } catch (error) {
    console.error('Submit assignment hatası:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: 'Ödev teslim edilirken bir hata oluştu' });
  }
};

// Ödev teslimlerini getir (öğretmen için)
const getSubmissions = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    if (req.user.role !== 'admin' && req.user.role !== 'instructor') {
      return res.status(403).json({ error: 'Sadece öğretmenler teslimleri görebilir' });
    }

    // Ödev ve ders kontrolü
    const assignmentCheck = await pool.query(
      `SELECT a.*, c.instructor_id
       FROM assignments a
       JOIN course_weeks cw ON a.week_id = cw.id
       JOIN courses c ON cw.course_id = c.id
       WHERE a.id = $1`,
      [assignmentId]
    );

    if (assignmentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ödev bulunamadı' });
    }

    const instructorId = assignmentCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu ödevin teslimlerini görme yetkiniz yok' });
    }

    const result = await pool.query(
      `SELECT 
        s.id,
        s.assignment_id,
        s.student_id,
        s.file_path,
        s.submitted_at,
        s.is_late,
        u.name as student_name,
        u.email as student_email
      FROM assignment_submissions s
      JOIN users u ON s.student_id = u.id
      WHERE s.assignment_id = $1
      ORDER BY s.submitted_at DESC`,
      [assignmentId]
    );

    res.json({ submissions: result.rows });
  } catch (error) {
    console.error('Get submissions hatası:', error);
    res.status(500).json({ error: 'Teslimler getirilirken bir hata oluştu' });
  }
};

// Kendi teslimimi getir (öğrenci için)
const getMySubmission = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const userId = req.user.id;

    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Sadece öğrenciler kendi teslimlerini görebilir' });
    }

    const result = await pool.query(
      `SELECT 
        s.id,
        s.assignment_id,
        s.file_path,
        s.submitted_at,
        s.is_late
      FROM assignment_submissions s
      WHERE s.assignment_id = $1 AND s.student_id = $2`,
      [assignmentId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Teslim bulunamadı' });
    }

    res.json({ submission: result.rows[0] });
  } catch (error) {
    console.error('Get my submission hatası:', error);
    res.status(500).json({ error: 'Teslim getirilirken bir hata oluştu' });
  }
};

module.exports = {
  getAssignmentsByWeek,
  createAssignment,
  deleteAssignment,
  submitAssignment,
  getSubmissions,
  getMySubmission,
};

