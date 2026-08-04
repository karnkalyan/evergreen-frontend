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

    // Prevent Quill & Browser from scrolling to top of editor when focusing or formatting
    if (editor.scroll) {
      editor.scroll.intoView = () => {};
    }
    if (editor.selection) {
      editor.selection.scrollIntoView = () => {};
    }
    if (editor.root) {
      editor.root.scrollIntoView = () => {};

      // Override root.focus to enforce preventScroll: true
      const nativeFocus = editor.root.focus;
      editor.root.focus = function(options?: FocusOptions) {
        try {
          return nativeFocus.call(this, { preventScroll: true, ...options });
        } catch (e) {
          return nativeFocus.call(this);
        }
      };
    }

    // Override editor.focus to enforce preventScroll: true
    const nativeEditorFocus = editor.focus;
    if (nativeEditorFocus) {
      editor.focus = function() {
        if (editor.root) {
          try {
            editor.root.focus({ preventScroll: true });
            return;
          } catch (e) {}
        }
        return nativeEditorFocus.call(this);
      };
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
    let savedY = 0;
    let savedX = 0;
    let lockTimer: any = null;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      if (wrapperRef.current && (wrapperRef.current.contains(target) || target.closest('.ql-picker-options, .ql-picker-item'))) {
        savedY = window.scrollY;
        savedX = window.scrollX;

        if (lockTimer) clearInterval(lockTimer);

        let attempts = 0;
        lockTimer = setInterval(() => {
          if (savedY > 0 || savedX > 0) {
            window.scrollTo(savedX, savedY);
          }
          attempts++;
          if (attempts > 20) {
            clearInterval(lockTimer);
            lockTimer = null;
          }
        }, 16);
      }
    };

    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('click', handlePointerDown, true);

    return () => {
      if (lockTimer) clearInterval(lockTimer);
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('click', handlePointerDown, true);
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
