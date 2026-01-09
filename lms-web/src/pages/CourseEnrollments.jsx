import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { getEnrollmentsByCourse, approveEnrollment, rejectEnrollment } from '../services/enrollmentService';
import { getCourseById } from '../services/courseService';
import Loading from '../components/Loading';

export default function CourseEnrollments() {
    const { t } = useTranslation();
    const { id: courseId } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [course, setCourse] = useState(null);
    const [enrollments, setEnrollments] = useState([]);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [processingId, setProcessingId] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(null);

    useEffect(() => {
        fetchData();
    }, [courseId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [courseData, enrollmentsData] = await Promise.all([
                getCourseById(courseId),
                getEnrollmentsByCourse(courseId)
            ]);
            setCourse(courseData.course);
            setEnrollments(enrollmentsData.enrollments || []);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError(err.response?.data?.error || t('common.error', 'Bir hata oluştu'));
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (enrollmentId) => {
        setProcessingId(enrollmentId);
        setError('');
        setSuccess('');
        try {
            await approveEnrollment(enrollmentId);
            setSuccess(t('enrollment.approved', 'Başvuru onaylandı'));
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || t('common.error', 'Bir hata oluştu'));
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (enrollmentId) => {
        setProcessingId(enrollmentId);
        setError('');
        setSuccess('');
        try {
            await rejectEnrollment(enrollmentId, { reason: rejectReason });
            setSuccess(t('enrollment.rejected', 'Başvuru reddedildi'));
            setShowRejectModal(null);
            setRejectReason('');
            fetchData();
        } catch (err) {
            setError(err.response?.data?.error || t('common.error', 'Bir hata oluştu'));
        } finally {
            setProcessingId(null);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleString('tr-TR');
    };

    const getStatusBadge = (status) => {
        const statusMap = {
            pending: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-400', label: t('enrollment.pending', 'Onay Bekliyor') },
            approved: { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-400', label: t('enrollment.approved', 'Onaylandı') },
            rejected: { bg: 'bg-red-100 dark:bg-red-900/30', text: 'text-red-700 dark:text-red-400', label: t('enrollment.rejected', 'Reddedildi') }
        };
        const statusInfo = statusMap[status] || statusMap.pending;
        return (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusInfo.bg} ${statusInfo.text}`}>
                {statusInfo.label}
            </span>
        );
    };

    if (loading) {
        return <Loading />;
    }

    // Check if user is instructor/admin
    if (user?.role !== 'instructor' && user?.role !== 'admin') {
        return (
            <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">{t('errors.unauthorized', 'Bu sayfaya erişim yetkiniz yok')}</p>
            </div>
        );
    }

    const pendingEnrollments = enrollments.filter(e => e.status === 'pending');
    const otherEnrollments = enrollments.filter(e => e.status !== 'pending');

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <button
                            onClick={() => navigate(-1)}
                            className="mb-4 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                        >
                            ← {t('common.back', 'Geri')}
                        </button>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {course?.title || t('enrollment.enrollments', 'Ders Başvuruları')}
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400 mt-1">
                            {t('enrollment.manageEnrollments', 'Dersinize gelen başvuruları yönetin')}
                        </p>
                    </div>
                </div>
            </div>

            {/* Messages */}
            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
            )}
            {success && (
                <div className="p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
                    <p className="text-sm text-green-600 dark:text-green-400">{success}</p>
                </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{pendingEnrollments.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('enrollment.pending', 'Onay Bekliyor')}</p>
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
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">
                                {enrollments.filter(e => e.status === 'approved').length}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('enrollment.approved', 'Onaylandı')}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                            <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-3xl font-bold text-gray-900 dark:text-white">{enrollments.length}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{t('enrollment.total', 'Toplam Başvuru')}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pending Enrollments */}
            {pendingEnrollments.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {t('enrollment.pendingEnrollments', 'Bekleyen Başvurular')}
                        </h2>
                    </div>
                    <div className="divide-y divide-gray-200 dark:divide-gray-700">
                        {pendingEnrollments.map((enrollment) => (
                            <div key={enrollment.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                                                <span className="text-blue-600 dark:text-blue-400 font-semibold">
                                                    {enrollment.student_name?.charAt(0) || '?'}
                                                </span>
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                                    {enrollment.student_name || '-'}
                                                </h3>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                                    {enrollment.student_email || '-'}
                                                </p>
                                                {enrollment.request_message && (
                                                    <p className="text-sm text-gray-600 dark:text-gray-300 mt-2">
                                                        {enrollment.request_message}
                                                    </p>
                                                )}
                                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                                    {t('enrollment.requestedAt', 'Başvuru Tarihi')}: {formatDate(enrollment.requested_at)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {getStatusBadge(enrollment.status)}
                                        <button
                                            onClick={() => handleApprove(enrollment.id)}
                                            disabled={processingId === enrollment.id}
                                            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                                        >
                                            {processingId === enrollment.id ? t('common.loading', 'İşleniyor...') : t('enrollment.approve', 'Onayla')}
                                        </button>
                                        <button
                                            onClick={() => setShowRejectModal(enrollment.id)}
                                            disabled={processingId === enrollment.id}
                                            className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                                        >
                                            {t('enrollment.reject', 'Reddet')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Other Enrollments */}
            {otherEnrollments.length > 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                            {t('enrollment.allEnrollments', 'Tüm Başvurular')}
                        </h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-100 dark:bg-gray-700">
                                <tr>
                                    <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('enrollment.student', 'Öğrenci')}</th>
                                    <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('enrollment.status', 'Durum')}</th>
                                    <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('enrollment.requestedAt', 'Başvuru Tarihi')}</th>
                                    <th className="px-4 py-3 text-left text-gray-700 dark:text-gray-300 font-medium">{t('enrollment.reviewedAt', 'İnceleme Tarihi')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                                {otherEnrollments.map((enrollment) => (
                                    <tr key={enrollment.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                        <td className="px-4 py-3">
                                            <div>
                                                <p className="text-gray-900 dark:text-white font-medium">{enrollment.student_name || '-'}</p>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">{enrollment.student_email || '-'}</p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">{getStatusBadge(enrollment.status)}</td>
                                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(enrollment.requested_at)}</td>
                                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(enrollment.reviewed_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {enrollments.length === 0 && (
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        {t('enrollment.noEnrollments', 'Henüz başvuru bulunmuyor')}
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400">
                        {t('enrollment.noEnrollmentsDescription', 'Dersinize başvuru yapıldığında burada görünecektir.')}
                    </p>
                </div>
            )}

            {/* Reject Modal */}
            {showRejectModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowRejectModal(null)}>
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                            {t('enrollment.rejectEnrollment', 'Başvuruyu Reddet')}
                        </h2>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                                    {t('enrollment.rejectionReason', 'Red Nedeni')} ({t('common.optional', 'İsteğe bağlı')})
                                </label>
                                <textarea
                                    className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                    value={rejectReason}
                                    onChange={e => setRejectReason(e.target.value)}
                                    rows={3}
                                    placeholder={t('enrollment.reasonPlaceholder', 'Red nedeni...')}
                                />
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowRejectModal(null);
                                        setRejectReason('');
                                    }}
                                    className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg transition-colors"
                                >
                                    {t('common.cancel', 'İptal')}
                                </button>
                                <button
                                    onClick={() => handleReject(showRejectModal)}
                                    disabled={processingId === showRejectModal}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                                >
                                    {processingId === showRejectModal ? t('common.loading', 'İşleniyor...') : t('enrollment.reject', 'Reddet')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

