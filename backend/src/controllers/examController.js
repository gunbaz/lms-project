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

const getAllExams = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        e.id, 
        e.title, 
        e.duration_minutes, 
        e.answer_key,
        e.created_at, 
        e.updated_at,
        e.course_id,
        c.title as course_title,
        (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id OR q.course_id = e.course_id) as question_count
      FROM exams e
      LEFT JOIN courses c ON e.course_id = c.id
      ORDER BY e.created_at DESC`
    );

    // Her sınav için answer_key oluştur (yoksa veya güncel değilse)
    for (let exam of result.rows) {
      // answer_key kontrolü - string, boş object veya null olabilir
      let shouldUpdate = false;
      if (!exam.answer_key) {
        shouldUpdate = true;
      } else if (typeof exam.answer_key === 'string') {
        try {
          const parsed = JSON.parse(exam.answer_key);
          shouldUpdate = Object.keys(parsed).length === 0;
        } catch (e) {
          // Parse edilemezse güncelle
          shouldUpdate = true;
        }
      } else if (typeof exam.answer_key === 'object') {
        shouldUpdate = Object.keys(exam.answer_key).length === 0;
      }
      
      if (shouldUpdate && exam.course_id) {
        try {
          const questionsResult = await pool.query(
            `SELECT correct_answer FROM questions 
             WHERE exam_id = $1 OR course_id = $2
             ORDER BY created_at ASC`,
            [exam.id, exam.course_id]
          );
          
          let answerKeyDict = {};
          for (let i = 0; i < questionsResult.rows.length; i++) {
            const q = questionsResult.rows[i];
            let answer = (q.correct_answer || '').toString().toUpperCase().trim();
            
            // "D: cevapd" formatındaysa sadece harfi al
            if (answer.includes(':')) {
              answer = answer.split(':')[0].trim();
            }
            
            if (answer.length > 0) {
              answerKeyDict[String(i + 1)] = answer[0];
            }
          }
          
          if (Object.keys(answerKeyDict).length > 0) {
            await pool.query('UPDATE exams SET answer_key = $1::jsonb WHERE id = $2', [JSON.stringify(answerKeyDict), exam.id]);
            exam.answer_key = answerKeyDict;
          } else {
            exam.answer_key = {};
          }
        } catch (error) {
          console.error(`Answer key update hatası for exam ${exam.id}:`, error);
          // Hata olsa bile devam et
        }
      }
      
      // Eğer answer_key string formatındaysa parse et
      if (typeof exam.answer_key === 'string') {
        try {
          exam.answer_key = JSON.parse(exam.answer_key);
        } catch (e) {
          exam.answer_key = {};
        }
      }
    }

    res.json({ exams: result.rows });
  } catch (error) {
    console.error('Get all exams hatası:', error);
    res.status(500).json({ error: 'Sınavlar getirilirken bir hata oluştu' });
  }
};

const getExamsByCourse = async (req, res) => {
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

    const result = await pool.query(
      `SELECT 
        e.id, 
        e.title, 
        e.duration_minutes, 
        e.created_at, 
        e.updated_at,
        e.course_id
      FROM exams e
      WHERE e.course_id = $1
      ORDER BY e.created_at DESC`,
      [courseId]
    );

    res.json({ exams: result.rows });
  } catch (error) {
    console.error('Get exams by course hatası:', error);
    res.status(500).json({ error: 'Sınavlar getirilirken bir hata oluştu' });
  }
};

const getExamById = async (req, res) => {
  try {
    const examId = req.params.id;

    // Sınavı getir
    const result = await pool.query(
      `SELECT e.*, c.title as course_title 
       FROM exams e 
       LEFT JOIN courses c ON e.course_id = c.id 
       WHERE e.id = $1`,
      [examId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    let exam = result.rows[0];

    // Soru sayısını al (güvenli şekilde)
    try {
      let questionCountQuery;
      let questionCountParams;

      if (exam.course_id) {
        questionCountQuery = 'SELECT COUNT(*) FROM questions WHERE exam_id = $1 OR course_id = $2';
        questionCountParams = [examId, exam.course_id];
      } else {
        questionCountQuery = 'SELECT COUNT(*) FROM questions WHERE exam_id = $1';
        questionCountParams = [examId];
      }

      const questionCount = await pool.query(questionCountQuery, questionCountParams);
      exam.question_count = parseInt(questionCount.rows[0].count) || 0;
    } catch (err) {
      console.error('Soru sayısı alınırken hata:', err);
      exam.question_count = 0;
    }

    // answer_key oluştur (güvenli şekilde)
    if (!exam.answer_key && exam.question_count > 0) {
      try {
        let questionsQuery;
        let questionsParams;

        if (exam.course_id) {
          questionsQuery = `SELECT correct_answer FROM questions 
                           WHERE exam_id = $1 OR course_id = $2
                           ORDER BY created_at ASC`;
          questionsParams = [examId, exam.course_id];
        } else {
          questionsQuery = `SELECT correct_answer FROM questions 
                           WHERE exam_id = $1
                           ORDER BY created_at ASC`;
          questionsParams = [examId];
        }

        const questionsResult = await pool.query(questionsQuery, questionsParams);

        let answerKey = '';

        for (const q of questionsResult.rows) {
          let answer = (q.correct_answer || '').toString().toUpperCase().trim();
          if (answer.includes(':')) {
            answer = answer.split(':')[0].trim();
          }
          if (answer.length > 0) {
            answerKey += answer[0];
          }
        }

        if (answerKey) {
          // answer_key JSONB olarak saklanıyor, string formatını JSONB'ye çevir
          // Eski format: "ABCDA" -> Yeni format: {"1": "A", "2": "B", "3": "C", "4": "D", "5": "A"}
          let answerKeyDict = {};
          for (let i = 0; i < answerKey.length; i++) {
            answerKeyDict[String(i + 1)] = answerKey[i];
          }
          
          await pool.query(
            'UPDATE exams SET answer_key = $1::jsonb WHERE id = $2', 
            [JSON.stringify(answerKeyDict), examId]
          );
          exam.answer_key = answerKeyDict;
        }
      } catch (err) {
        console.error('Answer key oluşturulurken hata:', err);
        // Hata olsa bile devam et
      }
    } else if (exam.answer_key) {
      // Mevcut answer_key'i parse et (string ise JSONB'ye çevir)
      try {
        if (typeof exam.answer_key === 'string') {
          // Eğer string formatındaysa (eski format: "ABCDA")
          if (exam.answer_key.length > 0 && !exam.answer_key.startsWith('{')) {
            let answerKeyDict = {};
            for (let i = 0; i < exam.answer_key.length; i++) {
              answerKeyDict[String(i + 1)] = exam.answer_key[i];
            }
            exam.answer_key = answerKeyDict;
          } else {
            // JSON string ise parse et
            exam.answer_key = JSON.parse(exam.answer_key);
          }
        }
        // JSONB zaten object ise olduğu gibi bırak
      } catch (parseError) {
        console.error('Answer key parse hatası:', parseError);
        exam.answer_key = {};
      }
    } else {
      exam.answer_key = {};
    }

    res.json({ exam });
  } catch (error) {
    console.error('Get exam by ID error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: error.message });
  }
};

const createExam = async (req, res) => {
  try {
    const { course_id, title, duration_minutes, question_count, answer_key, require_seb, proctoring_enabled } = req.body;
    const userId = req.user.id;

    // Validasyon
    if (!course_id || !title || !duration_minutes) {
      return res.status(400).json({
        error: 'Tüm alanlar zorunludur (course_id, title, duration_minutes)',
        required: ['course_id', 'title', 'duration_minutes'],
        received: { course_id: !!course_id, title: !!title, duration_minutes: !!duration_minutes }
      });
    }

    // Cevap anahtarı validasyonu (opsiyonel - sınav oluşturulurken soru yoksa boş olabilir)
    let answerKeyValue = null;
    if (answer_key !== undefined && answer_key !== null) {
      if (typeof answer_key !== 'object' || Object.keys(answer_key).length === 0) {
        return res.status(400).json({
          error: 'Cevap anahtarı geçersiz format. Object olmalı ve en az bir anahtar içermelidir.'
        });
      }
      // Soru sayısı kontrolü
      if (question_count && Object.keys(answer_key).length !== question_count) {
        return res.status(400).json({
          error: `Cevap anahtarı ${question_count} soru için ${question_count} cevap içermelidir`
        });
      }
      answerKeyValue = JSON.stringify(answer_key);
    }

    // Kursun var olup olmadığını ve sahibini kontrol et
    const courseCheck = await pool.query(
      'SELECT instructor_id FROM courses WHERE id = $1',
      [course_id]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Kurs bulunamadı' });
    }

    const courseInstructorId = courseCheck.rows[0].instructor_id;

    // Yetki kontrolü: sadece kurs sahibi veya admin sınav oluşturabilir
    if (req.user.role !== 'admin' && courseInstructorId !== userId) {
      return res.status(403).json({ error: 'Bu kurs için sınav oluşturma yetkiniz yok' });
    }

    // Sınav oluştur
    const result = await pool.query(
      `INSERT INTO exams (course_id, title, duration_minutes, answer_key, require_seb, proctoring_enabled) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, course_id, title, duration_minutes, answer_key, require_seb, proctoring_enabled, created_at, updated_at`,
      [course_id, title, duration_minutes, answerKeyValue, require_seb || false, proctoring_enabled || false]
    );

    const exam = result.rows[0];
    // JSONB'yi parse et
    if (exam.answer_key && typeof exam.answer_key === 'string') {
      try {
        exam.answer_key = JSON.parse(exam.answer_key);
      } catch (e) {
        // Parse hatası olursa olduğu gibi bırak
      }
    }

    // Audit log
    await createAuditLog(userId, 'exam_create', {
      exam_id: exam.id,
      course_id: exam.course_id,
      title: exam.title,
      question_count: answer_key ? Object.keys(answer_key).length : 0
    });

    res.status(201).json({
      message: 'Sınav başarıyla oluşturuldu',
      exam
    });
  } catch (error) {
    console.error('Create exam hatası:', error);
    res.status(500).json({ error: 'Sınav oluşturulurken bir hata oluştu' });
  }
};

const updateExam = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, duration_minutes, question_count, answer_key } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü
    const ownership = await checkExamOwnership(id, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu sınavı güncelleme yetkiniz yok' });
    }

    // Cevap anahtarı validasyonu
    if (answer_key !== undefined) {
      if (typeof answer_key !== 'object' || Object.keys(answer_key).length === 0) {
        return res.status(400).json({
          error: 'Cevap anahtarı geçersiz format'
        });
      }
      // Soru sayısı kontrolü
      if (question_count && Object.keys(answer_key).length !== question_count) {
        return res.status(400).json({
          error: `Cevap anahtarı ${question_count} soru için ${question_count} cevap içermelidir`
        });
      }
    }

    // Güncelleme
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      updateValues.push(title);
    }

    if (duration_minutes !== undefined) {
      updateFields.push(`duration_minutes = $${paramIndex++}`);
      updateValues.push(duration_minutes);
    }

    if (answer_key !== undefined) {
      updateFields.push(`answer_key = $${paramIndex++}`);
      updateValues.push(JSON.stringify(answer_key));
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi' });
    }

    updateValues.push(id);

    const result = await pool.query(
      `UPDATE exams 
       SET ${updateFields.join(', ')}, updated_at = NOW()
       WHERE id = $${paramIndex}
       RETURNING id, course_id, title, duration_minutes, answer_key, created_at, updated_at`,
      updateValues
    );

    const exam = result.rows[0];

    // JSONB'yi parse et
    if (exam.answer_key && typeof exam.answer_key === 'string') {
      exam.answer_key = JSON.parse(exam.answer_key);
    }

    // Audit log
    await createAuditLog(userId, 'exam_update', {
      exam_id: exam.id,
      changes: { title, duration_minutes, question_count: question_count || Object.keys(answer_key || {}).length }
    });

    res.json({
      message: 'Sınav başarıyla güncellendi',
      exam
    });
  } catch (error) {
    console.error('Update exam hatası:', error);
    res.status(500).json({ error: 'Sınav güncellenirken bir hata oluştu' });
  }
};

const deleteExam = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü
    const ownership = await checkExamOwnership(id, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu sınavı silme yetkiniz yok' });
    }

    // Sınav bilgisini al (audit log için)
    const examResult = await pool.query(
      'SELECT title FROM exams WHERE id = $1',
      [id]
    );
    const examTitle = examResult.rows[0].title;

    // Sınav sil (cascade ile sorular da silinir)
    await pool.query('DELETE FROM exams WHERE id = $1', [id]);

    // Audit log
    await createAuditLog(userId, 'exam_delete', {
      exam_id: id,
      title: examTitle
    });

    res.json({ message: 'Sınav başarıyla silindi' });
  } catch (error) {
    console.error('Delete exam hatası:', error);
    res.status(500).json({ error: 'Sınav silinirken bir hata oluştu' });
  }
};

// Instructor'ın kendi sınavlarını getir
const getInstructorExams = async (req, res) => {
  try {
    const instructorId = req.user.id;
    const result = await pool.query(
      `SELECT e.*, c.title as course_title 
       FROM exams e 
       LEFT JOIN courses c ON e.course_id = c.id 
       WHERE c.instructor_id = $1
       ORDER BY e.created_at DESC`,
      [instructorId]
    );
    res.json({ exams: result.rows });
  } catch (error) {
    console.error('Error fetching instructor exams:', error);
    res.status(500).json({ error: 'Sınavlar getirilemedi', details: error.message });
  }
};

// Sınava soru ekle
const addQuestionToExam = async (req, res) => {
  try {
    const { id } = req.params; // exam_id
    const { question_id, order } = req.body;

    const result = await pool.query(
      `INSERT INTO exam_questions (exam_id, question_id, question_order)
             VALUES ($1, $2, $3)
             ON CONFLICT (exam_id, question_id) DO NOTHING
             RETURNING *`,
      [id, question_id, order || 0]
    );

    res.json({ message: 'Soru sınava eklendi', link: result.rows[0] });
  } catch (error) {
    console.error('Add question to exam error:', error);
    res.status(500).json({ error: 'Soru sınava eklenemedi' });
  }
};

// Sınavdan soru çıkar
const removeQuestionFromExam = async (req, res) => {
  try {
    const { id, questionId } = req.params;

    await pool.query(
      `DELETE FROM exam_questions WHERE exam_id = $1 AND question_id = $2`,
      [id, questionId]
    );

    res.json({ message: 'Soru sınavdan çıkarıldı' });
  } catch (error) {
    console.error('Remove question from exam error:', error);
    res.status(500).json({ error: 'Soru sınavdan çıkarılamadı' });
  }
};

// Sınavın sorularını getir
const getExamQuestions = async (req, res) => {
  const startTime = Date.now();
  const { id } = req.params;
  
  console.log(`[getExamQuestions] Başlangıç - ID: ${id}, Tip: ${typeof id}`);
  
  try {
    // UUID format kontrolü
    if (!id || typeof id !== 'string') {
      console.error(`[getExamQuestions] Geçersiz ID formatı: ${id}`);
      return res.status(400).json({ error: 'Geçersiz sınav ID formatı' });
    }

    // UUID formatını kontrol et
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      console.error(`[getExamQuestions] UUID formatı geçersiz: ${id}`);
      return res.status(400).json({ error: 'Geçersiz UUID formatı' });
    }

    console.log(`[getExamQuestions] Step 1: Sınav kontrolü yapılıyor...`);
    
    // Önce sınavın var olup olmadığını kontrol et
    const examCheck = await pool.query(
      'SELECT id, course_id FROM exams WHERE id = $1::uuid',
      [id]
    );

    console.log(`[getExamQuestions] Step 1 tamamlandı - Bulunan satır sayısı: ${examCheck.rows.length}`);

    if (examCheck.rows.length === 0) {
      console.log(`[getExamQuestions] Sınav bulunamadı: ${id}`);
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    const exam = examCheck.rows[0];
    console.log(`[getExamQuestions] Step 2: Sınav bulundu - ID: ${exam?.id}, Course ID: ${exam?.course_id}`);

    // Güvenli erişim ile course_id kontrolü
    if (!exam?.course_id) {
      console.error(`[getExamQuestions] Sınav geçersiz: course_id null - Exam:`, exam);
      return res.status(404).json({ error: 'Sınav geçersiz: course_id bulunamadı' });
    }

    console.log(`[getExamQuestions] Step 3: exam_questions tablosundan sorular çekiliyor...`);
    
    // exam_questions tablosundan soruları çek
    let result;
    try {
      result = await pool.query(
        `SELECT q.*, eq.question_order 
         FROM questions q
         INNER JOIN exam_questions eq ON q.id = eq.question_id
         WHERE eq.exam_id = $1::uuid
         ORDER BY COALESCE(eq.question_order, 999999) ASC, q.created_at ASC`,
        [id]
      );
      console.log(`[getExamQuestions] Step 3 tamamlandı - exam_questions'tan bulunan soru sayısı: ${result.rows.length}`);
    } catch (joinError) {
      console.error(`[getExamQuestions] exam_questions JOIN hatası:`, joinError);
      console.error(`[getExamQuestions] JOIN error stack:`, joinError.stack);
      console.error(`[getExamQuestions] JOIN error details:`, {
        id,
        errorName: joinError.name,
        errorCode: joinError.code,
        errorMessage: joinError.message
      });
      
      // JOIN hatası varsa, hatayı yutma - direkt fırlat
      throw new Error(`exam_questions JOIN hatası: ${joinError.message}`);
    }

    // Eğer exam_questions'tan sonuç yoksa, exam_id veya course_id ile soruları getir
    if (!result || result.rows.length === 0) {
      console.log(`[getExamQuestions] Step 4: exam_questions boş, fallback sorgusu çalışıyor...`);
      
      if (exam.course_id) {
        result = await pool.query(
          `SELECT q.*, NULL as question_order 
           FROM questions q
           WHERE q.exam_id = $1::uuid OR q.course_id = $2::uuid
           ORDER BY COALESCE(q.order_index, 999999) ASC, q.created_at ASC`,
          [id, exam.course_id]
        );
      } else {
        result = await pool.query(
          `SELECT q.*, NULL as question_order 
           FROM questions q
           WHERE q.exam_id = $1::uuid
           ORDER BY COALESCE(q.order_index, 999999) ASC, q.created_at ASC`,
          [id]
        );
      }
      console.log(`[getExamQuestions] Step 4 tamamlandı - Fallback'ten bulunan soru sayısı: ${result.rows.length}`);
    }

    console.log(`[getExamQuestions] Step 5: Sorular parse ediliyor...`);
    
    // Options JSONB'yi parse et ve null değerleri temizle
    const questions = (result?.rows || []).map((q, index) => {
      try {
        const question = { ...q };
        
        // options JSONB parse
        if (question.options !== null && question.options !== undefined) {
          if (typeof question.options === 'string') {
            try {
              question.options = JSON.parse(question.options);
            } catch (parseError) {
              console.warn(`[getExamQuestions] Options parse hatası (question ${question.id}, index ${index}):`, parseError.message);
              question.options = null;
            }
          }
          // JSONB zaten object/array ise olduğu gibi bırak
        } else {
          question.options = null;
        }
        
        // question_order null ise order_index kullan
        if (question.question_order === null || question.question_order === undefined) {
          question.question_order = question.order_index || 0;
        }
        
        return question;
      } catch (qError) {
        console.error(`[getExamQuestions] Soru işleme hatası (index ${index}):`, qError);
        console.error(`[getExamQuestions] Soru stack:`, qError.stack);
        return null;
      }
    }).filter(q => q !== null);

    const duration = Date.now() - startTime;
    console.log(`[getExamQuestions] Başarılı - Süre: ${duration}ms, Soru sayısı: ${questions.length}`);

    res.json({ questions });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`[getExamQuestions] HATA - Süre: ${duration}ms`);
    console.error(`[getExamQuestions] Hata mesajı:`, error.message);
    console.error(`[getExamQuestions] Hata stack:`, error.stack);
    console.error(`[getExamQuestions] Hata detayları:`, {
      id,
      idType: typeof id,
      errorName: error.name,
      errorCode: error.code,
      errorMessage: error.message
    });
    
    res.status(500).json({ 
      error: 'Sorular getirilemedi', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined 
    });
  }
};

// Öğrencinin kayıtlı olduğu derslerin sınavlarını getir
const getStudentExams = async (req, res) => {
  try {
    const studentId = req.user.id;
    
    const result = await pool.query(`
      SELECT e.*, c.title as course_title,
        (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) as question_count,
        (SELECT es.id FROM exam_submissions es WHERE es.exam_id = e.id AND es.student_id = $1) as submission_id,
        (SELECT es.score FROM exam_submissions es WHERE es.exam_id = e.id AND es.student_id = $1) as score,
        (SELECT es.submitted_at FROM exam_submissions es WHERE es.exam_id = e.id AND es.student_id = $1) as submitted_at
      FROM exams e
      JOIN courses c ON e.course_id = c.id
      JOIN course_enrollments ce ON ce.course_id = c.id
      WHERE ce.student_id = $1 AND ce.status = 'approved'
      ORDER BY e.created_at DESC
    `, [studentId]);
    
    res.json({ exams: result.rows });
  } catch (error) {
    console.error('Get student exams error:', error);
    res.status(500).json({ error: error.message });
  }
};


// SEB violation kaydı
const recordViolation = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, timestamp } = req.body;
    const userId = req.user.id;

    // Violations tablosuna kaydet veya log'a yaz
    console.log(`[VIOLATION] Exam: ${id}, User: ${userId}, Type: ${type}, Time: ${timestamp}`);
    
    // Audit log'a kaydet
    await createAuditLog(userId, 'exam_violation', {
      exam_id: id,
      violation_type: type,
      timestamp: timestamp
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Record violation error:', error);
    res.status(500).json({ error: 'İhlal kaydedilemedi' });
  }
};

// Puan hesaplama fonksiyonu
const calculateScore = async (examId, answers) => {
  try {
    // Önce sınavın course_id'sini al
    const examResult = await pool.query('SELECT course_id FROM exams WHERE id = $1', [examId]);
    
    if (examResult.rows.length === 0) return 0;
    
    const courseId = examResult.rows[0].course_id;

    // Soruları çek
    const questionsResult = await pool.query(
      `SELECT id, correct_answer, points, question_type 
       FROM questions 
       WHERE course_id = $1 OR exam_id = $2`,
      [courseId, examId]
    );

    let totalScore = 0;

    for (const question of questionsResult.rows) {
      const studentAnswer = answers[question.id];
      
      if (!studentAnswer) continue;
      
      let normalizedStudent = studentAnswer.toString().toLowerCase().trim();
      let normalizedCorrect = (question.correct_answer || '').toString().toLowerCase().trim();
      
      // Doğru/Yanlış soruları için dönüşüm
      if (question.question_type === 'true_false') {
        // Öğrenci cevabını normalize et
        if (normalizedStudent === 'doğru' || normalizedStudent === 'true' || normalizedStudent === 'a') {
          normalizedStudent = 'dogru';
        } else if (normalizedStudent === 'yanlış' || normalizedStudent === 'yanlis' || normalizedStudent === 'false' || normalizedStudent === 'b') {
          normalizedStudent = 'yanlis';
        }
        
        // Doğru cevabı normalize et
        if (normalizedCorrect === 'doğru' || normalizedCorrect === 'true' || normalizedCorrect === 'a') {
          normalizedCorrect = 'dogru';
        } else if (normalizedCorrect === 'yanlış' || normalizedCorrect === 'yanlis' || normalizedCorrect === 'false' || normalizedCorrect === 'b') {
          normalizedCorrect = 'yanlis';
        }
      }
      
      // Karşılaştır
      if (normalizedStudent === normalizedCorrect) {
        totalScore += parseFloat(question.points) || 1;
      }
    }

    return totalScore;
  } catch (error) {
    console.error('Calculate score error:', error);
    return 0;
  }
};

// Sınav gönderme
const submitExam = async (req, res) => {
  try {
    const examId = req.params.id;
    const studentId = req.user.id;
    const { answers, violations, submittedAt } = req.body;

    // Mevcut submission var mı kontrol et
    const existing = await pool.query(
      'SELECT id FROM exam_submissions WHERE exam_id = $1 AND student_id = $2',
      [examId, studentId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Bu sınav zaten gönderilmiş' });
    }

    // Sınavın var olup olmadığını kontrol et
    const examCheck = await pool.query(
      'SELECT id, course_id, duration_minutes FROM exams WHERE id = $1',
      [examId]
    );

    if (examCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    // Öğrencinin bu kursa kayıtlı olup olmadığını kontrol et
    const enrollmentCheck = await pool.query(
      `SELECT id FROM course_enrollments 
       WHERE student_id = $1 AND course_id = $2 AND status = 'approved'`,
      [studentId, examCheck.rows[0].course_id]
    );

    if (enrollmentCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Bu sınava girmek için kursa kayıtlı olmanız gerekiyor' });
    }

    // Otomatik puanlama yap
    const score = await calculateScore(examId, answers);

    // Yeni submission oluştur
    const result = await pool.query(
      `INSERT INTO exam_submissions (exam_id, student_id, answers, violations, score, submitted_at, graded_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [
        examId, 
        studentId, 
        JSON.stringify(answers), 
        JSON.stringify(violations || []), 
        score,
        submittedAt || new Date()
      ]
    );

    // Audit log
    await createAuditLog(studentId, 'exam_submit', {
      exam_id: examId,
      submission_id: result.rows[0].id,
      score: score,
      violations_count: violations ? violations.length : 0,
      submitted_at: submittedAt
    });

    // Violations varsa kaydet
    if (violations && violations.length > 0) {
      violations.forEach((violation) => {
        console.log(`[VIOLATION] Exam: ${examId}, User: ${studentId}, Type: ${violation.type}, Time: ${violation.timestamp}`);
      });
    }

    res.json({ 
      success: true, 
      submission: result.rows[0], 
      score 
    });
  } catch (error) {
    console.error('Submit error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Sınav sonuçlarını getir
const getExamResults = async (req, res) => {
  try {
    const examId = req.params.id;
    const studentId = req.user.id;

    const result = await pool.query(`
      SELECT es.*, e.title as exam_title,
        (SELECT SUM(points) FROM questions WHERE exam_id = e.id) as total_points
      FROM exam_submissions es
      JOIN exams e ON es.exam_id = e.id
      WHERE es.exam_id = $1 AND es.student_id = $2
    `, [examId, studentId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Sonuç bulunamadı' });
    }

    const submission = result.rows[0];
    
    // JSONB alanları parse et
    if (submission.answers && typeof submission.answers === 'string') {
      try {
        submission.answers = JSON.parse(submission.answers);
      } catch (e) {
        // Parse edilemezse olduğu gibi bırak
      }
    }
    
    if (submission.violations && typeof submission.violations === 'string') {
      try {
        submission.violations = JSON.parse(submission.violations);
      } catch (e) {
        submission.violations = [];
      }
    }

    res.json(submission);
  } catch (error) {
    console.error('Get exam results error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Proctoring video upload
const uploadProctoringVideo = async (req, res) => {
  try {
    const { examId } = req.body;
    const userId = req.user.id;
    const videoPath = req.file ? req.file.path : null;

    if (!videoPath) {
      return res.status(400).json({ error: 'Video dosyası bulunamadı' });
    }

    if (!examId) {
      return res.status(400).json({ error: 'Exam ID gerekli' });
    }

    // Veritabanına kaydet
    const result = await pool.query(
      'INSERT INTO proctoring_videos (exam_id, student_id, video_path, created_at) VALUES ($1, $2, $3, NOW()) RETURNING id',
      [examId, userId, videoPath]
    );

    // Audit log
    await createAuditLog(userId, 'proctoring_video_upload', {
      exam_id: examId,
      video_id: result.rows[0].id,
      video_path: videoPath
    });

    res.json({ 
      success: true, 
      message: 'Proctoring video başarıyla yüklendi',
      video_id: result.rows[0].id,
      path: videoPath 
    });
  } catch (error) {
    console.error('Upload proctoring video error:', error);
    res.status(500).json({ error: 'Proctoring video yüklenemedi: ' + error.message });
  }
};

// Öğretmen için: Sınava ait tüm öğrenci teslimlerini getir
const getExamSubmissions = async (req, res) => {
  try {
    const { examId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Sınavın var olup olmadığını ve yetki kontrolü
    const ownership = await checkExamOwnership(examId, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu sınavın sonuçlarını görme yetkiniz yok' });
    }

    // Sınav bilgilerini al
    const examResult = await pool.query(
      `SELECT e.*, c.title as course_title 
       FROM exams e 
       LEFT JOIN courses c ON e.course_id = c.id 
       WHERE e.id = $1`,
      [examId]
    );

    if (examResult.rows.length === 0) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    const exam = examResult.rows[0];

    // Tüm teslimleri getir (öğrenci bilgileriyle birlikte)
    const submissionsResult = await pool.query(
      `SELECT 
        es.id,
        es.student_id,
        es.answers,
        es.score,
        es.manual_score,
        es.teacher_comment,
        es.submitted_at,
        es.graded_at,
        es.graded_by,
        u.name as student_name,
        u.email as student_email,
        CASE 
          WHEN es.manual_score IS NOT NULL THEN es.manual_score 
          ELSE es.score 
        END as final_score
       FROM exam_submissions es
       JOIN users u ON es.student_id = u.id
       WHERE es.exam_id = $1
       ORDER BY es.submitted_at DESC`,
      [examId]
    );

    // JSONB alanları parse et
    const submissions = submissionsResult.rows.map(submission => {
      let answers = {};
      if (submission.answers) {
        if (typeof submission.answers === 'string') {
          try {
            answers = JSON.parse(submission.answers);
          } catch (e) {
            answers = {};
          }
        } else {
          answers = submission.answers;
        }
      }

      return {
        ...submission,
        answers,
        final_score: parseFloat(submission.final_score) || 0,
        score: parseFloat(submission.score) || 0,
        manual_score: submission.manual_score ? parseFloat(submission.manual_score) : null
      };
    });

    // Sınıf ortalamasını hesapla
    const avgScore = submissions.length > 0
      ? submissions.reduce((sum, s) => sum + (s.final_score || 0), 0) / submissions.length
      : 0;

    res.json({
      exam: {
        id: exam.id,
        title: exam.title,
        course_title: exam.course_title,
        duration_minutes: exam.duration_minutes,
        created_at: exam.created_at
      },
      submissions,
      total_submissions: submissions.length,
      average_score: parseFloat(avgScore.toFixed(2))
    });
  } catch (error) {
    console.error('Get exam submissions error:', error);
    res.status(500).json({ error: 'Teslimler getirilemedi: ' + error.message });
  }
};

// Öğretmen için: Tek bir teslimatın detaylarını getir
const getSubmissionDetail = async (req, res) => {
  try {
    const { examId, submissionId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Yetki kontrolü
    const ownership = await checkExamOwnership(examId, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu teslimatı görme yetkiniz yok' });
    }

    // Teslimatı getir
    const submissionResult = await pool.query(
      `SELECT 
        es.*,
        u.name as student_name,
        u.email as student_email,
        e.title as exam_title,
        e.answer_key,
        c.title as course_title
       FROM exam_submissions es
       JOIN users u ON es.student_id = u.id
       JOIN exams e ON es.exam_id = e.id
       LEFT JOIN courses c ON e.course_id = c.id
       WHERE es.id = $1 AND es.exam_id = $2`,
      [submissionId, examId]
    );

    if (submissionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Teslimat bulunamadı' });
    }

    const submission = submissionResult.rows[0];

    // JSONB alanları parse et
    let answers = {};
    if (submission.answers) {
      if (typeof submission.answers === 'string') {
        try {
          answers = JSON.parse(submission.answers);
        } catch (e) {
          answers = {};
        }
      } else {
        answers = submission.answers;
      }
    }

    let answerKey = {};
    if (submission.answer_key) {
      if (typeof submission.answer_key === 'string') {
        try {
          answerKey = JSON.parse(submission.answer_key);
        } catch (e) {
          answerKey = {};
        }
      } else {
        answerKey = submission.answer_key;
      }
    }

    // Soruları getir
    const questionsResult = await pool.query(
      `SELECT q.*, eq.question_order 
       FROM questions q
       LEFT JOIN exam_questions eq ON q.id = eq.question_id
       WHERE q.exam_id = $1 OR q.course_id = (SELECT course_id FROM exams WHERE id = $1)
       ORDER BY COALESCE(eq.question_order, q.order_index, 999999) ASC, q.created_at ASC`,
      [examId]
    );

    const questions = questionsResult.rows.map(q => {
      const questionId = q.id;
      const studentAnswer = answers[questionId];
      const correctAnswer = q.correct_answer;
      
      // Doğru/Yanlış kontrolü
      let isCorrect = false;
      if (studentAnswer && correctAnswer) {
        let normalizedStudent = studentAnswer.toString().toLowerCase().trim();
        let normalizedCorrect = correctAnswer.toString().toLowerCase().trim();
        
        if (q.question_type === 'true_false') {
          if (normalizedStudent === 'doğru' || normalizedStudent === 'true' || normalizedStudent === 'a') {
            normalizedStudent = 'dogru';
          } else if (normalizedStudent === 'yanlış' || normalizedStudent === 'yanlis' || normalizedStudent === 'false' || normalizedStudent === 'b') {
            normalizedStudent = 'yanlis';
          }
          
          if (normalizedCorrect === 'doğru' || normalizedCorrect === 'true' || normalizedCorrect === 'a') {
            normalizedCorrect = 'dogru';
          } else if (normalizedCorrect === 'yanlış' || normalizedCorrect === 'yanlis' || normalizedCorrect === 'false' || normalizedCorrect === 'b') {
            normalizedCorrect = 'yanlis';
          }
        }
        
        isCorrect = normalizedStudent === normalizedCorrect;
      }

      return {
        ...q,
        student_answer: studentAnswer || null,
        is_correct: isCorrect
      };
    });

    res.json({
      submission: {
        id: submission.id,
        student_id: submission.student_id,
        student_name: submission.student_name,
        student_email: submission.student_email,
        score: parseFloat(submission.score) || 0,
        manual_score: submission.manual_score ? parseFloat(submission.manual_score) : null,
        teacher_comment: submission.teacher_comment,
        submitted_at: submission.submitted_at,
        graded_at: submission.graded_at,
        graded_by: submission.graded_by,
        final_score: submission.manual_score ? parseFloat(submission.manual_score) : (parseFloat(submission.score) || 0)
      },
      exam: {
        id: submission.exam_id,
        title: submission.exam_title,
        course_title: submission.course_title
      },
      questions,
      answers
    });
  } catch (error) {
    console.error('Get submission detail error:', error);
    res.status(500).json({ error: 'Teslimat detayı getirilemedi: ' + error.message });
  }
};

// Öğretmen için: Manuel not verme
const updateSubmissionGrade = async (req, res) => {
  try {
    const { examId, submissionId } = req.params;
    const { score, comment } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validasyon
    if (score !== null && score !== undefined) {
      const scoreNum = parseFloat(score);
      if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
        return res.status(400).json({ error: 'Puan 0-100 arasında olmalıdır' });
      }
    }

    // Yetki kontrolü
    const ownership = await checkExamOwnership(examId, userId, userRole);

    if (!ownership.exists) {
      return res.status(404).json({ error: 'Sınav bulunamadı' });
    }

    if (!ownership.canModify) {
      return res.status(403).json({ error: 'Bu teslimatı notlandırma yetkiniz yok' });
    }

    // Teslimatın var olup olmadığını kontrol et
    const submissionCheck = await pool.query(
      'SELECT id FROM exam_submissions WHERE id = $1 AND exam_id = $2',
      [submissionId, examId]
    );

    if (submissionCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Teslimat bulunamadı' });
    }

    // Güncelleme
    const updateFields = [];
    const updateValues = [];
    let paramIndex = 1;

    if (score !== null && score !== undefined) {
      updateFields.push(`manual_score = $${paramIndex++}`);
      updateValues.push(parseFloat(score));
    }

    if (comment !== undefined) {
      updateFields.push(`teacher_comment = $${paramIndex++}`);
      updateValues.push(comment || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'Güncellenecek alan belirtilmedi' });
    }

    updateFields.push(`graded_at = NOW()`);
    updateFields.push(`graded_by = $${paramIndex++}`);
    updateValues.push(userId);

    updateValues.push(submissionId);
    updateValues.push(examId);

    const result = await pool.query(
      `UPDATE exam_submissions 
       SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex} AND exam_id = $${paramIndex + 1}
       RETURNING *`,
      updateValues
    );

    const updatedSubmission = result.rows[0];

    // Audit log
    await createAuditLog(userId, 'exam_manual_grade', {
      exam_id: examId,
      submission_id: submissionId,
      manual_score: score,
      teacher_comment: comment
    });

    res.json({
      message: 'Not başarıyla güncellendi',
      submission: {
        id: updatedSubmission.id,
        score: parseFloat(updatedSubmission.score) || 0,
        manual_score: updatedSubmission.manual_score ? parseFloat(updatedSubmission.manual_score) : null,
        teacher_comment: updatedSubmission.teacher_comment,
        final_score: updatedSubmission.manual_score ? parseFloat(updatedSubmission.manual_score) : (parseFloat(updatedSubmission.score) || 0)
      }
    });
  } catch (error) {
    console.error('Update submission grade error:', error);
    res.status(500).json({ error: 'Not güncellenemedi: ' + error.message });
  }
};

module.exports = {
  getInstructorExams,
  getAllExams,
  createExam,
  updateExam,
  deleteExam,
  addQuestionToExam,
  removeQuestionFromExam,
  getExamQuestions,
  getExamById,
  getExamsByCourse,
  getStudentExams,
  recordViolation,
  submitExam,
  getExamResults,
  uploadProctoringVideo,
  getExamSubmissions,
  getSubmissionDetail,
  updateSubmissionGrade
};
