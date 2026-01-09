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

// Soru sahibi kontrolü (exam veya course üzerinden)
const checkQuestionOwnership = async (questionId, userId, userRole) => {
  // Önce sorunun var olup olmadığını kontrol et
  const questionCheck = await pool.query(
    'SELECT exam_id, course_id FROM questions WHERE id = $1',
    [questionId]
  );

  if (questionCheck.rows.length === 0) {
    return { exists: false };
  }

  const question = questionCheck.rows[0];
  let instructorId = null;

  // Eğer exam_id varsa, exam üzerinden kontrol et
  if (question.exam_id) {
    const result = await pool.query(
      `SELECT c.instructor_id 
       FROM exams e
       JOIN courses c ON e.course_id = c.id
       WHERE e.id = $1`,
      [question.exam_id]
    );
    if (result.rows.length > 0) {
      instructorId = result.rows[0].instructor_id;
    }
  }
  
  // Eğer course_id varsa (veya exam_id yoksa), course üzerinden kontrol et
  if (!instructorId && question.course_id) {
    const result = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [question.course_id]
    );
    if (result.rows.length > 0) {
      instructorId = result.rows[0].instructor_id;
    }
  }

  if (!instructorId) {
    return { exists: true, isOwner: false, isAdmin: userRole === 'admin', canModify: userRole === 'admin' };
  }

  const isOwner = instructorId === userId;
  const isAdmin = userRole === 'admin';

  return { exists: true, isOwner, isAdmin, canModify: isOwner || isAdmin };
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

const getQuestionsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;

    // Kursun var olup olmadığını kontrol et
    const courseCheck = await pool.query(
      'SELECT id FROM courses WHERE id = $1',
      [courseId]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kurs bulunamadı' });
    }

    // Kursa ait soruları getir (course_id ile direkt bağlı)
    const result = await pool.query(
      `SELECT 
        q.id, 
        q.exam_id,
        q.course_id,
        q.question_type, 
        q.question_text, 
        q.options, 
        q.correct_answer, 
        q.points, 
        q.order_index,
        q.created_at,
        q.updated_at
      FROM questions q
      WHERE q.course_id = $1
      ORDER BY q.created_at DESC, q.order_index ASC`,
      [courseId]
    );

    res.json({ questions: result.rows });
  } catch (error) {
    console.error('Get questions by course hatası:', error);
    res.status(500).json({ error: 'Sorular getirilirken bir hata oluştu' });
  }
};

const getQuestionsByExam = async (req, res) => {
  try {
    const { examId } = req.params;

    // Sınavın var olup olmadığını kontrol et
    const examCheck = await pool.query(
      'SELECT id FROM exams WHERE id = $1',
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    const result = await pool.query(
      `SELECT 
        id, 
        question_type, 
        question_text, 
        options, 
        correct_answer, 
        points, 
        order_index,
        created_at,
        updated_at
      FROM questions
      WHERE exam_id = $1
      ORDER BY order_index ASC`,
      [examId]
    );

    res.json({ questions: result.rows });
  } catch (error) {
    console.error('Get questions by exam hatası:', error);
    res.status(500).json({ error: 'Sorular getirilirken bir hata oluştu' });
  }
};

const createQuestion = async (req, res) => {
  try {
    const { course_id, question_type, question_text, options, correct_answer, points, order_index } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validasyon - course_id zorunlu (ders bazlı soru bankası)
    if (!course_id || !question_type || !question_text || !correct_answer || correct_answer === '') {
      return res.status(400).json({
        error: 'Tüm zorunlu alanlar doldurulmalıdır (course_id, question_type, question_text, correct_answer)',
        required: ['course_id', 'question_type', 'question_text', 'correct_answer'],
        received: {
          course_id: !!course_id,
          question_type: !!question_type,
          question_text: !!question_text,
          correct_answer: !!correct_answer && correct_answer !== ''
        }
      });
    }

    // Question type kontrolü
    const validTypes = ['multiple_choice', 'true_false', 'fill_blank', 'short_answer', 'matching', 'multiple_answer'];
    if (!validTypes.includes(question_type)) {
      return res.status(400).json({
        error: `Geçersiz soru tipi. Geçerli tipler: ${validTypes.join(', ')}`
      });
    }

    // Options kontrolü - bazı soru tipleri için zorunlu
    let optionsValue = null;
    if (['multiple_choice', 'true_false', 'multiple_answer', 'matching'].includes(question_type)) {
      if (!options) {
        return res.status(400).json({
          error: `${question_type} soruları için options zorunludur`
        });
      }
      // Options string ise parse et, array ise direkt kullan
      if (typeof options === 'string') {
        try {
          optionsValue = JSON.parse(options);
        } catch (e) {
          // String ama JSON değilse, array'e çevirmeye çalış
          optionsValue = options;
        }
      } else if (Array.isArray(options)) {
        optionsValue = options;
      } else if (typeof options === 'object') {
        // Object ise direkt kullan
        optionsValue = options;
      } else {
        return res.status(400).json({
          error: 'Options geçersiz format. Array veya object olmalıdır.'
        });
      }
    }

    // Correct answer validation
    let finalCorrectAnswer = correct_answer;
    if (question_type === 'multiple_answer' && Array.isArray(correct_answer)) {
      finalCorrectAnswer = JSON.stringify(correct_answer);
    } else if (question_type === 'matching') {
      finalCorrectAnswer = JSON.stringify(correct_answer || optionsValue);
    }

    // Course sahibi kontrolü
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [course_id]
    );
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kurs bulunamadı' });
    }
    const courseInstructorId = courseCheck.rows[0].instructor_id;
    if (userRole !== 'admin' && courseInstructorId !== userId) {
      return res.status(403).json({ error: 'Bu kurs için soru ekleme yetkiniz yok' });
    }

    // Order index kontrolü veya otomatik atama (course bazlı sorular için)
    let finalOrderIndex = order_index;
    if (finalOrderIndex === undefined || finalOrderIndex === null) {
      // Course bazlı sorular için order_index 0 olabilir
      finalOrderIndex = 0;
    }

    // Soru oluştur (course_id ile)
    const result = await pool.query(
      `INSERT INTO questions (course_id, question_type, question_text, options, correct_answer, points, order_index) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING id, course_id, question_type, question_text, options, correct_answer, points, order_index, created_at, updated_at`,
      [
        course_id,
        question_type,
        question_text,
        optionsValue ? JSON.stringify(optionsValue) : null,
        finalCorrectAnswer,
        points || 1,
        finalOrderIndex
      ]
    );

    const question = result.rows[0];
    // JSONB'yi parse et
    if (question.options) {
      question.options = typeof question.options === 'string'
        ? JSON.parse(question.options)
        : question.options;
    }

    // Audit log
    await createAuditLog(userId, 'question_create', {
      question_id: question.id,
      course_id: question.course_id,
      question_type: question.question_type
    });

    res.status(201).json({
      message: 'Soru başarıyla oluşturuldu',
      question
    });
  } catch (error) {
    console.error('Create question hatası:', error);
    res.status(500).json({ error: 'Soru oluşturulurken bir hata oluştu' });
  }
};

const updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { question_type, question_text, options, correct_answer, points, order_index } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü
    const ownership = await checkQuestionOwnership(id, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Soru bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu soruyu güncelleme yetkiniz yok' });
    }

    // Güncelleme
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (question_type !== undefined) {
      const validTypes = ['multiple_choice', 'true_false', 'fill_blank', 'short_answer', 'matching', 'multiple_answer'];
      if (!validTypes.includes(question_type)) {
        return res.status(400).json({
          error: `Geçersiz soru tipi. Geçerli tipler: ${validTypes.join(', ')}`
        });
      }
      updateFields.push(`question_type = $${paramIndex++}`);
      updateValues.push(question_type);
    }

    if (question_text !== undefined) {
      updateFields.push(`question_text = $${paramIndex++}`);
      updateValues.push(question_text);
    }

    if (options !== undefined) {
      updateFields.push(`options = $${paramIndex++}`);
      updateValues.push(options ? JSON.stringify(options) : null);
    }

    if (correct_answer !== undefined) {
      updateFields.push(`correct_answer = $${paramIndex++}`);
      updateValues.push(correct_answer);
    }

    if (points !== undefined) {
      updateFields.push(`points = $${paramIndex++}`);
      updateValues.push(points);
    }

    if (order_index !== undefined) {
      updateFields.push(`order_index = $${paramIndex++}`);
      updateValues.push(order_index);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi' });
    }

    updateValues.push(id);

    const result = await pool.query(
      `UPDATE questions 
       SET ${updateFields.join(', ')}, updated_at = NOW()
       WHERE id = $${paramIndex}
       RETURNING id, exam_id, question_type, question_text, options, correct_answer, points, order_index, created_at, updated_at`,
      updateValues
    );

    const question = result.rows[0];
    // JSONB'yi parse et
    if (question.options) {
      question.options = typeof question.options === 'string'
        ? JSON.parse(question.options)
        : question.options;
    }

    // Audit log
    await createAuditLog(userId, 'question_update', {
      question_id: question.id,
      changes: { question_type, question_text, options, correct_answer, points, order_index }
    });

    res.json({
      message: 'Soru başarıyla güncellendi',
      question
    });
  } catch (error) {
    console.error('Update question hatası:', error);
    res.status(500).json({ error: 'Soru güncellenirken bir hata oluştu' });
  }
};

const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü
    const ownership = await checkQuestionOwnership(id, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Soru bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu soruyu silme yetkiniz yok' });
    }

    // Soru bilgisini al (audit log için)
    const questionResult = await pool.query(
      'SELECT question_text, exam_id FROM questions WHERE id = $1',
      [id]
    );
    const questionText = questionResult.rows[0].question_text;
    const examId = questionResult.rows[0].exam_id;

    // Soru sil
    await pool.query('DELETE FROM questions WHERE id = $1', [id]);

    // Audit log
    await createAuditLog(userId, 'question_delete', {
      question_id: id,
      exam_id: examId,
      question_text: questionText
    });

    res.json({ message: 'Soru başarıyla silindi' });
  } catch (error) {
    console.error('Delete question hatası:', error);
    res.status(500).json({ error: 'Soru silinirken bir hata oluştu' });
  }
};

const reorderQuestions = async (req, res) => {
  try {
    const { examId } = req.params;
    const { questionIds } = req.body; // [id1, id2, id3, ...] sıralı array
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validasyon
    if (!questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
      return res.status(400).json({
        error: 'questionIds zorunludur ve array formatında olmalıdır'
      });
    }

    // Sınav sahibi kontrolü
    const ownership = await checkExamOwnership(examId, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu sınavın sorularını yeniden sıralama yetkiniz yok' });
    }

    // Tüm soruların bu sınava ait olduğunu kontrol et
    const questionsCheck = await pool.query(
      'SELECT id FROM questions WHERE exam_id = $1',
      [examId]
    );

    const existingQuestionIds = questionsCheck.rows.map(row => row.id);
    const invalidIds = questionIds.filter(id => !existingQuestionIds.includes(id));

    if (invalidIds.length > 0) {
      return res.status(400).json({
        error: `Geçersiz soru ID'leri: ${invalidIds.join(', ')}`
      });
    }

    // Sıralamayı güncelle
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      for (let i = 0; i < questionIds.length; i++) {
        await client.query(
          'UPDATE questions SET order_index = $1 WHERE id = $2 AND exam_id = $3',
          [i + 1, questionIds[i], examId]
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Audit log
    await createAuditLog(userId, 'question_reorder', {
      exam_id: examId,
      new_order: questionIds
    });

    res.json({
      message: 'Sorular başarıyla yeniden sıralandı',
      questionIds
    });
  } catch (error) {
    console.error('Reorder questions hatası:', error);
    res.status(500).json({ error: 'Sorular yeniden sıralanırken bir hata oluştu' });
  }
};

const bulkCreateQuestions = async (req, res) => {
  try {
    const { course_id, questions } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validasyon - course_id zorunlu (ders bazlı soru bankası)
    if (!course_id || !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        error: 'course_id ve questions (array) zorunludur',
        required: ['course_id', 'questions'],
        received: {
          course_id: !!course_id,
          questions: Array.isArray(questions) ? questions.length : 0
        }
      });
    }

    // Course sahibi kontrolü
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [course_id]
    );
    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kurs bulunamadı' });
    }
    const courseInstructorId = courseCheck.rows[0].instructor_id;
    if (userRole !== 'admin' && courseInstructorId !== userId) {
      return res.status(403).json({ error: 'Bu kurs için soru ekleme yetkiniz yok' });
    }

    // Course bazlı sorular için order_index 0 olabilir
    let currentOrder = 0;

    const client = await pool.connect();
    let successCount = 0;
    let failedCount = 0;
    const errors = [];

    try {
      await client.query('BEGIN');

      for (const [index, q] of questions.entries()) {
        try {
          // Basic validation
          if (!q.question_text || !q.correct_answer || !q.question_type || q.correct_answer === '') {
            throw new Error('Eksik alanlar (question_text, correct_answer, question_type)');
          }

          // Options validation and formatting
          let optionsValue = null;
          if (['multiple_choice', 'true_false', 'multiple_answer', 'matching'].includes(q.question_type)) {
            if (!q.options) {
              throw new Error(`${q.question_type} soruları için options zorunludur`);
            }
            // Options string ise parse et, array ise direkt kullan, object ise direkt kullan
            if (typeof q.options === 'string') {
              try {
                optionsValue = JSON.parse(q.options);
              } catch (e) {
                optionsValue = q.options;
              }
            } else if (Array.isArray(q.options)) {
              optionsValue = q.options;
            } else if (typeof q.options === 'object') {
              optionsValue = q.options;
            } else {
              throw new Error('Options geçersiz format. Array veya object olmalıdır.');
            }
          }

          currentOrder++;

          await client.query(
            `INSERT INTO questions (course_id, question_type, question_text, options, correct_answer, points, order_index) 
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              course_id,
              q.question_type,
              q.question_text,
              optionsValue ? JSON.stringify(optionsValue) : null,
              q.correct_answer,
              q.points || 1,
              currentOrder
            ]
          );
          successCount++;
        } catch (err) {
          failedCount++;
          errors.push({ index: index + 1, error: err.message });
        }
      }

      await client.query('COMMIT');

      // Audit log
      if (successCount > 0) {
        await createAuditLog(userId, 'question_bulk_create', {
          course_id: course_id,
          count: successCount
        });
      }

      res.status(201).json({
        message: 'Toplu soru ekleme tamamlandı',
        summary: {
          total: questions.length,
          success: successCount,
          failed: failedCount,
          errors: errors.length > 0 ? errors : undefined
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Bulk create error:', error);
    res.status(500).json({ error: 'Toplu soru oluşturma hatası' });
  }
};

const getRandomQuestions = async (req, res) => {
  try {
    const { courseId } = req.params;
    const count = parseInt(req.query.count) || 10;

    const result = await pool.query(
      `SELECT * FROM questions 
             WHERE course_id = $1 
             ORDER BY RANDOM() 
             LIMIT $2`,
      [courseId, count]
    );

    res.json({ questions: result.rows });
  } catch (error) {
    console.error('Get random questions error:', error);
    res.status(500).json({ error: 'Rastgele sorular getirilemedi' });
  }
};

module.exports = {
  getQuestionsByCourse,
  getQuestionsByExam,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
  bulkCreateQuestions,
  getRandomQuestions
};
