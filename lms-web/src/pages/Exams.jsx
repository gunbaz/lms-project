import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import {
    getInstructorExams,
    deleteExam,
    getAllExams,
    createExam
} from '../services/examService';
import { getInstructorCourses } from '../services/courseService'; // Need this for create modal
import { downloadSEBConfig } from '../utils/sebConfigGenerator';
import Loading from '../components/Loading';

export default function Exams() {
    const { t } = useTranslation();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [exams, setExams] = useState([]);
    const [courses, setCourses] = useState([]);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [error, setError] = useState('');

    // Create Form State
    const [formData, setFormData] = useState({
        title: '',
        course_id: '',
        duration_minutes: 60,
        require_seb: false,
        proctoring_enabled: false
    });

    useEffect(() => {
        fetchExams();
        fetchCourses();
    }, []);

    const fetchExams = async () => {
        try {
            setLoading(true);
            let data;
            if (user?.role === ROLES.ADMIN) {
                const response = await getAllExams();
                data = response.exams || response || [];
            } else {
                const response = await getInstructorExams();
                data = response.exams || response || [];
            }
            setExams(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error(err);
            setError(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const fetchCourses = async () => {
        try {
            // Fetch courses for the dropdown in create modal
            const response = await getInstructorCourses();
            setCourses(response.courses || response || []);
        } catch (err) {
            console.error(err);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm(t('common.deleteConfirm'))) {
            try {
                await deleteExam(id);
                fetchExams();
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const response = await createExam(formData);
            setShowCreateModal(false);
            fetchExams();
            // Optional: Redirect to questions page immediately
            // navigate(`/exams/${response.exam.id}/questions`); 
        } catch (err) {
            console.error(err);
            setError(t('common.error'));
        }
    };

    if (loading) return <Loading />;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="mb-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('exams.title', 'Sınavlar')}</h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">Sınavlarınızı yönetin ve soruları düzenleyin</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                        {t('exams.createExam', 'Yeni Sınav Oluştur')}
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
            )}

            {/* Table */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-100 dark:bg-gray-700">
                        <tr>
                            <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('exams.examTitle', 'Sınav Başlığı')}</th>
                            <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('exams.course', 'Ders')}</th>
                            <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('exams.duration', 'Süre')}</th>
                            <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('exams.questionCount', 'Soru Sayısı')}</th>
                            <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('common.actions', 'İşlemler')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {exams.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="p-8 text-center text-gray-500 dark:text-gray-400">{t('common.noData', 'Veri bulunamadı')}</td>
                            </tr>
                        ) : exams.map(exam => (
                            <tr key={exam.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                <td className="px-4 py-3 text-gray-900 dark:text-white font-medium">{exam.title}</td>
                                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.course_title || '-'}</td>
                                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.duration_minutes} {t('exams.min', 'dk')}</td>
                                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{exam.question_count || 0}</td>
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                        <Link to={`/exams/${exam.id}/edit`} className="text-blue-600 dark:text-blue-400 hover:underline">
                                            {t('common.edit', 'Düzenle')}
                                        </Link>
                                        <span className="text-gray-300 dark:text-gray-600">|</span>
                                        <Link to={`/exams/${exam.id}/questions`} className="text-purple-600 dark:text-purple-400 hover:underline">
                                            {t('exams.manageQuestions', 'Soruları Yönet')}
                                        </Link>
                                        <span className="text-gray-300 dark:text-gray-600">|</span>
                                        <Link to={`/exams/${exam.id}/results`} className="text-green-600 dark:text-green-400 hover:underline">
                                            📊 Sonuçları Gör
                                        </Link>
                                        <span className="text-gray-300 dark:text-gray-600">|</span>
                                        <button
                                            onClick={() => downloadSEBConfig(exam)}
                                            className="text-purple-500 hover:text-purple-600"
                                            title="SEB Config İndir"
                                        >
                                            🔒 SEB Config
                                        </button>
                                        <span className="text-gray-300 dark:text-gray-600">|</span>
                                        <button 
                                            onClick={() => handleDelete(exam.id)} 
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
            </div>

            {/* Create Exam Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowCreateModal(false)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">{t('exams.createExam', 'Yeni Sınav Oluştur')}</h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('exams.course', 'Ders')}</label>
                                <select
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.course_id}
                                    onChange={e => setFormData({ ...formData, course_id: e.target.value })}
                                    required
                                >
                                    <option value="">{t('questionBank.selectCourse', 'Ders Seçin')}</option>
                                    {courses.map(c => (
                                        <option key={c.id} value={c.id}>{c.title}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('exams.examTitle', 'Sınav Başlığı')}</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.title}
                                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">{t('exams.duration', 'Süre')}</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    value={formData.duration_minutes}
                                    onChange={e => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                                    required
                                    min="1"
                                />
                            </div>
                            <div className="flex items-center gap-2 mt-4">
                                <input
                                    type="checkbox"
                                    id="require_seb"
                                    checked={formData.require_seb}
                                    onChange={(e) => setFormData({ ...formData, require_seb: e.target.checked })}
                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                                />
                                <label htmlFor="require_seb" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                    🔒 Safe Exam Browser zorunlu olsun
                                </label>
                            </div>
                            <div className="flex items-center gap-2 mt-2">
                                <input
                                    type="checkbox"
                                    id="proctoring"
                                    checked={formData.proctoring_enabled}
                                    onChange={(e) => setFormData({ ...formData, proctoring_enabled: e.target.checked })}
                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                                />
                                <label htmlFor="proctoring" className="text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                                    📹 Kamera gözetimi aktif olsun
                                </label>
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                                <button 
                                    type="button" 
                                    onClick={() => setShowCreateModal(false)} 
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
        </div>
    );
}
