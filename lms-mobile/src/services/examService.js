import api from './api';

/**
 * Tüm sınavları getir
 */
export const getAllExams = async () => {
  try {
    const response = await api.get('/exams');
    return response.data.exams || [];
  } catch (error) {
    throw error.response?.data?.error || 'Sınavlar getirilirken bir hata oluştu';
  }
};

/**
 * Bir derse ait sınavları getir
 * @param {string} courseId - Ders ID
 */
export const getExamsByCourse = async (courseId) => {
  try {
    const response = await api.get(`/exams/course/${courseId}`);
    return response.data.exams || [];
  } catch (error) {
    throw error.response?.data?.error || 'Sınavlar getirilirken bir hata oluştu';
  }
};

/**
 * Tek bir sınav detayını getir (sorularıyla birlikte)
 * @param {string} examId - Sınav ID
 */
export const getExamById = async (examId) => {
  try {
    const response = await api.get(`/exams/${examId}`);
    return response.data.exam;
  } catch (error) {
    throw error.response?.data?.error || 'Sınav getirilirken bir hata oluştu';
  }
};

/**
 * Yeni sınav oluştur
 * @param {string} courseId - Ders ID
 * @param {string} title - Sınav başlığı
 * @param {number} durationMinutes - Süre (dakika)
 * @param {number} questionCount - Soru sayısı
 * @param {object} answerKey - Cevap anahtarı {"1": "A", "2": "B", ...}
 */
export const createExam = async (courseId, title, durationMinutes, questionCount, answerKey) => {
  try {
    const response = await api.post('/exams', {
      course_id: courseId,
      title,
      duration_minutes: durationMinutes,
      question_count: questionCount,
      answer_key: answerKey,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Sınav oluşturulurken bir hata oluştu';
  }
};

/**
 * Sınav güncelle
 * @param {string} examId - Sınav ID
 * @param {object} updates - Güncellenecek alanlar {title?, duration_minutes?}
 */
export const updateExam = async (examId, updates) => {
  try {
    const response = await api.put(`/exams/${examId}`, updates);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Sınav güncellenirken bir hata oluştu';
  }
};

/**
 * Sınav sil
 * @param {string} examId - Sınav ID
 */
export const deleteExam = async (examId) => {
  try {
    const response = await api.delete(`/exams/${examId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Sınav silinirken bir hata oluştu';
  }
};

