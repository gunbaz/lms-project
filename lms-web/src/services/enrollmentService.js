import api from './api';

// Get available courses for student to enroll
export const getAvailableCourses = async () => {
    const response = await api.get('/enrollments/available-courses');
    return response.data;
};

// Get student's enrollments
export const getMyEnrollments = async () => {
    const response = await api.get('/enrollments/my');
    return response.data;
};

// Request enrollment to a course
export const requestEnrollment = async (courseId) => {
    const response = await api.post(`/enrollments/courses/${courseId}/enroll`);
    return response.data;
};

// Cancel enrollment request
export const cancelEnrollment = async (enrollmentId) => {
    const response = await api.delete(`/enrollments/enrollments/${enrollmentId}/cancel`);
    return response.data;
};

// Get pending enrollments (for instructor/admin)
export const getPendingEnrollments = async () => {
    const response = await api.get('/enrollments/pending');
    return response.data;
};

// Get pending count
export const getPendingCount = async () => {
    const response = await api.get('/enrollments/pending/count');
    return response.data;
};

// Get all enrollments for a course
export const getEnrollmentsByCourse = async (courseId) => {
    const response = await api.get(`/enrollments/courses/${courseId}/enrollments`);
    return response.data;
};

// Approve enrollment
export const approveEnrollment = async (enrollmentId) => {
    const response = await api.put(`/enrollments/enrollments/${enrollmentId}/approve`);
    return response.data;
};

// Reject enrollment
export const rejectEnrollment = async (enrollmentId, data = {}) => {
    const response = await api.put(`/enrollments/enrollments/${enrollmentId}/reject`, data);
    return response.data;
};

// Remove student from course
export const removeStudent = async (enrollmentId) => {
    const response = await api.delete(`/enrollments/enrollments/${enrollmentId}/remove`);
    return response.data;
};

export default {
    getAvailableCourses,
    getMyEnrollments,
    requestEnrollment,
    cancelEnrollment,
    getPendingEnrollments,
    getPendingCount,
    getEnrollmentsByCourse,
    approveEnrollment,
    rejectEnrollment,
    removeStudent,
};
