import api from './api';

// Get all assignments for a week
// GET /weeks/:weekId/assignments - returns { assignments: [] }
export const getAssignmentsByWeek = async (weekId) => {
    const response = await api.get(`/weeks/${weekId}/assignments`);
    return response.data;
};

// Create assignment
// POST /weeks/:weekId/assignments
export const createAssignment = async (weekId, data) => {
    const response = await api.post(`/weeks/${weekId}/assignments`, data);
    return response.data;
};

// Delete assignment
// DELETE /assignments/:assignmentId
export const deleteAssignment = async (assignmentId) => {
    const response = await api.delete(`/assignments/${assignmentId}`);
    return response.data;
};

// Submit assignment (student)
// POST /assignments/:assignmentId/submit - field name: 'file'
export const submitAssignment = async (assignmentId, file) => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post(`/assignments/${assignmentId}/submit`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

// Get all submissions for an assignment (instructor/admin)
// GET /assignments/:assignmentId/submissions - returns { submissions: [] }
export const getSubmissions = async (assignmentId) => {
    const response = await api.get(`/assignments/${assignmentId}/submissions`);
    return response.data;
};

// Get my submission for an assignment (student)
// GET /assignments/:assignmentId/my-submission - returns { submission: {} }
export const getMySubmission = async (assignmentId) => {
    const response = await api.get(`/assignments/${assignmentId}/my-submission`);
    return response.data;
};

export default {
    getAssignmentsByWeek,
    createAssignment,
    deleteAssignment,
    submitAssignment,
    getSubmissions,
    getMySubmission,
};
