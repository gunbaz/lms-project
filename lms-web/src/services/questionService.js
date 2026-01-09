import api from './api';

// Get questions by exam
export const getQuestionsByCourse = async (courseId) => {
    const response = await api.get(`/questions/course/${courseId}`);
    return response.data;
};

export const getQuestionsByExam = async (examId) => {
    const response = await api.get(`/questions/exam/${examId}`);
    return response.data;
};

export const getRandomQuestions = async (courseId, count = 10) => {
    const response = await api.get(`/questions/random/${courseId}?count=${count}`);
    return response.data;
};

export const createQuestion = async (data) => {
    const response = await api.post('/questions', data);
    return response.data;
};

export const updateQuestion = async (questionId, data) => {
    const response = await api.put(`/questions/${questionId}`, data);
    return response.data;
};

export const deleteQuestion = async (questionId) => {
    const response = await api.delete(`/questions/${questionId}`);
    return response.data;
};

export const bulkCreateQuestions = async (courseId, questions) => {
    const response = await api.post('/questions/bulk', { course_id: courseId, questions });
    return response.data;
};

export default {
    getQuestionsByCourse,
    getQuestionsByExam,
    getRandomQuestions,
    createQuestion,
    updateQuestion,
    deleteQuestion,
    bulkCreateQuestions,
};
