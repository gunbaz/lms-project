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

// Öğrenci: Tüm dersleri listele (kayıt durumu ile birlikte)
const getAvailableCourses = async (req, res) => {
  try {
    const studentId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const result = await pool.query(
      `SELECT 
        c.id,
        c.title,
        c.description,
        c.created_at,
        u.id as instructor_id,
        u.name as instructor_name,
        ce.status as enrollment_status,
        ce.requested_at,
        ce.rejection_reason
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      LEFT JOIN course_enrollments ce ON c.id = ce.course_id AND ce.student_id = $1
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $3`,
      [studentId, limit, offset]
    );

    const countResult = await pool.query('SELECT COUNT(*) FROM courses');
    const total = parseInt(countResult.rows[0].count);

    res.json({
      courses: result.rows,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total
      }
    });
  } catch (error) {
    console.error('Get available courses hatası:', error);
    res.status(500).json({ error: 'Dersler getirilirken bir hata oluştu' });
  }
};

// Öğrenci: Derse kayıt isteği gönder
const requestEnrollment = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { message } = req.body;
    const studentId = req.user.id;

    // Ders var mı kontrol et
    const courseCheck = await pool.query(
      'SELECT id, title FROM courses WHERE id = $1',
      [courseId]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    // Zaten kayıt isteği var mı kontrol et
    const existingRequest = await pool.query(
      'SELECT id, status FROM course_enrollments WHERE course_id = $1 AND student_id = $2',
      [courseId, studentId]
    );

    if (existingRequest.rows.length > 0) {
      const status = existingRequest.rows[0].status;
      if (status === 'approved') {
        return res.status(400).json({ error: 'Bu derse zaten kayıtlısınız' });
      } else if (status === 'pending') {
        return res.status(400).json({ error: 'Bu ders için zaten bekleyen bir isteğiniz var' });
      } else if (status === 'rejected') {
        // Reddedilmiş ise yeniden istek gönderebilir
        await pool.query(
          `UPDATE course_enrollments 
           SET status = 'pending', request_message = $1, requested_at = NOW(), 
               rejection_reason = NULL, reviewed_at = NULL, reviewed_by = NULL
           WHERE id = $2
           RETURNING *`,
          [message || null, existingRequest.rows[0].id]
        );

        await createAuditLog(studentId, 'enrollment_request_retry', {
          course_id: courseId,
          course_title: courseCheck.rows[0].title
        });

        return res.json({ message: 'Kayıt isteğiniz yeniden gönderildi' });
      }
    }

    // Yeni kayıt isteği oluştur (status default 'pending' olarak ayarlanacak)
    const result = await pool.query(
      `INSERT INTO course_enrollments (course_id, student_id, request_message, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [courseId, studentId, message || null]
    );

    await createAuditLog(studentId, 'enrollment_request', {
      course_id: courseId,
      course_title: courseCheck.rows[0].title
    });

    res.status(201).json({
      message: 'Kayıt isteğiniz gönderildi',
      enrollment: result.rows[0]
    });
  } catch (error) {
    console.error('Request enrollment hatası:', error);
    res.status(500).json({ error: 'Kayıt isteği gönderilirken bir hata oluştu' });
  }
};

// Öğrenci: Kendi kayıt durumlarını görüntüle
const getMyEnrollments = async (req, res) => {
  try {
    const studentId = req.user.id;

    const result = await pool.query(
      `SELECT 
        ce.id,
        ce.status,
        ce.request_message,
        ce.rejection_reason,
        ce.requested_at,
        ce.reviewed_at,
        c.id as course_id,
        c.title as course_title,
        c.description as course_description,
        u.name as instructor_name
      FROM course_enrollments ce
      JOIN courses c ON ce.course_id = c.id
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE ce.student_id = $1
      ORDER BY ce.requested_at DESC`,
      [studentId]
    );

    res.json({ enrollments: result.rows });
  } catch (error) {
    console.error('Get my enrollments hatası:', error);
    res.status(500).json({ error: 'Kayıtlar getirilirken bir hata oluştu' });
  }
};

// Öğrenci: Kayıt isteğini iptal et
const cancelEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const studentId = req.user.id;

    // Kayıt isteği var mı ve öğrenciye mi ait kontrol et
    const enrollment = await pool.query(
      `SELECT ce.*, c.title as course_title 
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       WHERE ce.id = $1 AND ce.student_id = $2`,
      [enrollmentId, studentId]
    );

    if (enrollment.rows.length === 0) {
      return res.status(404).json({ error: 'Kayıt isteği bulunamadı' });
    }

    if (enrollment.rows[0].status !== 'pending') {
      return res.status(400).json({ error: 'Sadece bekleyen istekler iptal edilebilir' });
    }

    await pool.query('DELETE FROM course_enrollments WHERE id = $1', [enrollmentId]);

    await createAuditLog(studentId, 'enrollment_cancel', {
      course_id: enrollment.rows[0].course_id,
      course_title: enrollment.rows[0].course_title
    });

    res.json({ message: 'Kayıt isteğiniz iptal edildi' });
  } catch (error) {
    console.error('Cancel enrollment hatası:', error);
    res.status(500).json({ error: 'Kayıt isteği iptal edilirken bir hata oluştu' });
  }
};

// Eğitmen: Dersine gelen kayıt isteklerini görüntüle
const getPendingEnrollments = async (req, res) => {
  try {
    const instructorId = req.user.id;
    const { courseId } = req.query;

    let query = `
      SELECT 
        ce.id,
        ce.status,
        ce.request_message,
        ce.requested_at,
        c.id as course_id,
        c.title as course_title,
        u.id as student_id,
        u.name as student_name,
        u.email as student_email
      FROM course_enrollments ce
      JOIN courses c ON ce.course_id = c.id
      JOIN users u ON ce.student_id = u.id
      WHERE c.instructor_id = $1 AND ce.status = 'pending'
    `;

    const params = [instructorId];

    if (courseId) {
      query += ' AND c.id = $2';
      params.push(courseId);
    }

    query += ' ORDER BY ce.requested_at ASC';

    const result = await pool.query(query, params);

    res.json({ enrollments: result.rows });
  } catch (error) {
    console.error('Get pending enrollments hatası:', error);
    res.status(500).json({ error: 'Bekleyen istekler getirilirken bir hata oluştu' });
  }
};

// Eğitmen: Tüm kayıt isteklerini görüntüle (onaylı, reddedilmiş dahil)
const getAllEnrollmentsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const instructorId = req.user.id;

    // Dersin eğitmene ait olduğunu kontrol et
    const courseCheck = await pool.query(
      'SELECT id FROM courses WHERE id = $1 AND instructor_id = $2',
      [courseId, instructorId]
    );

    if (courseCheck.rows.length === 0 && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bu dersin kayıtlarını görüntüleme yetkiniz yok' });
    }

    const result = await pool.query(
      `SELECT 
        ce.id,
        ce.status,
        ce.request_message,
        ce.rejection_reason,
        ce.requested_at,
        ce.reviewed_at,
        u.id as student_id,
        u.name as student_name,
        u.email as student_email
      FROM course_enrollments ce
      JOIN users u ON ce.student_id = u.id
      WHERE ce.course_id = $1
      ORDER BY ce.requested_at DESC`,
      [courseId]
    );

    res.json({ enrollments: result.rows });
  } catch (error) {
    console.error('Get all enrollments hatası:', error);
    res.status(500).json({ error: 'Kayıtlar getirilirken bir hata oluştu' });
  }
};

// Eğitmen: Kayıt isteğini onayla
const approveEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const instructorId = req.user.id;

    // Kayıt isteği ve ders kontrolü
    const enrollment = await pool.query(
      `SELECT ce.*, c.title as course_title, c.instructor_id, u.name as student_name
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       JOIN users u ON ce.student_id = u.id
       WHERE ce.id = $1`,
      [enrollmentId]
    );

    if (enrollment.rows.length === 0) {
      return res.status(404).json({ error: 'Kayıt isteği bulunamadı' });
    }

    const enrollmentData = enrollment.rows[0];

    // Yetki kontrolü
    if (enrollmentData.instructor_id !== instructorId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bu isteği onaylama yetkiniz yok' });
    }

    if (enrollmentData.status !== 'pending') {
      return res.status(400).json({ error: 'Bu istek zaten işlenmiş' });
    }

    // Onayla
    await pool.query(
      `UPDATE course_enrollments 
       SET status = 'approved', reviewed_at = NOW(), reviewed_by = $1
       WHERE id = $2`,
      [instructorId, enrollmentId]
    );

    await createAuditLog(instructorId, 'enrollment_approve', {
      enrollment_id: enrollmentId,
      course_id: enrollmentData.course_id,
      course_title: enrollmentData.course_title,
      student_name: enrollmentData.student_name
    });

    res.json({ message: 'Kayıt isteği onaylandı' });
  } catch (error) {
    console.error('Approve enrollment hatası:', error);
    res.status(500).json({ error: 'Kayıt isteği onaylanırken bir hata oluştu' });
  }
};

// Eğitmen: Kayıt isteğini reddet
const rejectEnrollment = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const { reason } = req.body;
    const instructorId = req.user.id;

    // Kayıt isteği ve ders kontrolü
    const enrollment = await pool.query(
      `SELECT ce.*, c.title as course_title, c.instructor_id, u.name as student_name
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       JOIN users u ON ce.student_id = u.id
       WHERE ce.id = $1`,
      [enrollmentId]
    );

    if (enrollment.rows.length === 0) {
      return res.status(404).json({ error: 'Kayıt isteği bulunamadı' });
    }

    const enrollmentData = enrollment.rows[0];

    // Yetki kontrolü
    if (enrollmentData.instructor_id !== instructorId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bu isteği reddetme yetkiniz yok' });
    }

    if (enrollmentData.status !== 'pending') {
      return res.status(400).json({ error: 'Bu istek zaten işlenmiş' });
    }

    // Reddet
    await pool.query(
      `UPDATE course_enrollments 
       SET status = 'rejected', rejection_reason = $1, reviewed_at = NOW(), reviewed_by = $2
       WHERE id = $3`,
      [reason || null, instructorId, enrollmentId]
    );

    await createAuditLog(instructorId, 'enrollment_reject', {
      enrollment_id: enrollmentId,
      course_id: enrollmentData.course_id,
      course_title: enrollmentData.course_title,
      student_name: enrollmentData.student_name,
      reason: reason
    });

    res.json({ message: 'Kayıt isteği reddedildi' });
  } catch (error) {
    console.error('Reject enrollment hatası:', error);
    res.status(500).json({ error: 'Kayıt isteği reddedilirken bir hata oluştu' });
  }
};

// Eğitmen: Öğrenciyi dersten çıkar
const removeStudent = async (req, res) => {
  try {
    const { enrollmentId } = req.params;
    const instructorId = req.user.id;

    // Kayıt ve ders kontrolü
    const enrollment = await pool.query(
      `SELECT ce.*, c.title as course_title, c.instructor_id, u.name as student_name
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       JOIN users u ON ce.student_id = u.id
       WHERE ce.id = $1`,
      [enrollmentId]
    );

    if (enrollment.rows.length === 0) {
      return res.status(404).json({ error: 'Kayıt bulunamadı' });
    }

    const enrollmentData = enrollment.rows[0];

    // Yetki kontrolü
    if (enrollmentData.instructor_id !== instructorId && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Bu öğrenciyi çıkarma yetkiniz yok' });
    }

    await pool.query('DELETE FROM course_enrollments WHERE id = $1', [enrollmentId]);

    await createAuditLog(instructorId, 'enrollment_remove', {
      enrollment_id: enrollmentId,
      course_id: enrollmentData.course_id,
      course_title: enrollmentData.course_title,
      student_name: enrollmentData.student_name
    });

    res.json({ message: 'Öğrenci dersten çıkarıldı' });
  } catch (error) {
    console.error('Remove student hatası:', error);
    res.status(500).json({ error: 'Öğrenci çıkarılırken bir hata oluştu' });
  }
};

// Bekleyen istek sayısını getir (eğitmen için badge)
const getPendingCount = async (req, res) => {
  try {
    const instructorId = req.user.id;

    const result = await pool.query(
      `SELECT COUNT(*) as count
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       WHERE c.instructor_id = $1 AND ce.status = 'pending'`,
      [instructorId]
    );

    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    console.error('Get pending count hatası:', error);
    res.status(500).json({ error: 'Sayı getirilirken bir hata oluştu' });
  }
};

module.exports = {
  getAvailableCourses,
  requestEnrollment,
  getMyEnrollments,
  cancelEnrollment,
  getPendingEnrollments,
  getAllEnrollmentsByCourse,
  approveEnrollment,
  rejectEnrollment,
  removeStudent,
  getPendingCount
};

