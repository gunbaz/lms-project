const pool = require('../config/db');

// Dashboard - Öğrenci özet bilgileri
const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Öğrenci bilgileri
    const userResult = await pool.query(
      'SELECT name, email, created_at FROM users WHERE id = $1',
      [studentId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Öğrenci bulunamadı' });
    }

    const student = userResult.rows[0];

    // Kayıtlı ders sayısı (onaylanmış dersler)
    const coursesCountResult = await pool.query(
      "SELECT COUNT(*) as count FROM course_enrollments WHERE student_id = $1 AND status = 'approved'",
      [studentId]
    );
    const enrolledCoursesCount = parseInt(coursesCountResult.rows[0].count);

    // Tamamlanan sınav sayısı
    const examsCountResult = await pool.query(
      'SELECT COUNT(DISTINCT exam_id) as count FROM optical_results WHERE student_id = $1',
      [studentId]
    );
    const completedExamsCount = parseInt(examsCountResult.rows[0].count);

    // Genel ortalama (tüm sınav sonuçlarından)
    const avgResult = await pool.query(
      `SELECT 
        AVG(score) as average,
        COUNT(*) as total_exams
      FROM optical_results 
      WHERE student_id = $1`,
      [studentId]
    );
    const average = avgResult.rows[0].average
      ? parseFloat(avgResult.rows[0].average).toFixed(2)
      : null;
    const totalExams = parseInt(avgResult.rows[0].total_exams);

    res.json({
      student: {
        name: student.name,
        email: student.email,
        registrationDate: student.created_at
      },
      statistics: {
        enrolledCourses: enrolledCoursesCount,
        completedExams: completedExamsCount,
        overallAverage: average,
        totalExams: totalExams
      }
    });
  } catch (error) {
    console.error('Get dashboard hatası:', error);
    res.status(500).json({ error: 'Dashboard bilgileri getirilirken bir hata oluştu' });
  }
};

// Öğrencinin kayıtlı dersleri (course_enrollments tablosundan onaylı olanlar)
const getCourses = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Önce course_enrollments tablosundan onaylanmış dersleri al
    const query = `
      SELECT 
        c.id,
        c.title,
        c.description,
        c.zoom_link,
        c.created_at,
        u.name as instructor_name,
        u.email as instructor_email,
        ce.requested_at as enrollment_date,
        ce.reviewed_at as approved_date
      FROM course_enrollments ce
      JOIN courses c ON ce.course_id = c.id
      LEFT JOIN users u ON c.instructor_id = u.id
      WHERE ce.student_id = $1 AND ce.status = 'approved'
      ORDER BY ce.reviewed_at DESC, c.title ASC
    `;

    const result = await pool.query(query, [studentId]);

    res.json({
      courses: result.rows
    });
  } catch (error) {
    console.error('Get courses hatası:', error);
    res.status(500).json({ error: 'Dersler getirilirken bir hata oluştu' });
  }
};

// Öğrencinin sınavları ve notları
const getExams = async (req, res) => {
  try {
    const studentId = req.user.id;

    const result = await pool.query(
      `SELECT 
        opt_res.id as result_id,
        opt_res.exam_id,
        opt_res.score,
        opt_res.scanned_at,
        e.title as exam_title,
        e.duration_minutes,
        e.created_at as exam_created_at,
        c.id as course_id,
        c.title as course_title,
        (
          SELECT SUM(points)
          FROM questions
          WHERE exam_id = e.id
        ) as max_score
      FROM optical_results opt_res
      JOIN exams e ON opt_res.exam_id = e.id
      JOIN courses c ON e.course_id = c.id
      WHERE opt_res.student_id = $1
      ORDER BY opt_res.scanned_at DESC`,
      [studentId]
    );

    // Max score hesaplama (eğer NULL ise)
    const exams = await Promise.all(result.rows.map(async (row) => {
      if (!row.max_score) {
        const maxScoreResult = await pool.query(
          'SELECT SUM(points) as total FROM questions WHERE exam_id = $1',
          [row.exam_id]
        );
        row.max_score = maxScoreResult.rows[0].total || 0;
      }
      return {
        resultId: row.result_id,
        examId: row.exam_id,
        examTitle: row.exam_title,
        courseId: row.course_id,
        courseTitle: row.course_title,
        score: row.score ? parseFloat(row.score) : null,
        maxScore: parseFloat(row.max_score) || 0,
        date: row.scanned_at,
        examCreatedAt: row.exam_created_at,
        durationMinutes: row.duration_minutes
      };
    }));

    res.json({
      exams
    });
  } catch (error) {
    console.error('Get exams hatası:', error);
    res.status(500).json({ error: 'Sınavlar getirilirken bir hata oluştu' });
  }
};

// Harf notu hesaplama fonksiyonu (yüzde skor için)
const getLetterGrade = (percentage) => {
  if (percentage >= 90) return 'AA';
  if (percentage >= 85) return 'BA';
  if (percentage >= 80) return 'BB';
  if (percentage >= 75) return 'CB';
  if (percentage >= 70) return 'CC';
  if (percentage >= 65) return 'DC';
  if (percentage >= 60) return 'DD';
  if (percentage >= 55) return 'FD';
  return 'FF';
};

// Not defteri / Transkript
const getGrades = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Öğrencinin kayıtlı olduğu dersler ve sınav notları
    // Hem optical_results hem de exam_submissions tablosundan veri çek
    const result = await pool.query(`
      SELECT 
        c.id as course_id,
        c.title as course_title,
        e.id as exam_id,
        e.title as exam_title,
        COALESCE(es.score, opt_res.score) as score,
        COALESCE(es.submitted_at, opt_res.scanned_at) as submitted_at,
        es.graded_at,
        (SELECT SUM(points) FROM questions WHERE exam_id = e.id) as total_points
      FROM course_enrollments ce
      JOIN courses c ON ce.course_id = c.id
      LEFT JOIN exams e ON e.course_id = c.id
      LEFT JOIN exam_submissions es ON es.exam_id = e.id AND es.student_id = $1
      LEFT JOIN optical_results opt_res ON opt_res.exam_id = e.id AND opt_res.student_id = $1
      WHERE ce.student_id = $1 AND ce.status = 'approved'
        AND (es.id IS NOT NULL OR opt_res.id IS NOT NULL)
      ORDER BY c.title, e.title
    `, [studentId]);

    // Derslere göre grupla
    const courseMap = {};
    
    for (const row of result.rows) {
      if (!courseMap[row.course_id]) {
        courseMap[row.course_id] = {
          courseId: row.course_id,
          courseTitle: row.course_title,
          exams: []
        };
      }
      
      if (row.exam_id) {
        courseMap[row.course_id].exams.push({
          examId: row.exam_id,
          examTitle: row.exam_title,
          score: row.score ? parseFloat(row.score) : null,
          total_points: row.total_points ? parseFloat(row.total_points) : 100,
          submitted_at: row.submitted_at,
          graded_at: row.graded_at
        });
      }
    }

    // Ders ortalaması hesapla
    const courses = Object.values(courseMap).map(course => {
      const gradedExams = course.exams.filter(e => e.score !== null);
      const average = gradedExams.length > 0
        ? gradedExams.reduce((sum, e) => {
            const percentage = (e.score / e.total_points) * 100;
            return sum + percentage;
          }, 0) / gradedExams.length
        : null;
      
      return {
        ...course,
        courseAverage: average !== null ? Math.round(average * 100) / 100 : null,
        letterGrade: average !== null ? getLetterGrade(average) : null
      };
    });

    // Genel ortalama hesapla
    const allScores = [];
    courses.forEach(course => {
      course.exams.forEach(exam => {
        if (exam.score !== null && exam.total_points > 0) {
          allScores.push((exam.score / exam.total_points) * 100);
        }
      });
    });
    
    const overallAverage = allScores.length > 0
      ? (allScores.reduce((sum, score) => sum + score, 0) / allScores.length).toFixed(2)
      : null;

    res.json({ 
      courses,
      overallAverage: overallAverage ? parseFloat(overallAverage) : null
    });
  } catch (error) {
    console.error('Get grades hatası:', error);
    res.status(500).json({ error: error.message });
  }
};

// Profil bilgileri
const getProfile = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Kullanıcı bilgileri
    const userResult = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [studentId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Öğrenci bulunamadı' });
    }

    const user = userResult.rows[0];

    // Genel ortalama
    const avgResult = await pool.query(
      `SELECT 
        AVG(score) as average,
        COUNT(*) as total_exams
      FROM optical_results 
      WHERE student_id = $1`,
      [studentId]
    );
    const overallAverage = avgResult.rows[0].average
      ? parseFloat(avgResult.rows[0].average).toFixed(2)
      : null;
    const totalExams = parseInt(avgResult.rows[0].total_exams);

    res.json({
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        registrationDate: user.created_at,
        overallAverage: overallAverage ? parseFloat(overallAverage) : null,
        totalExams: totalExams
      }
    });
  } catch (error) {
    console.error('Get profile hatası:', error);
    res.status(500).json({ error: 'Profil bilgileri getirilirken bir hata oluştu' });
  }
};

module.exports = {
  getDashboard,
  getCourses,
  getExams,
  getGrades,
  getProfile
};

