import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { ROLES } from '../utils/constants';
import api from '../services/api';
import { getEnrollmentsByCourse, approveEnrollment, rejectEnrollment } from '../services/enrollmentService';
import Loading from '../components/Loading';
import VideoEmbed from '../components/VideoEmbed';

export default function CourseDetail() {
  const { id } = useParams();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [course, setCourse] = useState(null);
  const [weeks, setWeeks] = useState([]);
  const [weekContents, setWeekContents] = useState({}); // { weekId: { contents: [], assignments: [] } }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedWeeks, setExpandedWeeks] = useState({});
  const [pendingEnrollments, setPendingEnrollments] = useState([]);
  const [processingEnrollmentId, setProcessingEnrollmentId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const isInstructor = user?.role === ROLES.ADMIN || user?.role === ROLES.INSTRUCTOR;

  useEffect(() => {
    if (!id) {
      setError('Ders ID bulunamadı');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError(null);
    fetchCourseData();
    
    if (isInstructor) {
      fetchPendingEnrollments();
    }
  }, [id, isInstructor]);

  const fetchCourseData = async () => {
    if (!id) {
      setError('Ders ID bulunamadı');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch course details
      const courseRes = await api.get(`/courses/${id}`);
      const courseData = courseRes.data?.course || courseRes.data;
      
      if (!courseData) {
        setError('Ders bulunamadı');
        setCourse(null);
        setWeeks([]);
        setLoading(false);
        return;
      }

      // Ensure course data has all required fields with defaults
      const safeCourseData = {
        ...courseData,
        title: courseData.title || courseData.name || 'İsimsiz Ders',
        description: courseData.description || '',
        start_date: courseData.start_date || null,
        end_date: courseData.end_date || null,
        access_status: courseData.access_status || null,
        access_message: courseData.access_message || null,
      };

      setCourse(safeCourseData);

      // Fetch weeks
      const weeksRes = await api.get(`/courses/${id}/weeks`).catch(() => ({ data: [] }));
      const weeksData = weeksRes.data;
      const weeksList = Array.isArray(weeksData) ? weeksData : (weeksData?.weeks || weeksData?.data || []);
      setWeeks(Array.isArray(weeksList) ? weeksList : []);

      // Expand first week by default and load its contents
      if (weeksList.length > 0 && weeksList[0]?.id) {
        const firstWeekId = weeksList[0].id;
        setExpandedWeeks({ [firstWeekId]: true });
        loadWeekContents(firstWeekId);
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      setError(error.response?.data?.error || error.message || 'Ders yüklenirken bir hata oluştu');
      setCourse(null);
      setWeeks([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingEnrollments = async () => {
    try {
      const data = await getEnrollmentsByCourse(id);
      const enrollments = data.enrollments || [];
      setPendingEnrollments(enrollments.filter(e => e.status === 'pending'));
    } catch (error) {
      console.error('Error fetching pending enrollments:', error);
    }
  };

  const handleApproveEnrollment = async (enrollmentId) => {
    setProcessingEnrollmentId(enrollmentId);
    try {
      await approveEnrollment(enrollmentId);
      await fetchPendingEnrollments(); // Refresh list
    } catch (error) {
      console.error('Error approving enrollment:', error);
    } finally {
      setProcessingEnrollmentId(null);
    }
  };

  const handleRejectEnrollment = async (enrollmentId) => {
    setProcessingEnrollmentId(enrollmentId);
    try {
      await rejectEnrollment(enrollmentId, { reason: rejectReason });
      setShowRejectModal(null);
      setRejectReason('');
      await fetchPendingEnrollments(); // Refresh list
    } catch (error) {
      console.error('Error rejecting enrollment:', error);
    } finally {
      setProcessingEnrollmentId(null);
    }
  };

  const loadWeekContents = async (weekId) => {
    // Skip if already loaded
    if (weekContents[weekId]) return;

    try {
      const [contentsRes, assignmentsRes] = await Promise.all([
        api.get(`/weeks/${weekId}/contents`).catch(() => ({ data: [] })),
        api.get(`/weeks/${weekId}/assignments`).catch(() => ({ data: [] })),
      ]);

      const contents = contentsRes.data?.contents || contentsRes.data || [];
      const assignments = assignmentsRes.data?.assignments || assignmentsRes.data || [];

      setWeekContents(prev => ({
        ...prev,
        [weekId]: {
          contents: Array.isArray(contents) ? contents : [],
          assignments: Array.isArray(assignments) ? assignments : [],
        }
      }));
    } catch (error) {
      console.error('Error loading week contents:', error);
      setWeekContents(prev => ({
        ...prev,
        [weekId]: { contents: [], assignments: [] }
      }));
    }
  };

  const toggleWeek = (weekId) => {
    const newExpanded = !expandedWeeks[weekId];
    setExpandedWeeks((prev) => ({
      ...prev,
      [weekId]: newExpanded,
    }));

    // Load contents when expanding
    if (newExpanded) {
      loadWeekContents(weekId);
    }
  };

  // Backend base URL for static files (without /api)
  const BACKEND_URL = 'http://localhost:3000';

  const handleContentClick = (content) => {
    if (content.content_type === 'youtube') {
      // YouTube URL is stored in youtube_url field
      const youtubeUrl = content.youtube_url || content.url;
      if (youtubeUrl) {
        window.open(youtubeUrl, '_blank');
      }
    } else if (content.content_type === 'pdf') {
      // file_path is stored as "/uploads/pdfs/filename"
      const pdfUrl = content.file_path
        ? `${BACKEND_URL}${content.file_path}`
        : content.file_url || content.url;
      if (pdfUrl) {
        window.open(pdfUrl, '_blank');
      }
    } else if (content.content_type === 'video') {
      // file_path is stored as "/uploads/videos/filename"
      const videoUrl = content.file_path
        ? `${BACKEND_URL}${content.file_path}`
        : content.file_url || content.url;
      if (videoUrl) {
        window.open(videoUrl, '_blank');
      }
    }
  };

  const handleAssignmentClick = (assignment) => {
    if (isInstructor) {
      window.location.href = `/assignments/${assignment.id}/submissions`;
    } else {
      window.location.href = `/assignments/${assignment.id}/submit`;
    }
  };

  const formatDueDate = (dateString) => {
    if (!dateString) return t('common.notSet', 'Belirtilmemiş');
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString;
      return date.toLocaleDateString('tr-TR') + ' ' + date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    } catch (error) {
      console.error('Date format error:', error);
      return dateString;
    }
  };

  const isPastDue = (dateString) => {
    if (!dateString) return false;
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return false;
      return date < new Date();
    } catch (error) {
      console.error('Date comparison error:', error);
      return false;
    }
  };

  const getContentIcon = (type) => {
    switch (type) {
      case 'pdf':
        return (
          <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
        );
      case 'video':
        return (
          <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        );
      case 'youtube':
        return (
          <div className="w-8 h-8 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-red-600 dark:text-red-400" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </div>
        );
      case 'assignment':
        return (
          <div className="w-8 h-8 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
        );
    }
  };

  // Get contents for a specific week
  const getWeekData = (weekId) => {
    if (!weekId) {
      return { pdfs: [], youtubeVideos: [], localVideos: [], assignments: [] };
    }

    const data = weekContents[weekId] || { contents: [], assignments: [] };
    const contents = Array.isArray(data.contents) ? data.contents : [];
    const assignments = Array.isArray(data.assignments) ? data.assignments : [];

    const pdfs = contents.filter(c => c && c.content_type === 'pdf');
    const youtubeVideos = contents.filter(c => c && c.content_type === 'youtube');
    const localVideos = contents.filter(c => c && c.content_type === 'video');
    
    return { pdfs, youtubeVideos, localVideos, assignments };
  };

  if (loading) {
    return <Loading />;
  }

  if (!course) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          {t('common.noData')}
        </h2>
        <Link to="/courses" className="mt-4 inline-block text-blue-600 dark:text-blue-400 hover:underline">
          ← {t('common.back')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Link
        to="/courses"
        className="inline-flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        {t('common.back')}
      </Link>

      {/* Course Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 md:p-8 text-white">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">{course.name || course.title || 'İsimsiz Ders'}</h1>
            {/* Rich Text Description */}
            <div 
              className="text-blue-100 mb-4 prose prose-invert max-w-none"
              dangerouslySetInnerHTML={{ __html: course.description || '' }}
            />
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>{course.instructor_name || t('courses.instructor')}</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{weeks?.length || 0} {t('courses.weeks', 'Hafta')}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Start Course Button - Student Only */}
            {!isInstructor && course && course.access_status !== 'not_started' && course.access_status !== 'ended' && weeks && weeks.length > 0 && (
              <button
                onClick={() => {
                  // Scroll to first week content
                  const firstWeek = weeks[0];
                  if (firstWeek && firstWeek.id) {
                    setExpandedWeeks({ [firstWeek.id]: true });
                    loadWeekContents(firstWeek.id);
                    setTimeout(() => {
                      const weekElement = document.getElementById(`week-${firstWeek.id}`);
                      if (weekElement) {
                        weekElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }, 100);
                  }
                }}
                className="px-6 py-3 bg-white hover:bg-white/90 text-blue-600 font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {t('courses.startCourse', 'Derse Başla')}
              </button>
            )}
            {isInstructor && (
              <Link
                to={`/courses/${id}/enrollments`}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {t('enrollment.enrollments', 'Başvurular')}
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Access Control Warning (Student Only) */}
      {!isInstructor && course && (course.access_status === 'not_started' || course.access_status === 'ended') && (
        <div className={`rounded-xl p-6 border-2 ${
          course.access_status === 'not_started' 
            ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700' 
            : 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
        }`}>
          <div className="flex items-start gap-4">
            {course.access_status === 'not_started' ? (
              <svg className="w-6 h-6 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
            <div className="flex-1">
              <h3 className={`text-lg font-semibold mb-2 ${
                course.access_status === 'not_started' 
                  ? 'text-amber-900 dark:text-amber-100' 
                  : 'text-red-900 dark:text-red-100'
              }`}>
                {course.access_status === 'not_started' 
                  ? t('courses.notStarted', 'Ders Henüz Başlamadı')
                  : t('courses.ended', 'Ders Süresi Doldu')}
              </h3>
              <p className={`text-sm ${
                course.access_status === 'not_started' 
                  ? 'text-amber-700 dark:text-amber-300' 
                  : 'text-red-700 dark:text-red-300'
              }`}>
                {course.access_message || (
                  course.access_status === 'not_started'
                    ? t('courses.notStartedMessage', 'Bu ders henüz başlamadı. Ders içeriğine erişmek için lütfen başlangıç tarihini bekleyin.')
                    : t('courses.endedMessage', 'Bu dersin süresi dolmuştur. Ders içeriğine artık erişemezsiniz.')
                )}
              </p>
              {course.start_date && (
                <p className={`text-xs mt-2 ${
                  course.access_status === 'not_started' 
                    ? 'text-amber-600 dark:text-amber-400' 
                    : 'text-red-600 dark:text-red-400'
                }`}>
                  {course.access_status === 'not_started' 
                    ? `${t('courses.startDate', 'Başlangıç Tarihi')}: ${new Date(course.start_date).toLocaleDateString('tr-TR')}`
                    : course.end_date ? `${t('courses.endDate', 'Bitiş Tarihi')}: ${new Date(course.end_date).toLocaleDateString('tr-TR')}` : ''}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pending Enrollments Card (Instructor Only) */}
      {isInstructor && pendingEnrollments.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/30 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {t('enrollment.pendingEnrollments', 'Bekleyen Başvurular')}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {pendingEnrollments.length} {t('enrollment.pendingRequests', 'bekleyen başvuru')}
                </p>
              </div>
            </div>
            <Link
              to={`/courses/${id}/enrollments`}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t('common.viewAll', 'Tümünü Gör')} →
            </Link>
          </div>
          <div className="space-y-3">
            {pendingEnrollments.slice(0, 3).map((enrollment) => (
              <div
                key={enrollment.id}
                className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-amber-200 dark:border-amber-800 flex items-center justify-between"
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900 dark:text-white">{enrollment.student_name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{enrollment.student_email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApproveEnrollment(enrollment.id)}
                    disabled={processingEnrollmentId === enrollment.id}
                    className="px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors"
                  >
                    {processingEnrollmentId === enrollment.id ? t('common.loading', '...') : t('enrollment.approve', 'Onayla')}
                  </button>
                  <button
                    onClick={() => setShowRejectModal(enrollment.id)}
                    disabled={processingEnrollmentId === enrollment.id}
                    className="px-3 py-1.5 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white text-sm rounded-lg transition-colors"
                  >
                    {t('enrollment.reject', 'Reddet')}
                  </button>
                </div>
              </div>
            ))}
            {pendingEnrollments.length > 3 && (
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                +{pendingEnrollments.length - 3} {t('enrollment.moreRequests', 'daha fazla başvuru')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Weeks Accordion */}
      <div className="space-y-3">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          {t('courses.weeks')}
        </h2>

        {weeks.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
            <svg
              className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400">{t('common.noData')}</p>
          </div>
        ) : (
          weeks.map((week) => {
            if (!week || !week.id) return null;
            
            const { pdfs, youtubeVideos, localVideos, assignments } = getWeekData(week.id);
            const hasContent = (pdfs?.length > 0) || (youtubeVideos?.length > 0) || (localVideos?.length > 0) || (assignments?.length > 0);
            const isExpanded = expandedWeeks[week.id];
            const isLoading = isExpanded && !weekContents[week.id];

            return (
              <div
                key={week.id}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden"
              >
                {/* Week Header */}
                <button
                  onClick={() => toggleWeek(week.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                      <span className="text-blue-600 dark:text-blue-400 font-bold">
                        {week.week_number}
                      </span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {t('courses.week')} {week.week_number}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {week.title || `${t('courses.week')} ${week.week_number} ${t('courses.contents')}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {/* Content count badges - only show if expanded and loaded */}
                    {isExpanded && !isLoading && (
                      <>
                        {pdfs && pdfs.length > 0 && (
                          <span className="hidden sm:flex items-center gap-1 px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-xs rounded-full">
                            📄 {pdfs.length}
                          </span>
                        )}
                        {(youtubeVideos?.length > 0 || localVideos?.length > 0) && (
                          <span className="hidden sm:flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 text-xs rounded-full">
                            ▶️ {(youtubeVideos?.length || 0) + (localVideos?.length || 0)}
                          </span>
                        )}
                        {assignments && assignments.length > 0 && (
                          <span className="hidden sm:flex items-center gap-1 px-2 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs rounded-full">
                            📝 {assignments.length}
                          </span>
                        )}
                      </>
                    )}
                    <svg
                      className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''
                        }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </button>

                {/* Week Content */}
                {isExpanded && (
                  <div className="px-6 pb-4 border-t border-gray-100 dark:border-gray-700">
                    {/* Loading state */}
                    {isLoading && (
                      <div className="py-4 text-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                      </div>
                    )}

                    {/* Instructor Action Buttons */}
                    {isInstructor && !isLoading && (
                      <div className="flex flex-wrap gap-2 mt-4 mb-4 pb-4 border-b border-gray-100 dark:border-gray-700">
                        <Link
                          to={`/courses/${id}/weeks/${week.id}/add-content`}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 hover:bg-purple-200 dark:hover:bg-purple-900/50 rounded-lg text-sm font-medium transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          {t('content.add')}
                        </Link>
                        <Link
                          to={`/courses/${id}/weeks/${week.id}/add-assignment`}
                          className="inline-flex items-center gap-2 px-3 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50 rounded-lg text-sm font-medium transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          {t('assignment.create')}
                        </Link>
                      </div>
                    )}

                    {/* Access Control Check */}
                    {!isInstructor && course && course.access_status && (course.access_status === 'not_started' || course.access_status === 'ended') ? (
                      <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                        <p className="text-sm">
                          {course.access_status === 'not_started' 
                            ? t('courses.contentNotAvailable', 'Ders içeriği henüz erişilebilir değil')
                            : t('courses.contentExpired', 'Ders içeriği artık erişilebilir değil')}
                        </p>
                      </div>
                    ) : (
                      <>
                        {!isLoading && !hasContent && !isInstructor && (
                          <div className="mt-4 text-center py-6">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {t('weeks.noContent', 'Bu hafta için içerik bulunmuyor')}
                            </p>
                          </div>
                        )}

                        {/* PDF Section - Embedded Viewer */}
                        {!isLoading && pdfs && pdfs.length > 0 && (
                          <div className="mt-4 space-y-4">
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                              📄 {t('courses.pdfs')}
                            </h4>
                            {pdfs.map((content, index) => {
                              const pdfUrl = content.file_path
                                ? `${BACKEND_URL}${content.file_path}`
                                : content.file_url || content.url;
                              return (
                                <div key={content.id || index} className="w-full">
                                  <iframe
                                    src={pdfUrl}
                                    className="w-full h-96 rounded-lg border border-gray-300 dark:border-gray-600"
                                    title={content.title || content.name || 'PDF Viewer'}
                                  />
                                  <a 
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center mt-2 text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300"
                                  >
                                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                    </svg>
                                    {t('content.openInNewTab', 'Yeni Sekmede Aç')}
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Local Video Section - HTML5 Player */}
                        {!isLoading && localVideos && localVideos.length > 0 && (
                          <div className="mt-4 space-y-4">
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                              🎥 {t('content.video', 'Video')}
                            </h4>
                            {localVideos.map((content, index) => {
                              if (!content) return null;
                              const videoUrl = content.file_path
                                ? `${BACKEND_URL}${content.file_path}`
                                : content.file_url || content.url;
                              if (!videoUrl) return null;
                              return (
                                <div key={content.id || `video-${index}`} className="w-full">
                                  <video
                                    src={videoUrl}
                                    controls
                                    className="w-full rounded-lg"
                                    crossOrigin="anonymous"
                                  >
                                    {t('content.videoNotSupported', 'Tarayıcınız video etiketini desteklemiyor.')}
                                  </video>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* YouTube Section - Embedded Player */}
                        {!isLoading && youtubeVideos && youtubeVideos.length > 0 && (
                          <div className="mt-4 space-y-4">
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                              ▶️ {t('courses.youtube', 'YouTube')}
                            </h4>
                            {youtubeVideos.map((content, index) => {
                              if (!content) return null;
                              const videoUrl = content.youtube_url || content.url;
                              if (!videoUrl) return null;
                              return (
                                <VideoEmbed
                                  key={content.id || `youtube-${index}`}
                                  url={videoUrl}
                                  title={content.title || content.name || `YouTube Video ${index + 1}`}
                                />
                              );
                            })}
                          </div>
                        )}

                        {/* Assignments Section */}
                        {!isLoading && assignments.length > 0 && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-2">
                              📝 {t('courses.assignments')}
                            </h4>
                            <div className="space-y-2">
                              {assignments.map((assignment, index) => {
                                const pastDue = isPastDue(assignment.due_date);
                                return (
                                  <div
                                    key={assignment.id || index}
                                    onClick={() => handleAssignmentClick(assignment)}
                                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer group"
                                  >
                                    {getContentIcon('assignment')}
                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                        {assignment.title}
                                      </p>
                                      <div className="flex items-center gap-2 text-xs">
                                        <span className={pastDue ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}>
                                          {t('assignment.dueDate')}: {formatDueDate(assignment.due_date)}
                                        </span>
                                        {pastDue && (
                                          <span className="px-1.5 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded text-xs">
                                            {t('assignment.pastDue')}
                                          </span>
                                        )}
                                        {assignment.submitted && (
                                          <span className="px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded text-xs">
                                            ✓ {t('assignment.submitted')}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <svg className="w-5 h-5 text-gray-400 group-hover:text-amber-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Reject Enrollment Modal */}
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
                  onClick={() => handleRejectEnrollment(showRejectModal)}
                  disabled={processingEnrollmentId === showRejectModal}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white rounded-lg transition-colors"
                >
                  {processingEnrollmentId === showRejectModal ? t('common.loading', 'İşleniyor...') : t('enrollment.reject', 'Reddet')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
