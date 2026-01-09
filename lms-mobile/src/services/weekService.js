import api from './api';

/**
 * Dersin haftalarını getir
 * @param {string} courseId - Ders ID
 */
export const getWeeks = async (courseId) => {
  try {
    const response = await api.get(`/courses/${courseId}/weeks`);
    return response.data.weeks || [];
  } catch (error) {
    throw error.response?.data?.error || 'Haftalar getirilirken bir hata oluştu';
  }
};

/**
 * Ders için 12 hafta oluştur
 * @param {string} courseId - Ders ID
 */
export const initWeeks = async (courseId) => {
  try {
    const response = await api.post(`/courses/${courseId}/weeks/init`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Haftalar oluşturulurken bir hata oluştu';
  }
};

/**
 * Haftanın içeriklerini getir
 * @param {string} weekId - Hafta ID
 */
export const getContents = async (weekId) => {
  try {
    const response = await api.get(`/weeks/${weekId}/contents`);
    return response.data.contents || [];
  } catch (error) {
    throw error.response?.data?.error || 'İçerikler getirilirken bir hata oluştu';
  }
};

/**
 * PDF yükle
 * @param {string} weekId - Hafta ID
 * @param {FormData} formData - FormData (file ve title içermeli)
 */
export const uploadPDF = async (weekId, formData) => {
  try {
    const response = await api.post(`/weeks/${weekId}/contents/pdf`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'PDF yüklenirken bir hata oluştu';
  }
};

/**
 * Video yükle (dosya)
 * @param {string} weekId - Hafta ID
 * @param {FormData} formData - FormData (file ve title içermeli)
 */
export const uploadVideo = async (weekId, formData) => {
  try {
    const response = await api.post(`/weeks/${weekId}/contents/video`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Video yüklenirken bir hata oluştu';
  }
};

/**
 * YouTube linki ekle
 * @param {string} weekId - Hafta ID
 * @param {string} title - Başlık
 * @param {string} youtubeUrl - YouTube URL
 */
export const addYouTube = async (weekId, title, youtubeUrl) => {
  try {
    const response = await api.post(`/weeks/${weekId}/contents/youtube`, {
      title,
      youtube_url: youtubeUrl,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'YouTube linki eklenirken bir hata oluştu';
  }
};

/**
 * İçerik sil
 * @param {string} contentId - İçerik ID
 */
export const deleteContent = async (contentId) => {
  try {
    const response = await api.delete(`/contents/${contentId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'İçerik silinirken bir hata oluştu';
  }
};

