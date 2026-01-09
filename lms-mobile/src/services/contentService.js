import api from './api';

/**
 * Ders bölümlerini getir
 * @param {string} courseId - Ders ID
 */
export const getSectionsByCourse = async (courseId) => {
  try {
    const response = await api.get(`/content/course/${courseId}/sections`);
    return response.data.sections || [];
  } catch (error) {
    throw error.response?.data?.error || 'Bölümler getirilirken bir hata oluştu';
  }
};

/**
 * Bölüm oluştur
 * @param {string} courseId - Ders ID
 * @param {string} title - Bölüm başlığı (örn: "1. Hafta")
 * @param {number} weekNumber - Hafta numarası
 * @param {string} description - Açıklama (opsiyonel)
 */
export const createSection = async (courseId, title, weekNumber, description = '') => {
  try {
    const response = await api.post(`/content/course/${courseId}/sections`, {
      title,
      week_number: weekNumber,
      description,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Bölüm oluşturulurken bir hata oluştu';
  }
};

/**
 * Bölüm güncelle
 * @param {string} sectionId - Bölüm ID
 * @param {object} updates - Güncellenecek alanlar
 */
export const updateSection = async (sectionId, updates) => {
  try {
    const response = await api.put(`/content/sections/${sectionId}`, updates);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Bölüm güncellenirken bir hata oluştu';
  }
};

/**
 * Bölüm sil
 * @param {string} sectionId - Bölüm ID
 */
export const deleteSection = async (sectionId) => {
  try {
    const response = await api.delete(`/content/sections/${sectionId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Bölüm silinirken bir hata oluştu';
  }
};

/**
 * Bölüm içeriklerini getir
 * @param {string} sectionId - Bölüm ID
 */
export const getContentsBySection = async (sectionId) => {
  try {
    const response = await api.get(`/content/sections/${sectionId}/contents`);
    return response.data.contents || [];
  } catch (error) {
    throw error.response?.data?.error || 'İçerikler getirilirken bir hata oluştu';
  }
};

/**
 * İçerik oluştur
 * @param {string} sectionId - Bölüm ID
 * @param {string} contentType - İçerik tipi ('pdf', 'video', 'link', 'document')
 * @param {string} title - İçerik başlığı
 * @param {string} url - URL (PDF URL, YouTube linki vb.)
 * @param {string} description - Açıklama (opsiyonel)
 */
export const createContent = async (sectionId, contentType, title, url, description = '') => {
  try {
    const response = await api.post(`/content/sections/${sectionId}/contents`, {
      content_type: contentType,
      title,
      url,
      description,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'İçerik oluşturulurken bir hata oluştu';
  }
};

/**
 * İçerik güncelle
 * @param {string} contentId - İçerik ID
 * @param {object} updates - Güncellenecek alanlar
 */
export const updateContent = async (contentId, updates) => {
  try {
    const response = await api.put(`/content/contents/${contentId}`, updates);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'İçerik güncellenirken bir hata oluştu';
  }
};

/**
 * İçerik sil
 * @param {string} contentId - İçerik ID
 */
export const deleteContent = async (contentId) => {
  try {
    const response = await api.delete(`/content/contents/${contentId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'İçerik silinirken bir hata oluştu';
  }
};

/**
 * Not kaydet
 * @param {string} contentId - İçerik ID
 * @param {string} noteText - Not metni
 * @param {number} pageNumber - Sayfa numarası (PDF için, opsiyonel)
 * @param {number} timestampSeconds - Zaman damgası (Video için, opsiyonel)
 */
export const saveNote = async (contentId, noteText, pageNumber = null, timestampSeconds = null) => {
  try {
    const response = await api.post(`/content/contents/${contentId}/notes`, {
      note_text: noteText,
      page_number: pageNumber,
      timestamp_seconds: timestampSeconds,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Not kaydedilirken bir hata oluştu';
  }
};

/**
 * İçerik notlarını getir
 * @param {string} contentId - İçerik ID
 */
export const getNotesByContent = async (contentId) => {
  try {
    const response = await api.get(`/content/contents/${contentId}/notes`);
    return response.data.notes || [];
  } catch (error) {
    throw error.response?.data?.error || 'Notlar getirilirken bir hata oluştu';
  }
};

/**
 * Not sil
 * @param {string} noteId - Not ID
 */
export const deleteNote = async (noteId) => {
  try {
    const response = await api.delete(`/content/notes/${noteId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'Not silinirken bir hata oluştu';
  }
};

/**
 * İndirme kaydı oluştur
 * @param {string} contentId - İçerik ID
 * @param {string} filePath - İndirilen dosyanın yolu (opsiyonel)
 */
export const recordDownload = async (contentId, filePath = null) => {
  try {
    const response = await api.post(`/content/contents/${contentId}/download`, {
      file_path: filePath,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.error || 'İndirme kaydedilirken bir hata oluştu';
  }
};

/**
 * İndirme geçmişini getir
 */
export const getDownloadHistory = async () => {
  try {
    const response = await api.get('/content/downloads');
    return response.data.downloads || [];
  } catch (error) {
    throw error.response?.data?.error || 'İndirme geçmişi getirilirken bir hata oluştu';
  }
};

