import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { getMyGrades, getLetterGrade, getGradeColor } from '../services/gradeService';
import Loading from '../components/Loading';

export default function Grades() {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [gradesData, setGradesData] = useState(null);
    const [expandedCourses, setExpandedCourses] = useState({});

    useEffect(() => {
        fetchGrades();
    }, []);

    const fetchGrades = async () => {
        try {
            const data = await getMyGrades();
            setGradesData(data);
            // Expand first course by default
            if (data?.courses?.length > 0) {
                setExpandedCourses({ [data.courses[0].courseId]: true });
            }
        } catch (err) {
            console.error('Error fetching grades:', err);
            setError(t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const toggleCourse = (courseId) => {
        setExpandedCourses((prev) => ({
            ...prev,
            [courseId]: !prev[courseId],
        }));
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString();
    };

    // Calculate total exam count
    const getTotalExamCount = () => {
        if (!gradesData?.courses) return 0;
        return gradesData.courses.reduce((sum, course) => sum + (course.exams?.length || 0), 0);
    };

    if (loading) {
        return <Loading />;
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-6 md:p-8 text-white">
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{t('grades.title')}</h1>
                <p className="text-emerald-100">{t('grades.description')}</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Overall Average */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">
                                {gradesData?.overallAverage ? `${gradesData.overallAverage}` : '-'}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('grades.average')}</p>
                        </div>
                    </div>
                </div>

                {/* Total Courses */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">
                                {gradesData?.courses?.length || 0}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('grades.totalCourses')}</p>
                        </div>
                    </div>
                </div>

                {/* Total Exams */}
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">
                                {getTotalExamCount()}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('grades.totalExams')}</p>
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

            {/* Courses & Grades */}
            <div className="space-y-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {t('grades.courseGrades')}
                </h2>

                {!gradesData?.courses || gradesData.courses.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
                        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            {t('grades.noGrades')}
                        </h3>
                        <p className="text-gray-500 dark:text-gray-400">
                            {t('grades.noGradesDescription')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {gradesData.courses.map((course) => (
                            <div
                                key={course.courseId}
                                className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
                            >
                                {/* Course Header */}
                                <button
                                    onClick={() => toggleCourse(course.courseId)}
                                    className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg flex items-center justify-center">
                                            <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                            </svg>
                                        </div>
                                        <div className="text-left">
                                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                                {course.courseTitle}
                                            </h3>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                {course.exams?.length || 0} {t('grades.exam')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {course.courseAverage !== null && (
                                            <div className="text-right hidden sm:block">
                                                <p className={`text-lg font-bold ${getGradeColor(course.courseAverage)}`}>
                                                    {course.courseAverage}
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    {getLetterGrade(course.courseAverage)}
                                                </p>
                                            </div>
                                        )}
                                        <svg
                                            className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${expandedCourses[course.courseId] ? 'rotate-180' : ''
                                                }`}
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                    </div>
                                </button>

                                {/* Exams Table */}
                                {expandedCourses[course.courseId] && (
                                    <div className="border-t border-gray-100 dark:border-gray-700">
                                        {!course.exams || course.exams.length === 0 ? (
                                            <div className="px-6 py-8 text-center">
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    {t('grades.noExamsYet')}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="overflow-x-auto">
                                                <table className="w-full">
                                                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                                                        <tr>
                                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                                {t('grades.exam')}
                                                            </th>
                                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                                {t('grades.score')}
                                                            </th>
                                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                                {t('grades.letter')}
                                                            </th>
                                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                                                {t('grades.date')}
                                                            </th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                                        {course.exams.map((exam, index) => (
                                                            <tr key={exam.examId || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                                                <td className="px-6 py-4 whitespace-nowrap">
                                                                    <div className="flex items-center gap-3">
                                                                        <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center">
                                                                            <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                                            </svg>
                                                                        </div>
                                                                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                                            {exam.examTitle}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                                    <span className={`text-lg font-bold ${
                                                                        exam.score !== null && exam.total_points > 0
                                                                            ? (exam.score / exam.total_points * 100) >= 50 
                                                                                ? 'text-green-500' 
                                                                                : 'text-red-500'
                                                                            : 'text-gray-500'
                                                                    }`}>
                                                                        {exam.score !== null ? exam.score : '-'}
                                                                    </span>
                                                                    {exam.total_points > 0 && (
                                                                        <span className="text-xs text-gray-400 ml-1">
                                                                            / {exam.total_points}
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                                    {exam.score !== null && exam.total_points > 0 ? (
                                                                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                                                                            (exam.score / exam.total_points * 100) >= 50
                                                                                ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                                                                : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                                                        }`}>
                                                                            {getLetterGrade((exam.score / exam.total_points) * 100)}
                                                                        </span>
                                                                    ) : (
                                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
                                                                            {exam.graded_at ? 'Notlandırıldı' : 'Bekliyor'}
                                                                        </span>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                                                    <span className="text-sm text-gray-500 dark:text-gray-400">
                                                                        {formatDate(exam.submitted_at || exam.date)}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
