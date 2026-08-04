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

  const handleChange = (content: string) => {
    lastSyncedValue.current = content;
    onChange(content);
  };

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
      if (nextValue && (currentHtml === '<p><br></p>' || currentHtml === '')) {
        editor.clipboard.dangerouslyPasteHTML(nextValue, 'silent');
      }
      lastSyncedValue.current = nextValue;
    }
  }, [value]);

  // Prevent toolbar clicks from taking focus away from editor (keeps text selected) & preserve scroll position
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let savedX = 0;
    let savedY = 0;

    const handleToolbarMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const toolbarItem = target.closest('.ql-toolbar, .ql-picker, .ql-picker-options, .ql-picker-item, .ql-stroke, .ql-fill');
      
      if (toolbarItem) {
        // Prevent default mousedown behavior so editor does NOT lose focus or deselect text
        e.preventDefault();

        savedX = window.scrollX;
        savedY = window.scrollY;

        requestAnimationFrame(() => {
          window.scrollTo(savedX, savedY);
          setTimeout(() => {
            window.scrollTo(savedX, savedY);
          }, 0);
        });
      }
    };

    wrapper.addEventListener('mousedown', handleToolbarMouseDown, false);

    return () => {
      wrapper.removeEventListener('mousedown', handleToolbarMouseDown, false);
    };
  }, []);

  const ReactQuillComponent = ReactQuill as any;

  return (
    <div ref={wrapperRef} className="react-quill-wrapper">
      <ReactQuillComponent
        ref={quillRef}
        theme="snow"
        value={value ?? ''}
        onChange={handleChange}
        modules={modules || defaultModules}
        placeholder={placeholder}
      />
    </div>
  );
};

export default CustomReactQuill;
