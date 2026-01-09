import api from './api';

/**
 * Haftanın ödevlerini getir
 * @param {string} weekId - Hafta ID
 */
export const getAssignments = async (weekId) => {
  try {
    const response = await api.get(`/weeks/${weekId}/assignments`);
    return response.data.assignments || [];
  } catch (error) {
    throw error.response?.data?.error || 'Ödevler getirilirken bir hata oluştu';
  }
};

/**
 * Ödev oluştur
 * @param {string} weekId - Hafta ID
 * @param {object} data - { title, description, due_date }
 */
export const createAssignment = async (weekId, data) => {
  try {
    const response = await api.post(`/weeks/${weekId}/assignments`, data);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ödev oluşturulurken bir hata oluştu';
  }
};

/**
 * Ödev sil
 * @param {string} assignmentId - Ödev ID
 */
export const deleteAssignment = async (assignmentId) => {
  try {
    const response = await api.delete(`/assignments/${assignmentId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ödev silinirken bir hata oluştu';
  }
};

/**
 * Ödev teslim et
 * @param {string} assignmentId - Ödev ID
 * @param {FormData} formData - FormData (file içermeli)
 */
export const submitAssignment = async (assignmentId, formData) => {
  try {
    const response = await api.post(`/assignments/${assignmentId}/submit`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Ödev teslim edilirken bir hata oluştu';
  }
};

/**
 * Ödev teslimlerini getir (öğretmen için)
 * @param {string} assignmentId - Ödev ID
 */
export const getSubmissions = async (assignmentId) => {
  try {
    const response = await api.get(`/assignments/${assignmentId}/submissions`);
    return response.data.submissions || [];
  } catch (error) {
    throw error.response?.data?.error || 'Teslimler getirilirken bir hata oluştu';
  }
};

/**
 * Kendi teslimimi getir (öğrenci için)
 * @param {string} assignmentId - Ödev ID
 */
export const getMySubmission = async (assignmentId) => {
  try {
    const response = await api.get(`/assignments/${assignmentId}/my-submission`);
    return response.data.submission;
  } catch (error) {
    if (error.response?.status === 404) {
      return null; // Teslim edilmemiş
    }
    throw error.response?.data?.error || 'Teslim getirilirken bir hata oluştu';
  }
};

