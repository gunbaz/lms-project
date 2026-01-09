import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

const ExamResults = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const [resultRes, questionsRes] = await Promise.all([
          api.get(`/exams/${examId}/results`),
          api.get(`/exams/${examId}/questions`)
        ]);
        setResult(resultRes.data);
        setQuestions(questionsRes.data.questions || questionsRes.data || []);
      } catch (error) {
        console.error('Sonuçlar alınamadı:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [examId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Sonuç Bulunamadı</h2>
        <button
          onClick={() => navigate('/my-exams')}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg"
        >
          Sınavlarıma Dön
        </button>
      </div>
    );
  }

  // Cevapları parse et
  const answers = result?.answers ? 
    (typeof result.answers === 'string' ? JSON.parse(result.answers) : result.answers) 
    : {};

  // Doğru cevap kontrolü fonksiyonu
  const checkAnswer = (question, studentAnswer) => {
    if (!studentAnswer) return false;
    
    let normalizedStudent = studentAnswer.toString().toLowerCase().trim();
    let normalizedCorrect = (question.correct_answer || '').toString().toLowerCase().trim();
    
    // Doğru/Yanlış soruları için dönüşüm
    if (question.question_type === 'true_false') {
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
    
    return normalizedStudent === normalizedCorrect;
  };

  // Doğru cevabı formatla
  const formatCorrectAnswer = (question) => {
    const answer = question.correct_answer || '-';
    if (question.question_type === 'true_false') {
      const normalized = answer.toString().toLowerCase().trim();
      if (normalized === 'a' || normalized === 'true' || normalized === 'doğru' || normalized === 'dogru') {
        return 'Doğru';
      } else if (normalized === 'b' || normalized === 'false' || normalized === 'yanlış' || normalized === 'yanlis') {
        return 'Yanlış';
      }
    }
    return answer;
  };

  // Öğrenci cevabını formatla
  const formatStudentAnswer = (question, studentAnswer) => {
    if (!studentAnswer) return 'Cevap verilmedi';
    const answer = studentAnswer.toString();
    if (question.question_type === 'true_false') {
      const normalized = answer.toLowerCase().trim();
      if (normalized === 'a' || normalized === 'true' || normalized === 'doğru' || normalized === 'dogru') {
        return 'Doğru';
      } else if (normalized === 'b' || normalized === 'false' || normalized === 'yanlış' || normalized === 'yanlis') {
        return 'Yanlış';
      }
    }
    return answer;
  };

  // Toplam puan hesapla
  const totalPoints = questions.reduce((sum, q) => sum + (q.points || 1), 0);
  
  // Doğru sayısı
  const correctCount = questions.filter(q => checkAnswer(q, answers[q.id])).length;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Sınav Sonucu
        </h1>
        
        {/* Özet */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Sınav</p>
            <p className="text-xl font-semibold text-gray-900 dark:text-white">{result?.exam_title}</p>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Puan</p>
            <p className="text-3xl font-bold text-green-600">
              {result?.score || 0} / {totalPoints}
            </p>
          </div>
          
          <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Doğru</p>
            <p className="text-2xl font-bold text-purple-600">
              {correctCount} / {questions.length}
            </p>
          </div>
          
          <div className="bg-yellow-50 dark:bg-yellow-900/30 p-4 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">Gönderim</p>
            <p className="text-sm text-gray-900 dark:text-white">
              {result?.submitted_at ? new Date(result.submitted_at).toLocaleString('tr-TR') : '-'}
            </p>
          </div>
        </div>

        {/* Soru Detayları */}
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Soru Detayları</h2>
        <div className="space-y-4">
          {questions.map((question, idx) => {
            const studentAnswer = answers[question.id];
            const isCorrect = checkAnswer(question, studentAnswer);
            const formattedStudentAnswer = formatStudentAnswer(question, studentAnswer);
            const formattedCorrectAnswer = formatCorrectAnswer(question);
            
            return (
              <div 
                key={question.id} 
                className={`p-4 rounded-lg border-2 ${
                  isCorrect 
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20' 
                    : 'border-red-500 bg-red-50 dark:bg-red-900/20'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-gray-900 dark:text-white">
                    Soru {idx + 1}: {question.question_text}
                  </span>
                  <span className={`px-2 py-1 rounded text-sm font-bold ${
                    isCorrect ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
                  }`}>
                    {isCorrect ? `+${question.points || 1}` : '0'} puan
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Senin cevabın:</p>
                    <p className={`font-medium ${isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                      {formattedStudentAnswer}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500">Doğru cevap:</p>
                    <p className="font-medium text-green-600">{formattedCorrectAnswer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={() => navigate('/my-exams')}
          className="w-full mt-8 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700"
        >
          Sınavlarıma Dön
        </button>
      </div>
    </div>
  );
};

export default ExamResults;
