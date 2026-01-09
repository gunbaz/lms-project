/**
 * OMR Service - Expo Mobile
 * Backend API ile iletişim kurar
 */

import { OMR_BASE_URL } from './api';
import api from './api';

// OMR API base URL (api.js'den alınır, /api prefix'i kaldırılmalı)
const API_BASE_URL = OMR_BASE_URL.replace('/api', '');

/**
 * Görüntüyü OMR API'sine gönder ve sonuçları al
 * @param {string} imageBase64 - Base64 encoded image
 * @returns {Promise<Object>} OMR sonuçları
 */
export async function processOMR(imageBase64) {
  try {
    const response = await fetch(`${API_BASE_URL}/api/omr/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: imageBase64,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('OMR API Error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * API sağlık kontrolü
 * @returns {Promise<boolean>}
 */
export async function checkOMRService() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    return response.ok;
  } catch (error) {
    console.error('OMR Service check failed:', error);
    return false;
  }
}

/**
 * Cevapları formatlı şekilde döndür
 * @param {Object} omrResult - OMR API sonucu
 * @returns {Array} Formatlanmış cevap listesi
 */
export function formatAnswers(omrResult) {
  if (!omrResult.success || !omrResult.details) {
    return [];
  }

  return omrResult.details.map((detail) => ({
    questionNumber: detail.question,
    answer: detail.selected || '-',
    status: detail.status, // 'answered', 'empty', 'multiple'
  }));
}

/**
 * Okunan cevapları sınavın cevap anahtarıyla karşılaştır
 * @param {string} examId - Sınav ID
 * @param {object} studentAnswers - Okunan cevaplar {"1": "A", "2": "B", ...}
 * @returns {Promise<Object>} Karşılaştırma sonuçları
 */
export async function checkAnswers(examId, studentAnswers) {
  try {
    // Sınav bilgilerini al (cevap anahtarı dahil)
    const response = await api.get(`/exams/${examId}`);
    const exam = response.data.exam;
    
    if (!exam) {
      return { success: false, error: 'Sınav bulunamadı' };
    }
    
    let answerKey = exam.answer_key;
    
    // answer_key string ise parse et
    if (typeof answerKey === 'string') {
      try {
        // "AAAAA" formatında mı kontrol et
        if (!answerKey.startsWith('{')) {
          const temp = {};
          for (let i = 0; i < answerKey.length; i++) {
            temp[String(i + 1)] = answerKey[i].toUpperCase();
          }
          answerKey = temp;
        } else {
          answerKey = JSON.parse(answerKey);
        }
      } catch (e) {
        return { success: false, error: 'Cevap anahtarı okunamadı' };
      }
    }
    
    if (!answerKey || Object.keys(answerKey).length === 0) {
      return { success: false, error: 'Bu sınav için cevap anahtarı tanımlanmamış' };
    }
    
    // Cevapları karşılaştır
    const totalQuestions = Object.keys(answerKey).length;
    let correctCount = 0;
    let wrongCount = 0;
    let emptyCount = 0;
    const details = [];
    
    for (let i = 1; i <= totalQuestions; i++) {
      const questionNum = String(i);
      const correctAnswer = answerKey[questionNum]?.toUpperCase();
      const studentAnswer = studentAnswers[questionNum]?.toUpperCase();
      
      let status = 'wrong';
      if (!studentAnswer || studentAnswer === '-' || studentAnswer === 'X') {
        status = 'empty';
        emptyCount++;
      } else if (studentAnswer === correctAnswer) {
        status = 'correct';
        correctCount++;
      } else {
        status = 'wrong';
        wrongCount++;
      }
      
      details.push({
        question: i,
        studentAnswer: studentAnswer || '-',
        correctAnswer: correctAnswer,
        status: status
      });
    }
    
    const score = Math.round((correctCount / totalQuestions) * 100);
    
    return {
      success: true,
      score: score,
      correctCount: correctCount,
      wrongCount: wrongCount,
      emptyCount: emptyCount,
      totalQuestions: totalQuestions,
      details: details,
      examTitle: exam.title
    };
    
  } catch (error) {
    console.error('Cevap kontrol hatası:', error);
    return {
      success: false,
      error: error.response?.data?.error || error.message || 'Cevaplar kontrol edilirken hata oluştu'
    };
  }
}

export default {
  processOMR,
  checkOMRService,
  formatAnswers,
  checkAnswers,
  API_BASE_URL,
};
