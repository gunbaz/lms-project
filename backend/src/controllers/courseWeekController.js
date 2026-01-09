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

// Dersin haftalarını getir (yoksa otomatik oluştur)
const getWeeksByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Önce haftaları kontrol et
    let result = await pool.query(
      `SELECT 
        id,
        course_id,
        week_number,
        title,
        created_at
      FROM course_weeks
      WHERE course_id = $1
      ORDER BY week_number ASC`,
      [courseId]
    );

    // Eğer hafta yoksa otomatik oluştur
    if (result.rows.length === 0) {
      // Dersin var olup olmadığını kontrol et
      const courseCheck = await pool.query(
        'SELECT id FROM courses WHERE id = $1',
        [courseId]
      );

      if (courseCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Ders bulunamadı' });
      }

      // 12 hafta oluştur
      for (let i = 1; i <= 12; i++) {
        await pool.query(
          `INSERT INTO course_weeks (course_id, week_number, title)
           VALUES ($1, $2, $3)`,
          [courseId, i, `${i}. Hafta`]
        );
      }

      // Tekrar haftaları getir
      result = await pool.query(
        `SELECT 
          id,
          course_id,
          week_number,
          title,
          created_at
        FROM course_weeks
        WHERE course_id = $1
        ORDER BY week_number ASC`,
        [courseId]
      );
    }

    res.json({ weeks: result.rows });
  } catch (error) {
    console.error('Get weeks hatası:', error);
    res.status(500).json({ error: 'Haftalar getirilirken bir hata oluştu' });
  }
};

// Ders için 12 hafta otomatik oluştur
const createWeeksForCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    // Ders kontrolü
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [courseId]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Ders bulunamadı' });
    }

    const instructorId = courseCheck.rows[0].instructor_id;
    if (req.user.role !== 'admin' && instructorId !== userId) {
      return res.status(403).json({ error: 'Bu ders için hafta oluşturma yetkiniz yok' });
    }

    // Zaten haftalar var mı kontrol et
    const existingWeeks = await pool.query(
      'SELECT COUNT(*) as count FROM course_weeks WHERE course_id = $1',
      [courseId]
    );

    if (parseInt(existingWeeks.rows[0].count) > 0) {
      return res.status(400).json({ error: 'Bu ders için haftalar zaten oluşturulmuş' });
    }

    // 12 hafta oluştur
    const weeks = [];
    for (let i = 1; i <= 12; i++) {
      const result = await pool.query(
        `INSERT INTO course_weeks (course_id, week_number, title)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [courseId, i, `${i}. Hafta`]
      );
      weeks.push(result.rows[0]);
    }

    await createAuditLog(userId, 'weeks_init', {
      course_id: courseId,
      weeks_count: 12
    });

    res.status(201).json({
      message: '12 hafta başarıyla oluşturuldu',
      weeks
    });
  } catch (error) {
    console.error('Create weeks hatası:', error);
    res.status(500).json({ error: 'Haftalar oluşturulurken bir hata oluştu' });
  }
};

module.exports = {
  getWeeksByCourse,
  createWeeksForCourse,
};

