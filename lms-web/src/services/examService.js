import api from './api';

// Get all exams (for admin/instructor)
// Get instructor's exams
export const getInstructorExams = async () => {
    const response = await api.get('/exams/instructor');
    return response.data;
};

export const getAllExams = async () => {
    const response = await api.get('/exams');
    return response.data;
};

export const getExamById = async (examId) => {
    const response = await api.get(`/exams/${examId}`);
    return response.data;
};

export const createExam = async (data) => {
    const response = await api.post('/exams', data);
    return response.data;
};

export const updateExam = async (examId, data) => {
    const response = await api.put(`/exams/${examId}`, data);
    return response.data;
};

export const deleteExam = async (examId) => {
    const response = await api.delete(`/exams/${examId}`);
    return response.data;
};

// Exam Question Management
export const getExamQuestions = async (examId) => {
    const response = await api.get(`/exams/${examId}/questions`);
    return response.data;
};

export const addQuestionToExam = async (examId, questionId, order = 0) => {
    const response = await api.post(`/exams/${examId}/questions`, { question_id: questionId, order });
    return response.data;
};

export const removeQuestionFromExam = async (examId, questionId) => {
    const response = await api.delete(`/exams/${examId}/questions/${questionId}`);
    return response.data;
};

// Get student's exams
export const getMyExams = async () => {
    const response = await api.get('/exams/student/my-exams');
    return response.data;
};

// Get exams by course
export const getExamsByCourse = async (courseId) => {
    const response = await api.get(`/exams/course/${courseId}`);
    return response.data;
};

// Öğretmen için: Sınava ait tüm öğrenci teslimlerini getir
export const getExamSubmissions = async (examId) => {
    const response = await api.get(`/exams/${examId}/submissions`);
    return response.data;
};

// Öğretmen için: Tek bir teslimatın detaylarını getir
export const getSubmissionDetail = async (examId, submissionId) => {
    const response = await api.get(`/exams/${examId}/submissions/${submissionId}`);
    return response.data;
};

// Öğretmen için: Manuel not verme
export const updateSubmissionGrade = async (examId, submissionId, data) => {
    const response = await api.put(`/exams/${examId}/submissions/${submissionId}/grade`, data);
    return response.data;
};

export default {
    getInstructorExams,
    getAllExams,
    getExamById,
    createExam,
    updateExam,
    deleteExam,
    getExamQuestions,
    addQuestionToExam,
    removeQuestionFromExam,
    getMyExams,
    getExamsByCourse,
    getExamSubmissions,
    getSubmissionDetail,
    updateSubmissionGrade
};
