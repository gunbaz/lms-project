import { useMemo } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

export default function RichTextEditor({ value, onChange, placeholder = '' }) {
  const modules = useMemo(() => ({
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'align': [] }],
      ['link', 'image'],
      ['clean']
    ],
  }), []);

  const formats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'list', 'bullet',
    'color', 'background',
    'align',
    'link', 'image'
  ];

  return (
    <div className="rich-text-editor">
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        formats={formats}
        placeholder={placeholder}
        className="bg-white dark:bg-gray-900"
        style={{
          minHeight: '200px',
        }}
      />
      <style jsx global>{`
        .rich-text-editor .ql-container {
          font-size: 14px;
          min-height: 200px;
        }
        .rich-text-editor .ql-editor {
          min-height: 200px;
          color: rgb(17, 24, 39);
        }
        .dark .rich-text-editor .ql-editor {
          color: rgb(255, 255, 255);
        }
        .rich-text-editor .ql-snow .ql-stroke {
          stroke: rgb(107, 114, 128);
        }
        .dark .rich-text-editor .ql-snow .ql-stroke {
          stroke: rgb(156, 163, 175);
        }
        .rich-text-editor .ql-snow .ql-fill {
          fill: rgb(107, 114, 128);
        }
        .dark .rich-text-editor .ql-snow .ql-fill {
          fill: rgb(156, 163, 175);
        }
        .rich-text-editor .ql-snow .ql-picker-label {
          color: rgb(107, 114, 128);
        }
        .dark .rich-text-editor .ql-snow .ql-picker-label {
          color: rgb(156, 163, 175);
        }
        .rich-text-editor .ql-toolbar {
          border-top-left-radius: 0.5rem;
          border-top-right-radius: 0.5rem;
          border-color: rgb(209, 213, 219);
          background-color: rgb(249, 250, 251);
        }
        .dark .rich-text-editor .ql-toolbar {
          border-color: rgb(75, 85, 99);
          background-color: rgb(17, 24, 39);
        }
        .rich-text-editor .ql-container {
          border-bottom-left-radius: 0.5rem;
          border-bottom-right-radius: 0.5rem;
          border-color: rgb(209, 213, 219);
        }
        .dark .rich-text-editor .ql-container {
          border-color: rgb(75, 85, 99);
        }
        .rich-text-editor .ql-editor.ql-blank::before {
          color: rgb(156, 163, 175);
          font-style: normal;
        }
      `}</style>
    </div>
  );
}

