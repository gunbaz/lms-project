import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { examAPI } from '../services/api';
import { enterExamMode, exitExamMode } from '../utils/sebUtils';
import proctoringService from '../services/proctoringService';
import ProctoringCamera from '../components/ProctoringCamera';

const Exam = () => {
  const { id: examId } = useParams();
  const navigate = useNavigate();
  
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [violations, setViolations] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [examModeActive, setExamModeActive] = useState(false);

  // Load exam data
  useEffect(() => {
    const loadExam = async () => {
      try {
        const examData = await examAPI.getById(examId);
        const questionsData = await examAPI.getQuestions(examId);
        
        setExam(examData.exam || examData);
        setQuestions(questionsData.questions || questionsData || []);
        setTimeLeft((examData.exam || examData).duration_minutes * 60);
        setLoading(false);

        // Enter exam mode if SEB required
        if ((examData.exam || examData).require_seb) {
          const config = {
            examId,
            sebKey: (examData.exam || examData).seb_key || examId,
            allowedUrls: [window.location.origin],
            proctoringEnabled: (examData.exam || examData).proctoring_enabled || false,
          };
          
          await enterExamMode(config);
          setExamModeActive(true);
        }

        // Start proctoring if enabled
        if ((examData.exam || examData).proctoring_enabled) {
          await proctoringService.startRecording(examId, handleViolation);
        }
      } catch (error) {
        console.error('Error loading exam:', error);
        navigate('/');
      }
    };

    loadExam();

    // Cleanup on unmount
    return () => {
      if (examModeActive) {
        exitExamMode();
      }
      proctoringService.stopRecording();
    };
  }, [examId, navigate]);

  // Timer countdown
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
  }, [timeLeft]);

  // Handle violation
  const handleViolation = useCallback((violation) => {
    const newViolation = {
      ...violation,
      examId,
      timestamp: new Date().toISOString(),
    };
    
    setViolations(prev => [...prev, newViolation]);
  }, [examId]);

  // Handle answer change
  const handleAnswerChange = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  // Submit exam
  const handleSubmit = async () => {
    if (submitting) return;
    
    setSubmitting(true);
    
    try {
      // Stop proctoring
      await proctoringService.stopRecording();
      
      // Get all violations
      const allViolations = [
        ...violations,
        ...proctoringService.getViolations(),
      ];
      
      // Submit exam
      await examAPI.submit(examId, answers, allViolations);
      
      // Exit exam mode
      if (examModeActive) {
        await exitExamMode();
      }
      
      // Navigate to results
      navigate('/', { state: { examSubmitted: true } });
    } catch (error) {
      console.error('Error submitting exam:', error);
      alert('Sınav gönderilirken bir hata oluştu. Lütfen tekrar deneyin.');
      setSubmitting(false);
    }
  };

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Sınav yükleniyor...</p>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      {/* Proctoring Camera */}
      {exam?.proctoring_enabled && (
        <ProctoringCamera examId={examId} onViolation={handleViolation} />
      )}

      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white dark:bg-gray-800 shadow-md z-30 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            {exam?.title}
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-300">
              {currentQuestion + 1} / {questions.length}
            </span>
            <div className={`px-4 py-2 rounded-lg font-mono text-lg ${
              timeLeft < 300 ? 'bg-red-600 text-white animate-pulse' : 'bg-blue-600 text-white'
            }`}>
              ⏱️ {formatTime(timeLeft)}
            </div>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="mt-2 max-w-4xl mx-auto">
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Violations indicator */}
      {violations.length > 0 && (
        <div className="fixed top-20 right-4 bg-yellow-500 text-black px-3 py-1 rounded-full text-sm z-40">
          ⚠️ {violations.length} güvenlik ihlali
        </div>
      )}

      {/* Content */}
      <div className="pt-24 pb-24 px-4">
        <div className="max-w-4xl mx-auto">
          {currentQ && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <div className="flex justify-between items-center mb-4">
                <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm">
                  Soru {currentQuestion + 1}
                </span>
                <span className="text-gray-500 dark:text-gray-400 text-sm">
                  {currentQ.points || 1} puan
                </span>
              </div>

              <h2 className="text-xl text-gray-900 dark:text-white mb-6">
                {currentQ.question_text}
              </h2>

              {/* Answer options */}
              <div className="space-y-3">
                {currentQ.question_type === 'multiple_choice' && currentQ.options && (
                  currentQ.options.map((option, index) => (
                    <label
                      key={index}
                      className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                        answers[currentQ.id] === option
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-900'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQ.id}`}
                        value={option}
                        checked={answers[currentQ.id] === option}
                        onChange={() => handleAnswerChange(currentQ.id, option)}
                        className="mr-3"
                      />
                      <span className="text-gray-900 dark:text-white">{option}</span>
                    </label>
                  ))
                )}

                {currentQ.question_type === 'true_false' && (
                  <>
                    <label
                      className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                        answers[currentQ.id] === 'true'
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-900'
                          : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQ.id}`}
                        value="true"
                        checked={answers[currentQ.id] === 'true'}
                        onChange={() => handleAnswerChange(currentQ.id, 'true')}
                        className="mr-3"
                      />
                      <span className="text-gray-900 dark:text-white">Doğru</span>
                    </label>
                    <label
                      className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                        answers[currentQ.id] === 'false'
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-900'
                          : 'border-gray-200 dark:border-gray-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQ.id}`}
                        value="false"
                        checked={answers[currentQ.id] === 'false'}
                        onChange={() => handleAnswerChange(currentQ.id, 'false')}
                        className="mr-3"
                      />
                      <span className="text-gray-900 dark:text-white">Yanlış</span>
                    </label>
                  </>
                )}

                {currentQ.question_type === 'short_answer' && (
                  <textarea
                    value={answers[currentQ.id] || ''}
                    onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                    className="w-full p-4 border-2 border-gray-200 dark:border-gray-700 rounded-lg focus:border-blue-600 focus:outline-none text-gray-900 dark:text-white bg-white dark:bg-gray-800"
                    rows={5}
                    placeholder="Cevabınızı buraya yazın..."
                  />
                )}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="mt-6 flex justify-between">
            <button
              onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
              disabled={currentQuestion === 0}
              className="px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Önceki
            </button>
            
            {currentQuestion < questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestion(prev => prev + 1)}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Sonraki
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Gönderiliyor...' : 'Sınavı Gönder'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Exam;

