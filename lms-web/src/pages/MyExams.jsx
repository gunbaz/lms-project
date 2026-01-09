import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { getMyExams } from '../services/examService';
import { downloadSEBConfig, isInSEB } from '../utils/sebConfigGenerator';
import Loading from '../components/Loading';

export default function MyExams() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [examsData, setExamsData] = useState(null);
    const [activeTab, setActiveTab] = useState('upcoming');

    useEffect(() => {
        fetchExams();
    }, []);

    const fetchExams = async () => {
        try {
            const data = await getMyExams();
            setExamsData(data);
        } catch (err) {
            console.error('Error fetching exams:', err);
            setError(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString();
    };

    const formatDuration = (minutes) => {
        if (!minutes) return '-';
        if (minutes >= 60) {
            const hours = Math.floor(minutes / 60);
            const mins = minutes % 60;
            return mins > 0 ? `${hours}${t('exams.hours')} ${mins}${t('exams.min')}` : `${hours}${t('exams.hours')}`;
        }
        return `${minutes} ${t('exams.minutes')}`;
    };

    const getExamStatus = (exam) => {
        const now = new Date();
        const examDate = exam.exam_date ? new Date(exam.exam_date) : null;

        // submission_id varsa sınav tamamlanmış
        if (exam.submission_id) {
            return { status: 'completed', label: t('exams.completed'), color: 'green' };
        }

        if (examDate && examDate > now) {
            return { status: 'upcoming', label: t('exams.upcoming'), color: 'blue' };
        }

        return { status: 'available', label: t('exams.available'), color: 'amber' };
    };

    // Sınava gir fonksiyonu
    const handleStartExam = (exam) => {
        // Eğer sınav SEB gerektiriyorsa ve SEB içinde değilsek
        if (exam.require_seb && !isInSEB()) {
            // SEB config dosyasını indir
            downloadSEBConfig(exam);
            
            // Kullanıcıya bilgi ver
            alert('SEB yapılandırma dosyası indirildi. Lütfen indirilen .seb dosyasını açarak sınava girin.');
        } else {
            // SEB gerekmiyorsa veya zaten SEB içindeysek direkt sınava git
            navigate(`/exam/${exam.id}/take`);
        }
    };

    // Separate exams into categories
    const categorizeExams = () => {
        const exams = examsData?.exams || examsData || [];
        const examList = Array.isArray(exams) ? exams : [];

        const upcoming = [];
        const completed = [];

        examList.forEach((exam) => {
            const status = getExamStatus(exam);
            if (status.status === 'completed') {
                completed.push({ ...exam, statusInfo: status });
            } else {
                upcoming.push({ ...exam, statusInfo: status });
            }
        });

        // Sort upcoming by date
        upcoming.sort((a, b) => {
            const dateA = a.exam_date ? new Date(a.exam_date) : new Date(0);
            const dateB = b.exam_date ? new Date(b.exam_date) : new Date(0);
            return dateA - dateB;
        });

        // Sort completed by date desc
        completed.sort((a, b) => {
            const dateA = a.exam_date ? new Date(a.exam_date) : new Date(0);
            const dateB = b.exam_date ? new Date(b.exam_date) : new Date(0);
            return dateB - dateA;
        });

        return { upcoming, completed };
    };

    if (loading) {
        return <Loading />;
    }

    const { upcoming, completed } = categorizeExams();
    const displayedExams = activeTab === 'upcoming' ? upcoming : completed;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 md:p-8 text-white">
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{t('exams.myExams')}</h1>
                <p className="text-indigo-100">{t('exams.description')}</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{upcoming.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('exams.upcomingExams')}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{completed.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('exams.completedExams')}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{upcoming.length + completed.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('exams.totalExams')}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
            )}

            {/* Tabs */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab('upcoming')}
                        className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${activeTab === 'upcoming'
                                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-900/20'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <div className="flex items-center justify-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {t('exams.upcomingExams')}
                            <span className="ml-1 px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full">
                                {upcoming.length}
                            </span>
                        </div>
                    </button>
                    <button
                        onClick={() => setActiveTab('completed')}
                        className={`flex-1 px-6 py-4 text-sm font-medium transition-colors ${activeTab === 'completed'
                                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-900/20'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                            }`}
                    >
                        <div className="flex items-center justify-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {t('exams.completedExams')}
                            <span className="ml-1 px-2 py-0.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full">
                                {completed.length}
                            </span>
                        </div>
                    </button>
                </div>

                {/* Exams List */}
                {displayedExams.length === 0 ? (
                    <div className="p-12 text-center">
                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                        </svg>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            {activeTab === 'upcoming' ? t('exams.noUpcoming') : t('exams.noCompleted')}
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400">
                            {activeTab === 'upcoming' ? t('exams.noUpcomingDescription') : t('exams.noCompletedDescription')}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {displayedExams.map((exam) => (
                            <div key={exam.id} className="p-4 md:p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                <div className="flex flex-col md:flex-row md:items-center gap-4">
                                    {/* Exam Icon */}
                                    <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                        </svg>
                                    </div>

                                    {/* Exam Info */}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                                            {exam.title}
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                                            {exam.course_title || exam.course_name || '-'}
                                        </p>
                                        <div className="flex flex-wrap gap-3 text-sm">
                                            {/* Date */}
                                            <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                                <span>{formatDate(exam.exam_date)}</span>
                                            </div>
                                            {/* Duration */}
                                            <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span>{formatDuration(exam.duration_minutes || exam.duration)}</span>
                                            </div>
                                            {/* Question Count */}
                                            {exam.question_count && (
                                                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <span>{exam.question_count} {t('exams.questions')}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Status & Actions */}
                                    <div className="flex flex-col items-end gap-2">
                                        {/* Status Badge */}
                                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${exam.statusInfo.color === 'green'
                                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                : exam.statusInfo.color === 'blue'
                                                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                                                    : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                                            }`}>
                                            {exam.statusInfo.label}
                                        </span>

                                        {/* Score (if completed) */}
                                        {exam.submission_id && exam.score !== null && exam.score !== undefined && (
                                            <div className="text-right">
                                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{exam.score}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{t('exams.score')}</p>
                                            </div>
                                        )}

                                        {/* Action Button */}
                                        {exam.submission_id ? (
                                            <button
                                                onClick={() => navigate(`/exam/${exam.id}/results`)}
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                                </svg>
                                                Sonuçları Gör
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() => handleStartExam(exam)}
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                {exam.require_seb ? '🔒 Sınava Gir (SEB)' : 'Sınava Gir'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Info Card */}
            <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-xl p-4">
                <div className="flex gap-3">
                    <svg className="w-5 h-5 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-indigo-700 dark:text-indigo-300">
                        {t('exams.infoMessage')}
                    </p>
                </div>
            </div>
        </div>
    );
}
