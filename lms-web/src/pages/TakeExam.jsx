import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import SEBGuard from '../components/SEBGuard';
import ProctorCamera from '../components/ProctorCamera';
import { isInSEB } from '../utils/sebConfigGenerator';
import api from '../services/api';

const TakeExam = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [timeLeft, setTimeLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [violations, setViolations] = useState([]);

  // Sınav ve soruları yükle
  useEffect(() => {
    const fetchExam = async () => {
      try {
        const examRes = await api.get(`/exams/${examId}`);
        const examData = examRes.data.exam || examRes.data;
        setExam(examData);
        setTimeLeft(examData.duration_minutes * 60);
        
        // Sınav SEB gerektiriyor mu kontrol et
        if (examData?.require_seb && !isInSEB()) {
          alert('Bu sınava sadece Safe Exam Browser ile girilebilir!');
          navigate('/my-exams');
          return;
        }
        
        const questionsRes = await api.get(`/exams/${examId}/questions`);
        const questionsData = questionsRes.data.questions || questionsRes.data || [];
        setQuestions(Array.isArray(questionsData) ? questionsData : []);
        setLoading(false);
      } catch (error) {
        console.error('Sınav yüklenemedi:', error);
        navigate('/my-exams');
      }
    };
    fetchExam();
  }, [examId, navigate]);

  // Sınavı gönder
  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    
    try {
      await api.post(`/exams/${examId}/submit`, {
        answers,
        violations,
        submittedAt: new Date().toISOString()
      });
      navigate('/my-exams', { state: { submitted: true } });
    } catch (error) {
      console.error('Sınav gönderilemedi:', error);
      setSubmitting(false);
    }
  }, [examId, answers, violations, submitting, navigate]);

  // Geri sayım
  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, handleSubmit]);

  // Güvenlik ihlali callback
  const handleViolation = useCallback((violation) => {
    setViolations(prev => [...prev, violation]);
    // Backend'e ihlali kaydet
    api.post(`/exams/${examId}/violations`, violation).catch(console.error);
  }, [examId]);

  // Cevap değiştir
  const handleAnswer = (questionId, answer) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  // Süre formatla
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Güvenli şekilde currentQ'yu al
  const currentQ = questions.length > 0 && currentQuestion < questions.length 
    ? questions[currentQuestion] 
    : null;

  // Navigasyon fonksiyonları
  const goToNextQuestion = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const goToPrevQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  return (
    <SEBGuard examId={examId} requireSEB={exam?.require_seb} onViolation={handleViolation}>
      <ProctorCamera 
        examId={examId}
        enabled={exam?.proctoring_enabled}
        onViolation={handleViolation}
      />
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
        {/* Üst Bar - Süre ve İlerleme */}
        <div className="fixed top-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-md z-30 px-4 py-3">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
              {exam?.title}
            </h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {currentQuestion + 1} / {questions?.length || 0}
              </span>
              <div className={`px-4 py-2 rounded-lg font-mono text-lg ${
                timeLeft < 300 ? 'bg-red-600 text-white animate-pulse' : 'bg-blue-600 text-white'
              }`}>
                ⏱️ {formatTime(timeLeft)}
              </div>
            </div>
          </div>
        </div>

        {/* Soru İçeriği */}
        <div className="pt-20 pb-24 px-4">
          <div className="max-w-4xl mx-auto">
            {currentQ ? (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                {/* Soru içeriği */}
                <div className="flex justify-between items-center mb-4">
                  <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm">
                    Soru {currentQuestion + 1}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 text-sm">
                    {currentQ.points || 1} puan
                  </span>
                </div>

                <h2 className="text-xl text-gray-900 dark:text-white mb-6">
                  {currentQ.question_text || 'Soru metni yok'}
                </h2>

                {/* Soru tiplerine göre render */}
                {currentQ.question_type === 'true_false' && (
                  <div className="flex gap-4">
                    {['Doğru', 'Yanlış'].map((option) => (
                      <button
                        key={option}
                        onClick={() => handleAnswer(currentQ.id, option)}
                        className={`flex-1 p-4 rounded-lg border-2 font-medium transition-all ${
                          answers[currentQ.id] === option
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30 text-blue-600'
                            : 'border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-gray-400'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}

                {currentQ.question_type === 'multiple_choice' && (
                  <div className="space-y-3">
                    {(() => {
                      // Options'ı parse et (string ise JSON.parse yap)
                      let options = currentQ.options;
                      if (typeof options === 'string') {
                        try {
                          options = JSON.parse(options);
                        } catch (e) {
                          options = [];
                        }
                      }
                      if (!Array.isArray(options)) options = [];
                      
                      return options.length > 0 ? options.map((option, idx) => (
                        <label
                          key={idx}
                          className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                            answers[currentQ.id] === option
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/30'
                              : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${currentQ.id}`}
                            value={option}
                            checked={answers[currentQ.id] === option}
                            onChange={() => handleAnswer(currentQ.id, option)}
                            className="mr-3"
                          />
                          <span className="text-gray-900 dark:text-white">{option}</span>
                        </label>
                      )) : (
                        <p className="text-yellow-500">Bu soru için şık tanımlanmamış</p>
                      );
                    })()}
                  </div>
                )}

                {(currentQ.question_type === 'short_answer' || currentQ.question_type === 'fill_blank') && (
                  <input
                    type="text"
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleAnswer(currentQ.id, e.target.value)}
                    placeholder="Cevabınızı yazın..."
                    className="w-full p-4 border-2 border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                )}

                {currentQ.question_type === 'long_answer' && (
                  <textarea
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleAnswer(currentQ.id, e.target.value)}
                    placeholder="Cevabınızı yazın..."
                    rows={6}
                    className="w-full p-4 border-2 border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                  />
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 text-center py-8">
                <p className="text-gray-500 dark:text-gray-400">Soru yükleniyor...</p>
              </div>
            )}

            {/* Soru Navigasyonu */}
            {questions && questions.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2 justify-center">
                {questions.map((q, idx) => (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestion(idx)}
                  className={`w-10 h-10 rounded-lg font-medium transition-all ${
                    idx === currentQuestion
                      ? 'bg-blue-600 text-white'
                      : answers[q.id]
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {idx + 1}
                </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Alt Bar - Navigasyon ve Gönder */}
        <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-lg z-30 px-4 py-3">
          <div className="max-w-4xl mx-auto flex items-center justify-between">
            <button
              onClick={goToPrevQuestion}
              disabled={currentQuestion === 0}
              className="px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50"
            >
              ← Önceki
            </button>
            
            {questions && questions.length > 0 && currentQuestion === questions.length - 1 ? (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-8 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Gönderiliyor...' : '✓ Sınavı Bitir'}
              </button>
            ) : (
              <button
                onClick={goToNextQuestion}
                disabled={questions.length === 0 || currentQuestion >= questions.length - 1}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Sonraki →
              </button>
            )}
          </div>
        </div>
      </div>
    </SEBGuard>
  );
};

export default TakeExam;

