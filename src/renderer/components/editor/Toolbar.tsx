import { type Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Link as LinkIcon,
  Image as ImageIcon,
  Highlighter,
  Palette,
  Minus,
  IndentDecrease,
  IndentIncrease,
  Type,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useCallback, useRef } from 'react';

interface ToolbarProps {
  editor: Editor | null;
}

interface ToolbarButtonProps {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
  title?: string;
}

const ToolbarButton = ({ onClick, isActive, disabled, children, title }: ToolbarButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    className={cn(
      'p-2 rounded hover:bg-[#e5e5e5] transition-colors text-[#333]',
      isActive && 'bg-[#ddd] text-[#000]',
      disabled && 'opacity-50 cursor-not-allowed'
    )}
  >
    {children}
  </button>
);

const Divider = () => <div className="w-px h-6 bg-[#ddd] mx-1" />;

const fontSizes = [
  { label: '작게', value: '12px' },
  { label: '보통', value: '14px' },
  { label: '크게', value: '16px' },
  { label: '더 크게', value: '18px' },
  { label: '아주 크게', value: '24px' },
  { label: '제목 3', value: '20px', heading: 3 },
  { label: '제목 2', value: '24px', heading: 2 },
  { label: '제목 1', value: '32px', heading: 1 },
];

export const Toolbar = ({ editor }: ToolbarProps) => {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [showFontSizePicker, setShowFontSizePicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const colors = [
    '#000000', '#333333', '#666666', '#999999',
    '#ef4444', '#f97316', '#eab308', '#22c55e',
    '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6',
  ];

  const highlightColors = [
    '#fef08a', '#fde047', '#fbbf24', '#fb923c',
    '#bef264', '#86efac', '#5eead4', '#7dd3fc',
    '#c4b5fd', '#f9a8d4', '#fda4af', '#ffffff',
  ];

  // 링크 추가
  const setLink = useCallback(() => {
    if (!editor) return;

    if (linkUrl) {
      const url = linkUrl.startsWith('http') ? linkUrl : `https://${linkUrl}`;
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: url })
        .run();
    } else {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    }

    setShowLinkInput(false);
    setLinkUrl('');
  }, [editor, linkUrl]);

  // 이미지 파일 선택 핸들러
  const handleImageSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    if (!editor) return;
    
    const file = event.target.files?.[0];
    if (!file) return;

    // 파일 크기 체크 (25MB 제한 - Gmail 기준)
    if (file.size > 25 * 1024 * 1024) {
      alert('이미지 크기는 25MB 이하만 가능합니다.');
      return;
    }

    // 파일을 Base64로 변환
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      if (base64) {
        editor.chain().focus().setImage({ src: base64 }).run();
      }
    };
    reader.readAsDataURL(file);

    // input 초기화 (같은 파일 다시 선택 가능하도록)
    event.target.value = '';
  }, [editor]);

  // 이미지 추가 버튼 클릭
  const handleImageClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  if (!editor) return null;

  return (
    <div className="flex items-center flex-wrap gap-1 p-2 bg-[#f5f5f5] border-b border-[#ddd]">
      {/* 실행 취소/다시 실행 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="실행 취소"
      >
        <Undo className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="다시 실행"
      >
        <Redo className="h-4 w-4" />
      </ToolbarButton>

      <Divider />

      {/* 글씨 크기 */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setShowFontSizePicker(!showFontSizePicker);
            setShowColorPicker(false);
            setShowHighlightPicker(false);
            setShowLinkInput(false);
          }}
          className="flex items-center gap-1 px-2 py-1.5 rounded hover:bg-[#e5e5e5] transition-colors text-[#333] text-sm"
          title="글씨 크기"
        >
          <Type className="h-4 w-4" />
          <ChevronDown className="h-3 w-3" />
        </button>
        {showFontSizePicker && (
          <div className="absolute top-full left-0 mt-2 py-1 bg-white rounded-xl shadow-xl border border-gray-200 z-50 min-w-[140px]">
            <p className="px-3 py-1 text-xs font-medium text-gray-500">글씨 크기</p>
            {fontSizes.map((size) => (
              <button
                key={size.label}
                onClick={() => {
                  if (size.heading) {
                    editor.chain().focus().toggleHeading({ level: size.heading as 1 | 2 | 3 }).run();
                  } else {
                    // @ts-ignore - FontSize extension command
                    editor.chain().focus().setFontSize(size.value).run();
                  }
                  setShowFontSizePicker(false);
                }}
                className="w-full px-3 py-1.5 text-left text-sm text-black hover:bg-gray-100 transition-colors"
                style={{ fontSize: size.value }}
              >
                {size.label}
              </button>
            ))}
            <div className="border-t border-gray-200 mt-1 pt-1">
              <button
                onClick={() => {
                  // @ts-ignore - FontSize extension command
                  editor.chain().focus().unsetFontSize().run();
                  editor.chain().focus().setParagraph().run();
                  setShowFontSizePicker(false);
                }}
                className="w-full px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-100 transition-colors"
              >
                기본 크기로
              </button>
            </div>
          </div>
        )}
      </div>

      <Divider />

      {/* 텍스트 스타일 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBold().run()}
        isActive={editor.isActive('bold')}
        title="굵게 (Ctrl+B)"
      >
        <Bold className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleItalic().run()}
        isActive={editor.isActive('italic')}
        title="기울임 (Ctrl+I)"
      >
        <Italic className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        isActive={editor.isActive('underline')}
        title="밑줄 (Ctrl+U)"
      >
        <Underline className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleStrike().run()}
        isActive={editor.isActive('strike')}
        title="취소선"
      >
        <Strikethrough className="h-4 w-4" />
      </ToolbarButton>

      <Divider />

      {/* 색상 */}
      <div className="relative">
        <ToolbarButton
          onClick={() => {
            setShowColorPicker(!showColorPicker);
            setShowHighlightPicker(false);
          }}
          title="텍스트 색상"
        >
          <Palette className="h-4 w-4" />
        </ToolbarButton>
        {showColorPicker && (
          <div className="absolute top-full left-0 mt-2 p-3 bg-white rounded-xl shadow-xl border border-gray-200 z-50 min-w-[200px]">
            <p className="text-xs font-medium text-gray-500 mb-2">텍스트 색상</p>
            <div className="grid grid-cols-4 gap-2">
              {colors.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    editor.chain().focus().setColor(color).run();
                    setShowColorPicker(false);
                  }}
                  className="w-10 h-10 rounded-lg border-2 border-gray-200 hover:border-gray-400 hover:scale-110 transition-all"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
            <button
              onClick={() => {
                editor.chain().focus().unsetColor().run();
                setShowColorPicker(false);
              }}
              className="mt-3 w-full py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              색상 제거
            </button>
          </div>
        )}
      </div>

      {/* 하이라이트 */}
      <div className="relative">
        <ToolbarButton
          onClick={() => {
            setShowHighlightPicker(!showHighlightPicker);
            setShowColorPicker(false);
          }}
          isActive={editor.isActive('highlight')}
          title="형광펜"
        >
          <Highlighter className="h-4 w-4" />
        </ToolbarButton>
        {showHighlightPicker && (
          <div className="absolute top-full left-0 mt-2 p-3 bg-white rounded-xl shadow-xl border border-gray-200 z-50 min-w-[200px]">
            <p className="text-xs font-medium text-gray-500 mb-2">하이라이트 색상</p>
            <div className="grid grid-cols-4 gap-2">
              {highlightColors.map((color) => (
                <button
                  key={color}
                  onClick={() => {
                    editor.chain().focus().toggleHighlight({ color }).run();
                    setShowHighlightPicker(false);
                  }}
                  className="w-10 h-10 rounded-lg border-2 border-gray-200 hover:border-gray-400 hover:scale-110 transition-all"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
            <button
              onClick={() => {
                editor.chain().focus().unsetHighlight().run();
                setShowHighlightPicker(false);
              }}
              className="mt-3 w-full py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              하이라이트 제거
            </button>
          </div>
        )}
      </div>

      <Divider />

      {/* 정렬 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        isActive={editor.isActive({ textAlign: 'left' })}
        title="왼쪽 정렬"
      >
        <AlignLeft className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        isActive={editor.isActive({ textAlign: 'center' })}
        title="가운데 정렬"
      >
        <AlignCenter className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        isActive={editor.isActive({ textAlign: 'right' })}
        title="오른쪽 정렬"
      >
        <AlignRight className="h-4 w-4" />
      </ToolbarButton>

      <Divider />

      {/* 리스트 */}
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        isActive={editor.isActive('bulletList')}
        title="글머리 기호 목록"
      >
        <List className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        isActive={editor.isActive('orderedList')}
        title="번호 매기기 목록"
      >
        <ListOrdered className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().liftListItem('listItem').run()}
        disabled={!editor.can().liftListItem('listItem')}
        title="들여쓰기 감소 (Shift+Tab)"
      >
        <IndentDecrease className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().sinkListItem('listItem').run()}
        disabled={!editor.can().sinkListItem('listItem')}
        title="들여쓰기 증가 (Tab)"
      >
        <IndentIncrease className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        isActive={editor.isActive('blockquote')}
        title="인용구"
      >
        <Quote className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        title="구분선"
      >
        <Minus className="h-4 w-4" />
      </ToolbarButton>

      <Divider />

      {/* 링크 */}
      <div className="relative">
        <ToolbarButton
          onClick={() => {
            setShowLinkInput(!showLinkInput);
            setShowColorPicker(false);
            setShowHighlightPicker(false);
          }}
          isActive={editor.isActive('link')}
          title="링크"
        >
          <LinkIcon className="h-4 w-4" />
        </ToolbarButton>
        {showLinkInput && (
          <div className="absolute top-full right-0 mt-2 p-3 bg-white rounded-xl shadow-xl border border-gray-200 z-50 min-w-[280px]">
            <p className="text-xs font-medium text-gray-500 mb-2">링크 URL</p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="https://example.com"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={(e) => e.key === 'Enter' && setLink()}
                autoFocus
              />
              <button
                onClick={setLink}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
              >
                적용
              </button>
            </div>
            {editor.isActive('link') && (
              <button
                onClick={() => {
                  editor.chain().focus().unsetLink().run();
                  setShowLinkInput(false);
                  setLinkUrl('');
                }}
                className="mt-2 w-full py-2 text-sm text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                링크 제거
              </button>
            )}
          </div>
        )}
      </div>

      {/* 이미지 */}
      <ToolbarButton onClick={handleImageClick} title="이미지 삽입">
        <ImageIcon className="h-4 w-4" />
      </ToolbarButton>

      {/* 숨겨진 파일 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleImageSelect}
        className="hidden"
      />
    </div>
  );
};
