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
    if (editor.scroll && typeof editor.scroll.intoView === 'function') {
      editor.scroll.intoView = () => {};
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

  // Preserve scroll position when clicking toolbar formatting items
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const handleToolbarMouseDown = (e: MouseEvent) => {
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      const restoreScroll = () => {
        window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' as ScrollBehavior });
      };

      requestAnimationFrame(restoreScroll);
      setTimeout(restoreScroll, 0);
      setTimeout(restoreScroll, 50);
    };

    const toolbarEl = wrapper.querySelector('.ql-toolbar');
    if (toolbarEl) {
      toolbarEl.addEventListener('mousedown', handleToolbarMouseDown as EventListener);
      toolbarEl.addEventListener('click', handleToolbarMouseDown as EventListener);
    }

    return () => {
      if (toolbarEl) {
        toolbarEl.removeEventListener('mousedown', handleToolbarMouseDown as EventListener);
        toolbarEl.removeEventListener('click', handleToolbarMouseDown as EventListener);
      }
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
