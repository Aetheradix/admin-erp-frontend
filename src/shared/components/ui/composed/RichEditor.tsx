import React, { useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import { cn } from '@/utils/cn';

interface RichEditorTextChangeEvent {
  htmlValue?: string;
  textValue?: string;
}

interface RichEditorProps {
  value?: string;
  onTextChange?: (e: RichEditorTextChangeEvent) => void;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  readOnly?: boolean;
}

export const RichEditor = React.forwardRef<HTMLDivElement, RichEditorProps>(
  ({ value = '', onTextChange, className, style, placeholder, readOnly = false }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const quillRef = useRef<Quill | null>(null);
    const onTextChangeRef = useRef(onTextChange);
    const initialValueRef = useRef(value);
    const initialPlaceholderRef = useRef(placeholder);
    const initialReadOnlyRef = useRef(readOnly);

    useEffect(() => {
      onTextChangeRef.current = onTextChange;
    }, [onTextChange]);

    useEffect(() => {
      const container = containerRef.current;
      if (!container || quillRef.current) return;

      const editorContainer = document.createElement('div');
      container.appendChild(editorContainer);

      const quill = new Quill(editorContainer, {
        theme: 'snow',
        placeholder: initialPlaceholderRef.current,
        readOnly: initialReadOnlyRef.current,
        modules: {
          toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            ['link', 'image'],
            ['clean'],
          ],
        },
      });
      quillRef.current = quill;

      if (initialValueRef.current) {
        quill.clipboard.dangerouslyPasteHTML(DOMPurify.sanitize(initialValueRef.current));
      }

      quill.on('text-change', () => {
        const htmlValue = quill.root.innerHTML || '';
        const textValue = quill.getText() || '';

        onTextChangeRef.current?.({
          htmlValue,
          textValue,
        });
      });

      return () => {
        quillRef.current = null;
        container.innerHTML = '';
      };
    }, []);

    useEffect(() => {
      const quill = quillRef.current;
      if (!quill) return;
      quill.enable(!readOnly);
    }, [readOnly]);

    useEffect(() => {
      const quill = quillRef.current;
      if (!quill) return;
      if (placeholder !== undefined) {
        quill.root.setAttribute('data-placeholder', placeholder);
      }
    }, [placeholder]);

    useEffect(() => {
      const quill = quillRef.current;
      if (!quill) return;
      const sanitized = DOMPurify.sanitize(value || '');
      if (!sanitized) {
        if (quill.getText().trim().length > 0) {
          quill.setText('');
        }
        return;
      }
      if (sanitized !== quill.root.innerHTML) {
        quill.clipboard.dangerouslyPasteHTML(sanitized);
      }
    }, [value]);

    return (
      <div
        ref={(node) => {
          (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;

          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            ref.current = node;
          }
        }}
        className={cn(
          'overflow-hidden border border-border-subtle bg-white shadow-soft rounded-2xl',
          className
        )}
        style={style}
      />
    );
  }
);

RichEditor.displayName = 'RichEditor';
