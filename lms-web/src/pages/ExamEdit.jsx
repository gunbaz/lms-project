import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { getExamById, updateExam } from '../services/examService';
import Loading from '../components/Loading';

export default function ExamEdit() {
    const { t } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState({
        title: '',
        duration_minutes: 60,
        question_count: '',
        answer_key: ''
    });
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchExam = async () => {
            try {
                const response = await getExamById(id);
                // Adjust per backend response structure: response.exam or response
                const exam = response.exam || response;
                if (exam) {
                    // Cevap anahtarını object'ten string'e çevir
                    let answerKeyString = '';
                    if (exam.answer_key && typeof exam.answer_key === 'object') {
                        const keys = Object.keys(exam.answer_key).sort((a, b) => parseInt(a) - parseInt(b));
                        answerKeyString = keys.map(k => exam.answer_key[k]).join('');
                    }
                    
                    setFormData({
                        title: exam.title,
                        duration_minutes: exam.duration_minutes,
                        question_count: exam.answer_key ? Object.keys(exam.answer_key).length.toString() : '',
                        answer_key: answerKeyString
                    });
                }
            } catch (err) {
                console.error(err);
                setError(t('common.error'));
            } finally {
                setLoading(false);
            }
        };
        fetchExam();
    }, [id]);

    // Cevap anahtarını string'den object'e çevir
    const parseAnswerKey = (input) => {
        const cleanInput = input.toUpperCase().replace(/[^A-E]/g, '');
        const answerObj = {};
        for (let i = 0; i < cleanInput.length; i++) {
            answerObj[(i + 1).toString()] = cleanInput[i];
        }
        return answerObj;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const updateData = {
                title: formData.title,
                duration_minutes: formData.duration_minutes
            };
            
            // Cevap anahtarı varsa parse et ve ekle
            if (formData.answer_key && formData.answer_key.trim()) {
                const parsedAnswerKey = parseAnswerKey(formData.answer_key);
                if (Object.keys(parsedAnswerKey).length > 0) {
                    updateData.answer_key = parsedAnswerKey;
                    updateData.question_count = Object.keys(parsedAnswerKey).length;
                }
            }
            
            await updateExam(id, updateData);
            navigate('/exams');
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || t('common.error'));
        }
    };

    if (loading) return <Loading />;

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {t('common.edit', 'Düzenle')} {t('exams.title', 'Sınav')}
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">Sınav bilgilerini güncelleyin</p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
                {error && (
                    <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                            {t('exams.examTitle', 'Sınav Başlığı')}
                        </label>
                        <input
                            type="text"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                            {t('exams.duration', 'Süre')} ({t('exams.minutes', 'dakika')})
                        </label>
                        <input
                            type="number"
                            value={formData.duration_minutes}
                            onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 60 })}
                            className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            required
                            min="1"
                        />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={() => navigate('/exams')}
                            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg transition-colors"
                        >
                            {t('common.cancel', 'İptal')}
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
                        >
                            {t('common.save', 'Kaydet')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
