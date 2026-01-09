import api from './api';

/**
 * Tüm dersleri getir
 * @param {number} limit - Sayfa başına kayıt sayısı
 * @param {number} offset - Başlangıç pozisyonu
 */
export const getAllCourses = async (limit = 10, offset = 0) => {
  try {
    const response = await api.get('/courses', {
      params: { limit, offset },
    });
    return response.data;
  } catch (error) {
    console.error('getAllCourses error:', error.response?.data || error.message);
    // Daha detaylı hata mesajı
    if (error.response?.status === 401) {
      throw 'Oturum süreniz dolmuş. Lütfen tekrar giriş yapın.';
    } else if (error.response?.status === 403) {
      throw 'Bu işlem için yetkiniz yok.';
    } else if (error.response?.status >= 500) {
      throw 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.';
    } else if (!error.response) {
      throw 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.';
    }
    throw error.response?.data?.error || error.message || 'Dersler getirilirken bir hata oluştu';
  }
};

/**
 * Tek bir ders detayını getir
 * @param {string} courseId - Ders ID
 */
export const getCourseById = async (courseId) => {
  try {
    const response = await api.get(`/courses/${courseId}`);
    return response.data.course;
  } catch (error) {
    throw error.response?.data?.error || 'Ders getirilirken bir hata oluştu';
  }
};

/**
 * Yeni ders oluştur
 * @param {string} title - Ders başlığı
 * @param {string} description - Ders açıklaması
 * @param {string} semester - Dönem (Güz, Bahar, Yaz)
 */
export const createCourse = async (title, description = '', semester) => {
  try {
    const response = await api.post('/courses', {
      title,
      description,
      semester,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ders oluşturulurken bir hata oluştu';
  }
};

/**
 * Ders güncelle
 * @param {string} courseId - Ders ID
 * @param {object} updates - Güncellenecek alanlar {title?, description?}
 */
export const updateCourse = async (courseId, updates) => {
  try {
    const response = await api.put(`/courses/${courseId}`, updates);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ders güncellenirken bir hata oluştu';
  }
};

/**
 * Ders sil
 * @param {string} courseId - Ders ID
 */
export const deleteCourse = async (courseId) => {
  try {
    const response = await api.delete(`/courses/${courseId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ders silinirken bir hata oluştu';
  }
};

