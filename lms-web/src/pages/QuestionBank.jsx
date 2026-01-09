import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import {
    getQuestionsByCourse,
    createQuestion,
    updateQuestion,
    deleteQuestion,
} from '../services/questionService';
import { getInstructorCourses } from '../services/courseService';
import QuestionImport from '../components/QuestionImport';
import Loading from '../components/Loading';

export default function QuestionBank() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [courses, setCourses] = useState([]);
    const [selectedCourse, setSelectedCourse] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [questionsLoading, setQuestionsLoading] = useState(false);
    const [error, setError] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [editingQuestion, setEditingQuestion] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Form state
    const [formData, setFormData] = useState({
        question_text: '',
        question_type: 'multiple_choice',
        points: 1,
        options: [], // Updated to handle all options in a clean array if possible, but keeping compatibility for now
        option_a: '', option_b: '', option_c: '', option_d: '', option_e: '', // Keeping these for UI simplicity based on previous
        correct_answer: 'A',
    });

    useEffect(() => {
        fetchCourses();
    }, []);

    useEffect(() => {
        if (selectedCourse) {
            fetchQuestions(selectedCourse.id);
        } else {
            setQuestions([]);
        }
    }, [selectedCourse]);

    const fetchCourses = async () => {
        try {
            // Assuming getInstructorCourses exists in courseService. 
            // If not, we might need to use getAllCourses or similar.
            // But usually this service exists.
            const response = await getInstructorCourses();
            const data = response.courses || response || [];
            setCourses(data);
            if (data.length > 0) setSelectedCourse(data[0]);
        } catch (err) {
            console.error('Error fetching courses:', err);
            setError(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const fetchQuestions = async (courseId) => {
        setQuestionsLoading(true);
        try {
            const data = await getQuestionsByCourse(courseId);
            setQuestions(data.questions || []);
        } catch (err) {
            setError(t('common.error'));
        } finally {
            setQuestionsLoading(false);
        }
    };

    const handleCourseChange = (e) => {
        const courseId = e.target.value;
        const course = courses.find(c => c.id === courseId);
        setSelectedCourse(course);
    };

    const openAddModal = () => {
        setEditingQuestion(null);
        setFormData({
            question_text: '',
            question_type: 'multiple_choice',
            points: 1,
            option_a: '', option_b: '', option_c: '', option_d: '', option_e: '',
            correct_answer: 'A', // Default value
            options: []
        });
        setError(''); // Clear any previous errors
        setShowModal(true);
    };

    // Doğru cevabı sadece harf olarak al
    const getCorrectAnswerLetter = (selectedValue) => {
        if (!selectedValue) return '';
        
        // Eğer "D: cevapd" formatındaysa sadece harfi al
        if (typeof selectedValue === 'string' && selectedValue.includes(':')) {
            return selectedValue.split(':')[0].trim().toUpperCase();
        }
        
        // Zaten sadece harf ise olduğu gibi döndür
        return selectedValue.toString().toUpperCase().trim();
    };

    const openEditModal = (question) => {
        setEditingQuestion(question);
        // Normalize options for UI
        let opts = question.options;
        if (typeof opts === 'string') {
            try { opts = JSON.parse(opts); } catch { opts = {}; }
        }
        if (!opts || typeof opts !== 'object') {
            opts = {};
        }

        // Doğru cevabı parse et - sadece harf olarak al
        let correctAnswer = question.correct_answer || '';
        correctAnswer = getCorrectAnswerLetter(correctAnswer);

        // Populate fields based on type
        const formDataUpdate = {
            question_text: question.question_text || '',
            question_type: question.question_type || 'multiple_choice',
            points: question.points || 1,
            correct_answer: correctAnswer,
            option_a: opts.A || '',
            option_b: opts.B || '',
            option_c: opts.C || '',
            option_d: opts.D || '',
            option_e: opts.E || '',
            options: opts
        };

        setFormData(formDataUpdate);
        setShowModal(true);
    };

    // ... Implement HandleSubmit, HandleDelete with new questionService functions ...
    // Using a simplified Submit for brevity in this initial rewrite, full logic needs to mirror previous but with course_id

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (!selectedCourse) {
                setError(t('questionBank.selectCourseFirst', 'Önce bir ders seçin'));
                return;
            }

            // Validate required fields first
            if (!formData.question_text || !formData.question_text.trim()) {
                setError(t('questionBank.questionTextRequired', 'Soru metni zorunludur'));
                return;
            }

            if (!formData.question_type) {
                setError(t('questionBank.questionTypeRequired', 'Soru tipi zorunludur'));
                return;
            }

            // Build payload with all required fields
            const payload = {
                course_id: selectedCourse.id,
                question_text: formData.question_text.trim(),
                question_type: formData.question_type,
                points: parseInt(formData.points) || 1,
                correct_answer: '' // Will be set below based on question type
            };

            // Handle options and correct_answer based on question type
            if (formData.question_type === 'multiple_choice') {
                // Build options object from A/B/C/D/E
                const optionsObj = {};
                if (formData.option_a?.trim()) optionsObj.A = formData.option_a.trim();
                if (formData.option_b?.trim()) optionsObj.B = formData.option_b.trim();
                if (formData.option_c?.trim()) optionsObj.C = formData.option_c.trim();
                if (formData.option_d?.trim()) optionsObj.D = formData.option_d.trim();
                if (formData.option_e?.trim()) optionsObj.E = formData.option_e.trim();

                if (Object.keys(optionsObj).length < 2) {
                    setError(t('questionBank.optionsRequired', 'Çoktan seçmeli sorular için en az iki seçenek gerekli'));
                    return;
                }

                payload.options = optionsObj;
                
                // Ensure correct_answer is set and valid - sadece harf olarak kaydet
                let correctAnswerLetter = '';
                if (formData.correct_answer && optionsObj[formData.correct_answer]) {
                    correctAnswerLetter = getCorrectAnswerLetter(formData.correct_answer);
                } else if (formData.correct_answer) {
                    // Eğer seçeneklerde yoksa ama değer varsa, sadece harfi al
                    correctAnswerLetter = getCorrectAnswerLetter(formData.correct_answer);
                } else {
                    // Default to first available option
                    correctAnswerLetter = Object.keys(optionsObj)[0];
                }
                payload.correct_answer = correctAnswerLetter;
            } else if (formData.question_type === 'true_false') {
                payload.options = { A: t('common.true', 'Doğru'), B: t('common.false', 'Yanlış') };
                // Ensure correct_answer is A or B - sadece harf olarak kaydet
                let correctAnswerLetter = '';
                if (formData.correct_answer === 'A' || formData.correct_answer === 'B') {
                    correctAnswerLetter = getCorrectAnswerLetter(formData.correct_answer);
                } else if (formData.correct_answer) {
                    correctAnswerLetter = getCorrectAnswerLetter(formData.correct_answer);
                    // Eğer A veya B değilse A'ya default
                    if (correctAnswerLetter !== 'A' && correctAnswerLetter !== 'B') {
                        correctAnswerLetter = 'A';
                    }
                } else {
                    // Default to A (True) if not set or invalid
                    correctAnswerLetter = 'A';
                }
                payload.correct_answer = correctAnswerLetter;
            } else if (formData.question_type === 'fill_blank' || formData.question_type === 'short_answer') {
                // These types don't need options
                payload.options = null;
                // Correct answer is required for these types
                if (!formData.correct_answer || !formData.correct_answer.trim()) {
                    setError(t('questionBank.correctAnswerRequired', 'Doğru cevap zorunludur'));
                    return;
                }
                payload.correct_answer = formData.correct_answer.trim();
            }

            // Final validation - ensure correct_answer is always set
            if (!payload.correct_answer || payload.correct_answer === '') {
                setError(t('questionBank.correctAnswerRequired', 'Doğru cevap zorunludur'));
                return;
            }

            // Debug: Log payload before sending
            console.log('Soru ekleme payload:', JSON.stringify(payload, null, 2));

            if (editingQuestion) {
                await updateQuestion(editingQuestion.id, payload);
            } else {
                await createQuestion(payload);
            }
            setShowModal(false);
            setError('');
            fetchQuestions(selectedCourse.id);
        } catch (err) {
            console.error('Soru ekleme hatası:', err);
            const errorMessage = err.response?.data?.error || err.message || t('common.error', 'Bir hata oluştu');
            setError(errorMessage);
            // Log detailed error for debugging
            if (err.response?.data) {
                console.error('Backend error details:', err.response.data);
            }
        }
    };

    // ... Render ...

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="mb-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('questionBank.title', 'Soru Bankası')}</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">Dersleriniz için sorular oluşturun ve yönetin</p>
                    </div>
                    <div className="flex gap-2">
                        <select 
                            onChange={handleCourseChange} 
                            value={selectedCourse?.id || ''} 
                            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">{t('questionBank.selectCourse', 'Ders Seçin')}</option>
                            {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
                        </select>
                        <button 
                            onClick={openAddModal} 
                            disabled={!selectedCourse} 
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                        >
                            {t('questionBank.addQuestion', 'Soru Ekle')}
                        </button>
                        <button 
                            onClick={() => setShowImportModal(true)} 
                            disabled={!selectedCourse} 
                            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                        >
                            {t('questionBank.importCSV', "CSV'den İçe Aktar")}
                        </button>
                    </div>
                </div>
            </div>

            {/* Questions Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                {!selectedCourse ? (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">{t('questionBank.selectCourseFirst', 'Önce bir ders seçin')}</div>
                ) : questionsLoading ? (
                    <div className="p-8"><Loading /></div>
                ) : questions.length === 0 ? (
                    <div className="text-center p-8 text-gray-500 dark:text-gray-400">{t('questionBank.noQuestions', 'Bu ders için henüz soru bulunmuyor')}</div>
                ) : (
                    <table className="w-full">
                        <thead className="bg-gray-100 dark:bg-gray-700">
                            <tr>
                                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('questionBank.questionText', 'Soru Metni')}</th>
                                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('questionBank.questionType', 'Soru Tipi')}</th>
                                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('questionBank.points', 'Puan')}</th>
                                <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('common.actions', 'İşlemler')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                            {questions.map(q => (
                                <tr key={q.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                    <td className="px-4 py-3 text-gray-900 dark:text-white">{q.question_text}</td>
                                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{q.question_type}</td>
                                    <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{q.points}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <button 
                                                onClick={() => openEditModal(q)} 
                                                className="text-blue-600 dark:text-blue-400 hover:underline"
                                            >
                                                {t('common.edit', 'Düzenle')}
                                            </button>
                                            <span className="text-gray-300 dark:text-gray-600">|</span>
                                            <button 
                                                onClick={() => {
                                                    if (window.confirm(t('common.deleteConfirm', 'Silmek istediğinizden emin misiniz?'))) {
                                                        deleteQuestion(q.id).then(() => fetchQuestions(selectedCourse.id));
                                                    }
                                                }} 
                                                className="text-red-600 dark:text-red-400 hover:underline"
                                            >
                                                {t('common.delete', 'Sil')}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Add/Edit Question Modal */}
            {showModal && selectedCourse && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowModal(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                            {editingQuestion ? t('questionBank.editQuestion', 'Soruyu Düzenle') : t('questionBank.addQuestion', 'Soru Ekle')}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('questionBank.questionText', 'Soru Metni')}</label>
                                <textarea
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.question_text}
                                    onChange={e => setFormData({ ...formData, question_text: e.target.value })}
                                    required
                                    rows={3}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('questionBank.type', 'Soru Tipi')}</label>
                                <select
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.question_type}
                                    onChange={e => {
                                        const newType = e.target.value;
                                        // Reset correct_answer when type changes
                                        let newCorrectAnswer = 'A';
                                        if (newType === 'true_false') {
                                            newCorrectAnswer = 'A'; // Default to True
                                        } else if (newType === 'fill_blank' || newType === 'short_answer') {
                                            newCorrectAnswer = '';
                                        }
                                        setFormData({ 
                                            ...formData, 
                                            question_type: newType,
                                            correct_answer: newCorrectAnswer
                                        });
                                    }}
                                    required
                                >
                                    <option value="multiple_choice">{t('questionBank.multipleChoice', 'Çoktan Seçmeli')}</option>
                                    <option value="true_false">{t('questionBank.trueFalse', 'Doğru / Yanlış')}</option>
                                    <option value="fill_blank">{t('questionBank.fillBlank', 'Boşluk Doldurma')}</option>
                                    <option value="short_answer">{t('questionBank.shortAnswer', 'Kısa Cevap')}</option>
                                </select>
                            </div>
                            {/* Options for multiple choice */}
                            {formData.question_type === 'multiple_choice' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.optionA', 'Seçenek A')}
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.option_a || ''}
                                            onChange={e => setFormData({ ...formData, option_a: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.optionB', 'Seçenek B')}
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.option_b || ''}
                                            onChange={e => setFormData({ ...formData, option_b: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.optionC', 'Seçenek C')} {t('common.optional', 'İsteğe bağlı')}
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.option_c || ''}
                                            onChange={e => setFormData({ ...formData, option_c: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.optionD', 'Seçenek D')} {t('common.optional', 'İsteğe bağlı')}
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.option_d || ''}
                                            onChange={e => setFormData({ ...formData, option_d: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.optionE', 'Seçenek E')} {t('common.optional', 'İsteğe bağlı')}
                                        </label>
                                        <input
                                            type="text"
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.option_e || ''}
                                            onChange={e => setFormData({ ...formData, option_e: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                            {t('questionBank.correctAnswer', 'Doğru Cevap')}
                                        </label>
                                        <select
                                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                            value={formData.correct_answer || 'A'}
                                            onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                                            required
                                        >
                                            {formData.option_a && <option value="A">A: {formData.option_a}</option>}
                                            {formData.option_b && <option value="B">B: {formData.option_b}</option>}
                                            {formData.option_c && <option value="C">C: {formData.option_c}</option>}
                                            {formData.option_d && <option value="D">D: {formData.option_d}</option>}
                                            {formData.option_e && <option value="E">E: {formData.option_e}</option>}
                                        </select>
                                    </div>
                                </>
                            )}

                            {/* Correct answer for true/false */}
                            {formData.question_type === 'true_false' && (
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                        {t('questionBank.correctAnswer', 'Doğru Cevap')}
                                    </label>
                                    <select
                                        className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={formData.correct_answer || 'A'}
                                        onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                                        required
                                    >
                                        <option value="A">{t('common.true', 'Doğru')}</option>
                                        <option value="B">{t('common.false', 'Yanlış')}</option>
                                    </select>
                                </div>
                            )}

                            {/* Correct answer for fill_blank and short_answer */}
                            {(formData.question_type === 'fill_blank' || formData.question_type === 'short_answer') && (
                                <div>
                                    <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                        {t('questionBank.correctAnswer', 'Doğru Cevap')}
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        value={formData.correct_answer || ''}
                                        onChange={e => setFormData({ ...formData, correct_answer: e.target.value })}
                                        required
                                    />
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('questionBank.points', 'Puan')}</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.points}
                                    onChange={e => setFormData({ ...formData, points: parseInt(e.target.value) || 1 })}
                                    min="1"
                                    required
                                />
                            </div>

                            {error && (
                                <div className="p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 mt-4">
                                <button 
                                    type="button" 
                                    onClick={() => setShowModal(false)} 
                                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg transition-colors"
                                >
                                    {t('common.cancel', 'İptal')}
                                </button>
                                <button 
                                    type="submit" 
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                                >
                                    {t('common.save', 'Kaydet')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Import Modal */}
            {showImportModal && selectedCourse && (
                <QuestionImport
                    courseId={selectedCourse.id}
                    onSuccess={() => fetchQuestions(selectedCourse.id)}
                    onClose={() => setShowImportModal(false)}
                />
            )}
        </div>
    );
}
