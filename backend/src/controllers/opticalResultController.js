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

// Sınav sahibi kontrolü
const checkExamOwnership = async (examId, userId, userRole) => {
  const result = await pool.query(
    `SELECT c.instructor_id 
     FROM exams e
     JOIN courses c ON e.course_id = c.id
     WHERE e.id = $1`,
    [examId]
  );

  if (result.rows.length === 0) {
    return { exists: false };
  }

  const instructorId = result.rows[0].instructor_id;
  const isOwner = instructorId === userId;
  const isAdmin = userRole === 'admin';

  return { exists: true, isOwner, isAdmin, canModify: isOwner || isAdmin };
};

// Otomatik puanlama
const calculateScore = (questions, answers) => {
  let totalScore = 0;
  let maxScore = 0;
  const questionResults = [];

  questions.forEach((question) => {
    maxScore += question.points;
    const orderIndex = question.order_index.toString();
    const studentAnswer = answers[orderIndex];

    // JSONB options'ı parse et
    let parsedOptions = question.options;
    if (typeof parsedOptions === 'string') {
      try {
        parsedOptions = JSON.parse(parsedOptions);
      } catch (e) {
        parsedOptions = null;
      }
    }

    const isCorrect = studentAnswer && studentAnswer.trim() === question.correct_answer.trim();
    const pointsEarned = isCorrect ? question.points : 0;
    totalScore += pointsEarned;

    questionResults.push({
      question_id: question.id,
      order_index: question.order_index,
      question_text: question.question_text,
      correct_answer: question.correct_answer,
      student_answer: studentAnswer || null,
      is_correct: isCorrect,
      points: question.points,
      points_earned: pointsEarned
    });
  });

  return {
    score: totalScore,
    maxScore: maxScore,
    percentage: maxScore > 0 ? ((totalScore / maxScore) * 100).toFixed(2) : 0,
    questionResults
  };
};

const submitResult = async (req, res) => {
  try {
    const { exam_id, answers } = req.body;
    const studentId = req.user.id;

    // Validasyon
    if (!exam_id || !answers) {
      return res.status(400).json({ 
        error: 'exam_id ve answers zorunludur' 
      });
    }

    if (typeof answers !== 'object' || Array.isArray(answers)) {
      return res.status(400).json({ 
        error: 'answers bir obje olmalıdır (örnek: {"1": "A", "2": "B"})' 
      });
    }

    // Sınavın var olup olmadığını kontrol et
    const examCheck = await pool.query(
      'SELECT id FROM exams WHERE id = $1',
      [exam_id]
    );

    if (examCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    // Duplicate kontrolü: Aynı öğrenci aynı sınava birden fazla sonuç gönderemez
    const duplicateCheck = await pool.query(
      'SELECT id FROM optical_results WHERE exam_id = $1 AND student_id = $2',
      [exam_id, studentId]
    );

    if (duplicateCheck.rows.length > 0) {
      return res.status(400).json({ 
        error: 'Bu sınava zaten sonuç gönderdiniz' 
      });
    }

    // Sınavın sorularını çek
    const questionsResult = await pool.query(
      `SELECT 
        id, 
        question_type, 
        question_text, 
        options, 
        correct_answer, 
        points, 
        order_index
      FROM questions
      WHERE exam_id = $1
      ORDER BY order_index ASC`,
      [exam_id]
    );

    if (questionsResult.rows.length === 0) {
      return res.status(400).json({ error: 'Bu sınavda soru bulunamadı' });
    }

    const questions = questionsResult.rows;

    // Puan hesapla
    const scoreResult = calculateScore(questions, answers);

    // Sonucu kaydet
    const result = await pool.query(
      `INSERT INTO optical_results (exam_id, student_id, answers, score) 
       VALUES ($1, $2, $3, $4) 
       RETURNING id, exam_id, student_id, answers, score, scanned_at`,
      [
        exam_id, 
        studentId, 
        JSON.stringify(answers), 
        scoreResult.score
      ]
    );

    const opticalResult = result.rows[0];
    // JSONB'yi parse et
    if (opticalResult.answers) {
      opticalResult.answers = typeof opticalResult.answers === 'string' 
        ? JSON.parse(opticalResult.answers) 
        : opticalResult.answers;
    }

    // Audit log
    await createAuditLog(studentId, 'optical_result_submit', {
      result_id: opticalResult.id,
      exam_id: exam_id,
      score: scoreResult.score,
      max_score: scoreResult.maxScore
    });

    res.status(201).json({
      message: 'Sonuç başarıyla kaydedildi',
      result: opticalResult,
      scoreDetails: {
        score: scoreResult.score,
        maxScore: scoreResult.maxScore,
        percentage: scoreResult.percentage,
        questionResults: scoreResult.questionResults
      }
    });
  } catch (error) {
    console.error('Submit result hatası:', error);
    res.status(500).json({ error: 'Sonuç kaydedilirken bir hata oluştu' });
  }
};

const getResultsByExam = async (req, res) => {
  try {
    const { examId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Sınavın var olup olmadığını kontrol et
    const examCheck = await pool.query(
      'SELECT id FROM exams WHERE id = $1',
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    // Yetki kontrolü: sadece instructor veya admin görebilir
    if (userRole !== 'admin' && userRole !== 'instructor') {
      return res.status(403).json({ error: 'Bu sınavın sonuçlarını görme yetkiniz yok' });
    }

    // Instructor ise sınavın sahibi olmalı
    if (userRole === 'instructor') {
      const ownership = await checkExamOwnership(examId, userId, userRole);
      if (!ownership.canModify) {
        return res.status(403).json({ error: 'Bu sınavın sonuçlarını görme yetkiniz yok' });
      }
    }

    const result = await pool.query(
      `SELECT 
        or.id, 
        or.exam_id, 
        or.student_id, 
        or.answers, 
        or.score, 
        or.scanned_at,
        u.name as student_name,
        u.email as student_email,
        e.title as exam_title
      FROM optical_results or
      JOIN users u ON or.student_id = u.id
      JOIN exams e ON or.exam_id = e.id
      WHERE or.exam_id = $1
      ORDER BY or.scanned_at DESC`,
      [examId]
    );

    // JSONB'yi parse et
    const results = result.rows.map(row => ({
      ...row,
      answers: typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers
    }));

    res.json({ results });
  } catch (error) {
    console.error('Get results by exam hatası:', error);
    res.status(500).json({ error: 'Sonuçlar getirilirken bir hata oluştu' });
  }
};

const getResultsByStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü: öğrenci sadece kendi sonuçlarını görebilir
    if (userRole === 'student' && studentId !== userId) {
      return res.status(403).json({ error: 'Sadece kendi sonuçlarınızı görebilirsiniz' });
    }

    // Öğrencinin var olup olmadığını kontrol et
    const studentCheck = await pool.query(
      'SELECT id FROM users WHERE id = $1',
      [studentId]
    );

    if (studentCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Öğrenci bulunamadı' });
    }

    const result = await pool.query(
      `SELECT 
        or.id, 
        or.exam_id, 
        or.student_id, 
        or.answers, 
        or.score, 
        or.scanned_at,
        e.title as exam_title,
        e.duration_minutes,
        c.title as course_title
      FROM optical_results or
      JOIN exams e ON or.exam_id = e.id
      JOIN courses c ON e.course_id = c.id
      WHERE or.student_id = $1
      ORDER BY or.scanned_at DESC`,
      [studentId]
    );

    // JSONB'yi parse et
    const results = result.rows.map(row => ({
      ...row,
      answers: typeof row.answers === 'string' ? JSON.parse(row.answers) : row.answers
    }));

    res.json({ results });
  } catch (error) {
    console.error('Get results by student hatası:', error);
    res.status(500).json({ error: 'Sonuçlar getirilirken bir hata oluştu' });
  }
};

const getResultById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const result = await pool.query(
      `SELECT 
        or.id, 
        or.exam_id, 
        or.student_id, 
        or.answers, 
        or.score, 
        or.scanned_at,
        u.name as student_name,
        u.email as student_email,
        e.title as exam_title,
        e.duration_minutes,
        c.title as course_title
      FROM optical_results or
      JOIN users u ON or.student_id = u.id
      JOIN exams e ON or.exam_id = e.id
      JOIN courses c ON e.course_id = c.id
      WHERE or.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sonuç bulunamadı' });
    }

    const opticalResult = result.rows[0];

    // Yetki kontrolü: öğrenci sadece kendi sonuçlarını görebilir
    if (userRole === 'student' && opticalResult.student_id !== userId) {
      return res.status(403).json({ error: 'Bu sonucu görme yetkiniz yok' });
    }

    // Instructor ise sınavın sahibi olmalı
    if (userRole === 'instructor') {
      const ownership = await checkExamOwnership(opticalResult.exam_id, userId, userRole);
      if (!ownership.canModify && opticalResult.student_id !== userId) {
        return res.status(403).json({ error: 'Bu sonucu görme yetkiniz yok' });
      }
    }

    // JSONB'yi parse et
    if (opticalResult.answers) {
      opticalResult.answers = typeof opticalResult.answers === 'string' 
        ? JSON.parse(opticalResult.answers) 
        : opticalResult.answers;
    }

    // Soruları ve detaylı puanlamayı getir
    const questionsResult = await pool.query(
      `SELECT 
        id, 
        question_type, 
        question_text, 
        options, 
        correct_answer, 
        points, 
        order_index
      FROM questions
      WHERE exam_id = $1
      ORDER BY order_index ASC`,
      [opticalResult.exam_id]
    );

    const questions = questionsResult.rows;
    const scoreDetails = calculateScore(questions, opticalResult.answers);

    res.json({
      result: opticalResult,
      scoreDetails: {
        score: scoreDetails.score,
        maxScore: scoreDetails.maxScore,
        percentage: scoreDetails.percentage,
        questionResults: scoreDetails.questionResults
      }
    });
  } catch (error) {
    console.error('Get result by id hatası:', error);
    res.status(500).json({ error: 'Sonuç getirilirken bir hata oluştu' });
  }
};

module.exports = {
  submitResult,
  getResultsByExam,
  getResultsByStudent,
  getResultById
};

