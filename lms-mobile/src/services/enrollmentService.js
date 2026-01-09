import api from './api';

/**
 * Öğrenci: Tüm dersleri getir (kayıt durumu ile birlikte)
 */
export const getAvailableCourses = async (limit = 50, offset = 0) => {
  try {
    const response = await api.get('/enrollments/available-courses', {
      params: { limit, offset }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Dersler getirilirken bir hata oluştu';
  }
};

/**
 * Öğrenci: Derse kayıt isteği gönder
 */
export const requestEnrollment = async (courseId, message = '') => {
  try {
    const response = await api.post(`/enrollments/courses/${courseId}/enroll`, { message });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıt isteği gönderilirken bir hata oluştu';
  }
};

/**
 * Öğrenci: Kendi kayıt durumlarını getir
 */
export const getMyEnrollments = async () => {
  try {
    const response = await api.get('/enrollments/my-enrollments');
    return response.data.enrollments;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıtlar getirilirken bir hata oluştu';
  }
};

/**
 * Öğrenci: Kayıt isteğini iptal et
 */
export const cancelEnrollment = async (enrollmentId) => {
  try {
    const response = await api.delete(`/enrollments/enrollments/${enrollmentId}/cancel`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıt isteği iptal edilirken bir hata oluştu';
  }
};

/**
 * Eğitmen: Bekleyen kayıt isteklerini getir
 */
export const getPendingEnrollments = async (courseId = null) => {
  try {
    const params = courseId ? { courseId } : {};
    const response = await api.get('/enrollments/pending', { params });
    return response.data.enrollments;
  } catch (error) {
    throw error.response?.data?.error || 'Bekleyen istekler getirilirken bir hata oluştu';
  }
};

/**
 * Eğitmen: Bekleyen istek sayısını getir
 */
export const getPendingCount = async () => {
  try {
    const response = await api.get('/enrollments/pending/count');
    return response.data.count;
  } catch (error) {
    throw error.response?.data?.error || 'Sayı getirilirken bir hata oluştu';
  }
};

/**
 * Eğitmen: Derse ait tüm kayıtları getir
 */
export const getEnrollmentsByCourse = async (courseId) => {
  try {
    const response = await api.get(`/enrollments/courses/${courseId}/enrollments`);
    return response.data.enrollments;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıtlar getirilirken bir hata oluştu';
  }
};

/**
 * Eğitmen: Kayıt isteğini onayla
 */
export const approveEnrollment = async (enrollmentId) => {
  try {
    const response = await api.put(`/enrollments/enrollments/${enrollmentId}/approve`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıt isteği onaylanırken bir hata oluştu';
  }
};

/**
 * Eğitmen: Kayıt isteğini reddet
 */
export const rejectEnrollment = async (enrollmentId, reason = '') => {
  try {
    const response = await api.put(`/enrollments/enrollments/${enrollmentId}/reject`, { reason });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Kayıt isteği reddedilirken bir hata oluştu';
  }
};

/**
 * Eğitmen: Öğrenciyi dersten çıkar
 */
export const removeStudent = async (enrollmentId) => {
  try {
    const response = await api.delete(`/enrollments/enrollments/${enrollmentId}/remove`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Öğrenci çıkarılırken bir hata oluştu';
  }
};

