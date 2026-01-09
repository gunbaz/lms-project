import api from './api';

/**
 * Öğrenci dashboard bilgilerini getir
 */
export const getDashboard = async () => {
  try {
    const response = await api.get('/students/dashboard');
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Dashboard bilgileri alınırken bir hata oluştu';
  }
};

/**
 * Öğrencinin kayıtlı derslerini getir
 * @param {string} semester - Dönem filtresi (opsiyonel)
 * @param {number} year - Yıl filtresi (opsiyonel)
 */
export const getCourses = async (semester = null, year = null) => {
  try {
    const params = {};
    if (semester) params.semester = semester;
    if (year) params.year = year;

    const response = await api.get('/students/courses', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Dersler alınırken bir hata oluştu';
  }
};

/**
 * Öğrencinin sınavlarını ve notlarını getir
 */
export const getExams = async () => {
  try {
    const response = await api.get('/students/exams');
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Sınavlar alınırken bir hata oluştu';
  }
};

/**
 * Öğrencinin not defterini getir
 */
export const getGrades = async () => {
  try {
    const response = await api.get('/students/grades');
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Notlar alınırken bir hata oluştu';
  }
};

/**
 * Öğrenci profil bilgilerini getir
 */
export const getProfile = async () => {
  try {
    const response = await api.get('/students/profile');
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Profil bilgileri alınırken bir hata oluştu';
  }
};

