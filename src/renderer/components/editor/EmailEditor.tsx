import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Placeholder from '@tiptap/extension-placeholder';
import { ResizableImage } from './ResizableImage';
import { FontSize } from './FontSize';
import { Toolbar } from './Toolbar';

interface EmailEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export const EmailEditor = ({
  content,
  onChange,
  placeholder = '이메일 본문을 작성하세요...',
}: EmailEditorProps) => {
  const isInternalUpdate = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      ResizableImage,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline cursor-pointer',
          title: 'Ctrl+클릭으로 링크 열기',
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph', 'listItem'],
      }),
      Underline,
      TextStyle,
      FontSize,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    onUpdate: ({ editor }) => {
      isInternalUpdate.current = true;
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[300px] p-4 text-black',
        style: 'color: #000000;',
      },
      handleClick: (view, pos, event) => {
        // Ctrl+클릭으로 링크 열기
        if (event.ctrlKey || event.metaKey) {
          const target = event.target as HTMLElement;
          const link = target.closest('a');
          if (link && link.href) {
            event.preventDefault();
            window.open(link.href, '_blank', 'noopener,noreferrer');
            return true;
          }
        }
        return false;
      },
    },
  });

  // 외부에서 content가 변경되면 에디터 내용 업데이트
  useEffect(() => {
    if (editor && !isInternalUpdate.current) {
      const currentContent = editor.getHTML();
      const isEmpty = (html: string) => !html || html === '<p></p>' || html.trim() === '';
      
      if (content !== currentContent) {
        editor.commands.setContent(content, false);
        // 템플릿 처음 로드 시 - 시작 위치로 커서 이동
        if (!isEmpty(content) && isEmpty(currentContent)) {
          editor.commands.focus('start');
        }
      }
    }
    isInternalUpdate.current = false;
  }, [content, editor]);

  return (
    <div className="flex flex-col">
      <Toolbar editor={editor} />
      <div className="border-t border-[#ddd] bg-white text-black max-h-[500px] overflow-y-auto">
        <EditorContent editor={editor} className="[&_.ProseMirror]:text-black" />
      </div>
    </div>
  );
};
