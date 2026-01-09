import { useState, useRef } from 'react';
import Papa from 'papaparse';
import { useTranslation } from 'react-i18next';
import { bulkCreateQuestions } from '../services/questionService';

export default function QuestionImport({ courseId, onSuccess, onClose }) {
    const { t } = useTranslation();
    const [file, setFile] = useState(null);
    const [parsedData, setParsedData] = useState([]);
    const [validRows, setValidRows] = useState([]);
    const [invalidRows, setInvalidRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            parseCSV(selectedFile);
        }
    };

    const parseCSV = (file) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                setParsedData(results.data);
                validateData(results.data);
            },
            error: (error) => {
                setError(t('common.error') + ': ' + error.message);
            }
        });
    };

    const validateData = (data) => {
        const valid = [];
        const invalid = [];

        data.forEach((row, index) => {
            // Check required fields
            if (!row.question_text || !row.question_type || !row.correct_answer) {
                invalid.push({ ...row, rowIndex: index + 1, error: 'Missing required fields' });
                return;
            }

            // Check options for multiple choice and multiple answer
            if (['multiple_choice', 'true_false', 'multiple_answer'].includes(row.question_type)) {
                if (!row.option_A && !row.option_a && !row.options && row.question_type !== 'true_false') {
                    invalid.push({ ...row, rowIndex: index + 1, error: 'Missing options' });
                    return;
                }
            }

            // Transform options and correct_answer
            let options = null;
            let finalCorrectAnswer = row.correct_answer;

            if (row.question_type === 'matching') {
                try {
                    options = row.options ? JSON.parse(row.options) : [];
                    // Ensure options have left/right structure
                    if (!Array.isArray(options) || !options.every(o => o.left && o.right)) {
                        throw new Error('Invalid matching options format');
                    }
                } catch {
                    invalid.push({ ...row, rowIndex: index + 1, error: 'Invalid options format for matching (expected JSON array of {left, right})' });
                    return;
                }
            } else if (row.options) {
                try {
                    const parsed = JSON.parse(row.options);
                    options = parsed;
                } catch {
                    // If not JSON, will build from option_A, option_B, etc.
                    options = null;
                }
            }

            // Build options object for multiple_choice and true_false
            const hasOptions = options && (
                (Array.isArray(options) && options.length > 0) || 
                (typeof options === 'object' && Object.keys(options).length > 0)
            );

            if (!hasOptions && row.question_type !== 'matching') {
                // Try to build options object from option_A, option_B, etc.
                const optionsObj = {};
                if (row.option_A || row.option_a) optionsObj.A = (row.option_A || row.option_a).trim();
                if (row.option_B || row.option_b) optionsObj.B = (row.option_B || row.option_b).trim();
                if (row.option_C || row.option_c) optionsObj.C = (row.option_C || row.option_c).trim();
                if (row.option_D || row.option_d) optionsObj.D = (row.option_D || row.option_d).trim();
                if (row.option_E || row.option_e) optionsObj.E = (row.option_E || row.option_e).trim();
                
                if (Object.keys(optionsObj).length > 0) {
                    options = optionsObj;
                } else {
                    // If no options found, set to null (will be handled below)
                    options = null;
                }
            }

            // Handle true_false options
            if (row.question_type === 'true_false') {
                if (!options || (typeof options === 'object' && Object.keys(options).length === 0)) {
                    options = { A: 'Doğru', B: 'Yanlış' };
                }
            }

            // Handle multiple_answer correct_answer (split by comma if string)
            if (row.question_type === 'multiple_answer') {
                if (typeof row.correct_answer === 'string' && !row.correct_answer.startsWith('[')) {
                    finalCorrectAnswer = row.correct_answer.split(',').map(s => s.trim());
                } else {
                    try {
                        finalCorrectAnswer = typeof row.correct_answer === 'string' ? JSON.parse(row.correct_answer) : row.correct_answer;
                    } catch {
                        finalCorrectAnswer = [row.correct_answer];
                    }
                }
            }

            // Ensure correct_answer is valid for multiple_choice
            if (row.question_type === 'multiple_choice' && typeof options === 'object' && !Array.isArray(options)) {
                // If correct_answer is not a valid key in options object, use first option
                if (!options[row.correct_answer]) {
                    finalCorrectAnswer = Object.keys(options)[0] || 'A';
                } else {
                    finalCorrectAnswer = row.correct_answer;
                }
            } else {
                finalCorrectAnswer = row.correct_answer;
            }

            // Build question object with all required fields
            const questionObj = {
                question_text: row.question_text.trim(),
                question_type: row.question_type,
                correct_answer: finalCorrectAnswer,
                points: parseInt(row.points) || 1
            };

            // Add options if available
            if (options && (Array.isArray(options) && options.length > 0 || typeof options === 'object' && Object.keys(options).length > 0)) {
                questionObj.options = options;
            } else if (row.question_type === 'fill_blank' || row.question_type === 'short_answer') {
                questionObj.options = null;
            }

            valid.push(questionObj);
        });

        setValidRows(valid);
        setInvalidRows(invalid);
    };

    const handleImport = async () => {
        if (validRows.length === 0) return;
        setLoading(true);
        setError('');

        try {
            await bulkCreateQuestions(courseId, validRows);
            setSuccess(t('questionBank.importSuccess'));
            if (onSuccess) onSuccess();
            setTimeout(onClose, 2000);
        } catch (err) {
            console.error('Import error:', err);
            setError(err.response?.data?.error || t('common.error'));
        } finally {
            setLoading(false);
        }
    };

    const downloadSample = () => {
        const csvContent = "question_text,question_type,correct_answer,points,option_A,option_B,option_C,option_D,option_E\n" +
            "Sample Multiple Choice,multiple_choice,A,5,Option 1,Option 2,Option 3,Option 4,Option 5\n" +
            "Sample True False,true_false,A,2,True,False,,,\n" +
            "Sample Text Question,short_answer,Answer,,,,,";

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', 'sample_questions.csv');
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                        {t('questionBank.importCSV')}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    {/* File Upload Area */}
                    <div
                        className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-purple-500 transition-colors"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            accept=".csv"
                            onChange={handleFileChange}
                        />
                        <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <p className="text-gray-600 dark:text-gray-300 mb-2">
                            {file ? file.name : t('questionBank.dragDropOrSelect')}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {t('questionBank.supportedFormats')}
                        </p>
                    </div>

                    <div className="flex justify-end">
                        <button
                            onClick={downloadSample}
                            className="text-sm text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            {t('questionBank.downloadSample')}
                        </button>
                    </div>

                    {/* Preview Statistics */}
                    {file && (
                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 grid grid-cols-2 gap-4">
                            <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800">
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">{validRows.length}</p>
                                <p className="text-xs text-green-700 dark:text-green-300">{t('questionBank.validRows')}</p>
                            </div>
                            <div className="text-center p-2 bg-red-50 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
                                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{invalidRows.length}</p>
                                <p className="text-xs text-red-700 dark:text-red-300">{t('questionBank.invalidRows')}</p>
                            </div>
                        </div>
                    )}

                    {/* Invalid Rows Details */}
                    {invalidRows.length > 0 && (
                        <div className="max-h-40 overflow-y-auto border border-red-200 rounded p-2 text-xs text-red-600">
                            <strong>Errors:</strong>
                            <ul className="list-disc pl-4 mt-1">
                                {invalidRows.map((r, i) => (
                                    <li key={i}>Row {r.rowIndex}: {r.error}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Messages */}
                    {error && (
                        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">
                            {success}
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        >
                            {t('common.cancel')}
                        </button>
                        <button
                            onClick={handleImport}
                            disabled={loading || validRows.length === 0}
                            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                        >
                            {loading && <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>}
                            {t('questionBank.importQuestions')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
