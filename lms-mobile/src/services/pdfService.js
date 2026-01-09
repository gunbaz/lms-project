import AsyncStorage from '@react-native-async-storage/async-storage';

const BOOKMARK_KEY_PREFIX = '@pdf_bookmark_';

/**
 * PDF yer imini kaydet
 * @param {string} pdfUrl - PDF URL'i
 * @param {number} pageNumber - Sayfa numarası
 */
export const saveBookmark = async (pdfUrl, pageNumber) => {
  try {
    const key = `${BOOKMARK_KEY_PREFIX}${pdfUrl}`;
    await AsyncStorage.setItem(key, JSON.stringify({
      pdfUrl,
      pageNumber,
      timestamp: new Date().toISOString(),
    }));
    return true;
  } catch (error) {
    console.error('Bookmark kaydedilirken hata:', error);
    return false;
  }
};

/**
 * PDF yer imini getir
 * @param {string} pdfUrl - PDF URL'i
 * @returns {object|null} Bookmark objesi veya null
 */
export const getBookmark = async (pdfUrl) => {
  try {
    const key = `${BOOKMARK_KEY_PREFIX}${pdfUrl}`;
    const data = await AsyncStorage.getItem(key);
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Bookmark getirilirken hata:', error);
    return null;
  }
};

/**
 * PDF yer imini sil
 * @param {string} pdfUrl - PDF URL'i
 */
export const deleteBookmark = async (pdfUrl) => {
  try {
    const key = `${BOOKMARK_KEY_PREFIX}${pdfUrl}`;
    await AsyncStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Bookmark silinirken hata:', error);
    return false;
  }
};

/**
 * Tüm yer imlerini getir
 * @returns {array} Bookmark listesi
 */
export const getAllBookmarks = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const bookmarkKeys = keys.filter(key => key.startsWith(BOOKMARK_KEY_PREFIX));
    const bookmarks = await AsyncStorage.multiGet(bookmarkKeys);
    return bookmarks.map(([key, value]) => JSON.parse(value));
  } catch (error) {
    console.error('Bookmarks getirilirken hata:', error);
    return [];
  }
};

