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

const getAllCourses = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const offset = parseInt(req.query.offset) || 0;

    const result = await pool.query(
      `SELECT 
        c.id, 
        c.title, 
        c.description,
        c.semester,
        c.zoom_link,
        c.created_at, 
        c.updated_at,
        u.id as instructor_id,
        u.name as instructor_name,
        u.email as instructor_email
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      ORDER BY c.created_at DESC
      LIMIT $1 OFFSET $2`,
      [limit, offset]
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
    console.error('Get all courses hatası:', error);
    res.status(500).json({ error: 'Dersler getirilirken bir hata oluştu' });
  }
};

// Instructor'ın kendi derslerini getir
const getInstructorCourses = async (req, res) => {
  try {
    const instructorId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    const result = await pool.query(
      `SELECT 
        c.id, 
        c.title, 
        c.description,
        c.semester,
        c.zoom_link,
        c.start_date,
        c.end_date,
        c.created_at, 
        c.updated_at,
        u.id as instructor_id,
        u.name as instructor_name,
        u.email as instructor_email
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE c.instructor_id = $1
      ORDER BY c.created_at DESC
      LIMIT $2 OFFSET $3`,
      [instructorId, limit, offset]
    );

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM courses WHERE instructor_id = $1',
      [instructorId]
    );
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
    console.error('Get instructor courses hatası:', error);
    res.status(500).json({ error: 'Dersler getirilirken bir hata oluştu' });
  }
};

// Instructor için dashboard istatistikleri
const getInstructorStats = async (req, res) => {
  try {
    const instructorId = req.user.id;

    // Toplam ders sayısı
    const coursesCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM courses WHERE instructor_id = $1',
      [instructorId]
    );
    const totalCourses = parseInt(coursesCountResult.rows[0].count);

    // Toplam öğrenci sayısı (onaylanmış kayıtlar)
    const studentsCountResult = await pool.query(
      `SELECT COUNT(DISTINCT ce.student_id) as count
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       WHERE c.instructor_id = $1 AND ce.status = 'approved'`,
      [instructorId]
    );
    const totalStudents = parseInt(studentsCountResult.rows[0].count);

    // Bekleyen başvuru sayısı
    const pendingCountResult = await pool.query(
      `SELECT COUNT(*) as count
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       WHERE c.instructor_id = $1 AND ce.status = 'pending'`,
      [instructorId]
    );
    const pendingEnrollments = parseInt(pendingCountResult.rows[0].count);

    res.json({
      totalCourses,
      totalStudents,
      pendingEnrollments
    });
  } catch (error) {
    console.error('Get instructor stats hatası:', error);
    res.status(500).json({ error: 'İstatistikler getirilirken bir hata oluştu' });
  }
};

const getCourseById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        c.id, 
        c.title, 
        c.description,
        c.semester,
        c.zoom_link,
        c.start_date,
        c.end_date,
        c.created_at, 
        c.updated_at,
        u.id as instructor_id,
        u.name as instructor_name,
        u.email as instructor_email
      FROM courses c
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    const course = result.rows[0];
    
    // Erişim kontrolü: Öğrenciler için tarih kontrolü
    const userRole = req.user?.role;
    const userId = req.user?.id;
    
    if (userRole === 'student' && course) {
      const now = new Date();
      const startDate = course.start_date ? new Date(course.start_date) : null;
      const endDate = course.end_date ? new Date(course.end_date) : null;
      
      // Eğitmen veya admin değilse tarih kontrolü yap
      if (course.instructor_id !== userId) {
        if (startDate && now < startDate) {
          course.access_status = 'not_started';
          course.access_message = 'Ders henüz başlamadı';
        } else if (endDate && now > endDate) {
          course.access_status = 'ended';
          course.access_message = 'Ders süresi doldu';
        } else {
          course.access_status = 'active';
        }
      }
    }

    res.json({ course });
  } catch (error) {
    console.error('Get course by id hatası:', error);
    res.status(500).json({ error: 'Ders getirilirken bir hata oluştu' });
  }
};

const createCourse = async (req, res) => {
  try {
    const { title, description, semester, start_date, end_date } = req.body;
    const instructorId = req.user.id;

    // Validasyon
    if (!title) {
      return res.status(400).json({ error: 'Ders başlığı zorunludur' });
    }

    // Dönem zorunlu ve geçerli olmalı
    const validSemesters = ['Güz', 'Bahar', 'Yaz'];
    if (!semester || !validSemesters.includes(semester)) {
      return res.status(400).json({ error: 'Geçerli bir dönem seçiniz (Güz, Bahar, Yaz)' });
    }

    // Tarih validasyonu
    if (start_date && end_date) {
      const startDate = new Date(start_date);
      const endDate = new Date(end_date);
      if (startDate >= endDate) {
        return res.status(400).json({ error: 'Başlangıç tarihi bitiş tarihinden önce olmalıdır' });
      }
    }

    // Ders oluştur
    const result = await pool.query(
      `INSERT INTO courses (title, description, semester, instructor_id, start_date, end_date) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, title, description, semester, instructor_id, start_date, end_date, created_at, updated_at`,
      [title, description || null, semester, instructorId, start_date || null, end_date || null]
    );

    const course = result.rows[0];

    // Audit log
    await createAuditLog(instructorId, 'course_create', {
      course_id: course.id,
      title: course.title,
      semester: course.semester
    });

    // Ders oluşturulunca 12 hafta otomatik oluştur
    try {
      for (let i = 1; i <= 12; i++) {
        await pool.query(
          `INSERT INTO course_weeks (course_id, week_number, title)
           VALUES ($1, $2, $3)`,
          [course.id, i, `${i}. Hafta`]
        );
      }
    } catch (error) {
      console.error('Haftalar oluşturulurken hata:', error);
      // Haftalar oluşturulamazsa da ders oluşturulmuş sayılır
    }

    res.status(201).json({
      message: 'Ders başarıyla oluşturuldu',
      course
    });
  } catch (error) {
    console.error('Create course hatası:', error);
    res.status(500).json({ error: 'Ders oluşturulurken bir hata oluştu' });
  }
};

const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, zoom_link } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Dersin var olup olmadığını ve sahibini kontrol et
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [id]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    const courseInstructorId = courseCheck.rows[0].instructor_id;

    // Yetki kontrolü: sadece sahibi veya admin güncelleyebilir
    if (userRole !== 'admin' && courseInstructorId !== userId) {
      return res.status(403).json({ error: 'Bu dersi güncelleme yetkiniz yok' });
    }

    // Güncelleme
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      updateValues.push(title);
    }

    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex++}`);
      updateValues.push(description);
    }

    if (zoom_link !== undefined) {
      updateFields.push(`zoom_link = $${paramIndex++}`);
      updateValues.push(zoom_link || null);
    }

    // Semester güncellemesi (eğer varsa geçerli olmalı)
    const { semester, start_date, end_date } = req.body;
    if (semester !== undefined) {
      const validSemesters = ['Güz', 'Bahar', 'Yaz'];
      if (!validSemesters.includes(semester)) {
        return res.status(400).json({ error: 'Geçerli bir dönem seçiniz (Güz, Bahar, Yaz)' });
      }
      updateFields.push(`semester = $${paramIndex++}`);
      updateValues.push(semester);
    }

    // Tarih güncellemeleri
    if (start_date !== undefined) {
      updateFields.push(`start_date = $${paramIndex++}`);
      updateValues.push(start_date || null);
    }

    if (end_date !== undefined) {
      updateFields.push(`end_date = $${paramIndex++}`);
      updateValues.push(end_date || null);
    }

    // Tarih validasyonu (her ikisi de varsa)
    if (start_date !== undefined && end_date !== undefined) {
      const startDate = start_date ? new Date(start_date) : null;
      const endDate = end_date ? new Date(end_date) : null;
      if (startDate && endDate && startDate >= endDate) {
        return res.status(400).json({ error: 'Başlangıç tarihi bitiş tarihinden önce olmalıdır' });
      }
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi' });
    }

    updateValues.push(id);

    const result = await pool.query(
      `UPDATE courses 
       SET ${updateFields.join(', ')}, updated_at = NOW()
       WHERE id = $${paramIndex}
       RETURNING id, title, description, semester, zoom_link, start_date, end_date, instructor_id, created_at, updated_at`,
      updateValues
    );

    const course = result.rows[0];

    // Audit log
    await createAuditLog(userId, 'course_update', {
      course_id: course.id,
      title: course.title,
      changes: { title, description, zoom_link }
    });

    res.json({
      message: 'Ders başarıyla güncellendi',
      course
    });
  } catch (error) {
    console.error('Update course hatası:', error);
    res.status(500).json({ error: 'Ders güncellenirken bir hata oluştu' });
  }
};

const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Dersin var olup olmadığını ve sahibini kontrol et
    const courseCheck = await pool.query(
      'SELECT instructor_id, title FROM courses WHERE id = $1',
      [id]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    const courseInstructorId = courseCheck.rows[0].instructor_id;
    const courseTitle = courseCheck.rows[0].title;

    // Yetki kontrolü: sadece sahibi veya admin silebilir
    if (userRole !== 'admin' && courseInstructorId !== userId) {
      return res.status(403).json({ error: 'Bu dersi silme yetkiniz yok' });
    }

    // Ders sil
    await pool.query('DELETE FROM courses WHERE id = $1', [id]);

    // Audit log
    await createAuditLog(userId, 'course_delete', {
      course_id: id,
      title: courseTitle
    });

    res.json({ message: 'Ders başarıyla silindi' });
  } catch (error) {
    console.error('Delete course hatası:', error);
    res.status(500).json({ error: 'Ders silinirken bir hata oluştu' });
  }
};

module.exports = {
  getAllCourses,
  getInstructorCourses,
  getInstructorStats,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};

