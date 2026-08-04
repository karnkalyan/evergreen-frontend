import React, { useEffect, useMemo, useRef } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';

interface CustomReactQuillProps {
  value: string;
  onChange: (value: string) => void;
  modules?: any;
  placeholder?: string;
}

const CustomReactQuill: React.FC<CustomReactQuillProps> = ({ 
  value, 
  onChange, 
  modules,
  placeholder 
}) => {
  const quillRef = useRef<ReactQuill>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lastSyncedValue = useRef('');

  const defaultModules = useMemo(() => ({
    toolbar: {
      container: [
        [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
        ['bold', 'italic', 'underline', 'strike', 'blockquote'],
        [{'list': 'ordered'}, {'list': 'bullet'}, {'indent': '-1'}, {'indent': '+1'}],
        ['link', 'image', 'video'],
        [{ 'color': [] }, { 'background': [] }],
        [{ 'font': [] }],
        [{ 'align': [] }],
        ['clean']
      ]
    }
  }), []);

  useEffect(() => {
    const editor = quillRef.current?.getEditor();
    if (!editor) return;

    // Prevent Quill from auto-scrolling page/editor to top on formatting selection changes
    if (editor.scroll) {
      editor.scroll.intoView = () => {};
    }
    if (editor.selection) {
      editor.selection.scrollIntoView = () => {};
    }
    if (editor.root) {
      editor.root.scrollIntoView = () => {};
    }

    const nextValue = value ?? '';
    if (nextValue !== lastSyncedValue.current) {
      const currentHtml = editor.root.innerHTML;
      if (nextValue && currentHtml === '<p><br></p>') {
        editor.clipboard.dangerouslyPasteHTML(nextValue, 'silent');
      }
      lastSyncedValue.current = nextValue;
    }
  }, [value]);

  // Preserve scroll position when clicking toolbar formatting items, pickers, and headers
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let savedY = 0;
    let savedX = 0;
    let lockTimer: any = null;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.closest('.ql-toolbar, .ql-picker, .ql-picker-options, .ql-picker-item, .ql-stroke, .ql-fill')) {
        savedY = window.scrollY;
        savedX = window.scrollX;

        if (lockTimer) clearInterval(lockTimer);

        let attempts = 0;
        lockTimer = setInterval(() => {
          window.scrollTo(savedX, savedY);
          attempts++;
          if (attempts > 12) {
            clearInterval(lockTimer);
            lockTimer = null;
          }
        }, 16);
      }
    };

    wrapper.addEventListener('mousedown', handlePointerDown as EventListener, true);
    wrapper.addEventListener('click', handlePointerDown as EventListener, true);

    return () => {
      if (lockTimer) clearInterval(lockTimer);
      wrapper.removeEventListener('mousedown', handlePointerDown as EventListener, true);
      wrapper.removeEventListener('click', handlePointerDown as EventListener, true);
    };
  }, []);

  const ReactQuillComponent = ReactQuill as any;

  return (
    <div ref={wrapperRef} className="react-quill-wrapper">
      <ReactQuillComponent
        ref={quillRef}
        theme="snow"
        value={value ?? ''}
        onChange={onChange}
        modules={modules || defaultModules}
        placeholder={placeholder}
      />
    </div>
  );
};

export default CustomReactQuill;
