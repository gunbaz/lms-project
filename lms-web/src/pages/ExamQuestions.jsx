import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import {
    getExamById,
    getExamQuestions,
    addQuestionToExam,
    removeQuestionFromExam
} from '../services/examService';
import {
    getQuestionsByCourse,
    getRandomQuestions
} from '../services/questionService';
import Loading from '../components/Loading';

export default function ExamQuestions() {
    const { t } = useTranslation();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [exam, setExam] = useState(null);
    const [examQuestions, setExamQuestions] = useState([]);
    const [availableQuestions, setAvailableQuestions] = useState([]);
    const [randomCount, setRandomCount] = useState(5);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError('');
            
            // 1. Get Exam Details (to know course_id)
            const examRes = await getExamById(id);
            const examData = examRes.exam || examRes;
            
            if (!examData) {
                setError(t('exams.examNotFound', 'Sınav bulunamadı'));
                return;
            }
            
            setExam(examData);

            // 2. Get Current Exam Questions
            const questionsRes = await getExamQuestions(id);
            const currentQuestions = questionsRes.questions || [];
            setExamQuestions(currentQuestions);

            // 3. Get Available Questions for this Course
            if (examData.course_id) {
                try {
                    const courseQuestionsRes = await getQuestionsByCourse(examData.course_id);
                    // Filter out questions already in exam
                    const all = courseQuestionsRes.questions || [];
                    const currentIds = new Set(currentQuestions.map(q => q.id));
                    setAvailableQuestions(all.filter(q => !currentIds.has(q.id)));
                } catch (courseErr) {
                    console.error('Course questions fetch error:', courseErr);
                    // Course questions hatası kritik değil, devam et
                    setAvailableQuestions([]);
                }
            } else {
                setAvailableQuestions([]);
            }

        } catch (err) {
            console.error('Fetch exam data error:', err);
            const errorMessage = err.response?.data?.error || err.message || t('common.error');
            setError(errorMessage);
            
            // Eğer 404 hatası ise exam'ı null yap
            if (err.response?.status === 404) {
                setExam(null);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = async (questionId) => {
        try {
            await addQuestionToExam(id, questionId);
            fetchData(); // Refresh all lists
        } catch (err) {
            console.error(err);
        }
    };

    const handleRemove = async (questionId) => {
        try {
            await removeQuestionFromExam(id, questionId);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddRandom = async () => {
        try {
            // Logic: Get random from backend, then loop add
            // Ideally backend bulk add to exam would be better, but loop works for MVP
            const res = await getRandomQuestions(exam.course_id, randomCount);
            const randomQs = res.questions || [];

            // Add them one by one (or implementation of bulk add endpoint)
            // For now, simple loop
            for (const q of randomQs) {
                // Check if already in exam locally to avoid error logs, 
                // though backend handles constraint
                const isAlreadyIn = examQuestions.some(eq => eq.id === q.id);
                if (!isAlreadyIn) {
                    await addQuestionToExam(id, q.id);
                }
            }
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) return <Loading />;
    if (!exam) {
        return (
            <div className="p-8">
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <h2 className="text-lg font-semibold text-red-800 dark:text-red-400 mb-2">
                        {t('exams.examNotFound', 'Sınav Bulunamadı')}
                    </h2>
                    <p className="text-red-600 dark:text-red-300">
                        {error || t('exams.examNotFoundDesc', 'Aradığınız sınav bulunamadı veya erişim yetkiniz yok.')}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col gap-4">
            {/* Error Message */}
            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p className="text-red-600 dark:text-red-300">{error}</p>
                </div>
            )}
            
            {/* Header */}
            <div className="flex justify-between items-center bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 shrink-0">
                <div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">{exam.title}</h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm">
                        {t('exams.questionsInExam', 'Sınavdaki Sorular')}: {examQuestions.length}
                    </p>
                </div>
                {/* Random Add Controls */}
                <div className="flex items-center gap-2">
                    <input
                        type="number"
                        min="1"
                        max="50"
                        value={randomCount}
                        onChange={e => setRandomCount(parseInt(e.target.value) || 5)}
                        className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white w-20 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    <button 
                        onClick={handleAddRandom} 
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                        {t('exams.addRandomQuestions', 'Rastgele Soru Ekle')}
                    </button>
                </div>
            </div>

            {/* Split View */}
            <div className="flex gap-4 flex-1 min-h-0">
                {/* Available Questions (Left) */}
                <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col min-h-0">
                    <h2 className="p-4 font-bold border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 sticky top-0">
                        {t('exams.availableQuestions', 'Mevcut Sorular')} ({availableQuestions.length})
                    </h2>
                    <div className="overflow-y-auto flex-1 p-2 space-y-2">
                        {availableQuestions.length === 0 ? (
                            <p className="text-center text-gray-400 dark:text-gray-500 mt-4">{t('common.noData', 'Veri bulunamadı')}</p>
                        ) : availableQuestions.map(q => (
                            <div 
                                key={q.id} 
                                className="p-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center group transition-colors"
                            >
                                <div className="pr-4 flex-1 min-w-0">
                                    <p className="font-medium truncate text-gray-900 dark:text-white">{q.question_text}</p>
                                    <div className="flex items-center gap-2 mt-1">
                                        <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                                            {q.question_type}
                                        </span>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            {q.points} {t('questionBank.points', 'Puan')}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleAdd(q.id)}
                                    className="text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 p-2 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Exam Questions (Right) */}
                <div className="flex-1 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-blue-200 dark:border-blue-800 flex flex-col min-h-0">
                    <h2 className="p-4 font-bold border-b border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 sticky top-0">
                        {t('exams.questionsInExam', 'Sınavdaki Sorular')} ({examQuestions.length})
                    </h2>
                    <div className="overflow-y-auto flex-1 p-2 space-y-2">
                        {examQuestions.length === 0 ? (
                            <p className="text-center text-gray-400 dark:text-gray-500 mt-4">{t('common.noData', 'Veri bulunamadı')}</p>
                        ) : examQuestions.map((q, idx) => (
                            <div 
                                key={q.id} 
                                className="p-3 border border-blue-100 dark:border-blue-800 bg-blue-50/30 dark:bg-blue-900/20 rounded-lg flex justify-between items-center hover:bg-blue-50/50 dark:hover:bg-blue-900/30 transition-colors"
                            >
                                <div className="flex gap-3 items-center flex-1 min-w-0">
                                    <span className="font-bold text-gray-400 dark:text-gray-500 w-6 flex-shrink-0">{idx + 1}.</span>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 dark:text-white truncate">{q.question_text}</p>
                                        <span className="text-xs text-gray-500 dark:text-gray-400">
                                            {q.question_type} - {q.points} {t('questionBank.points', 'pts')}
                                        </span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleRemove(q.id)}
                                    className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 p-2 rounded transition-colors flex-shrink-0"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
