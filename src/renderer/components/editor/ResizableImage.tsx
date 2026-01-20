import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState, useCallback, useRef, useEffect } from 'react';

// 리사이즈 가능한 이미지 컴포넌트
const ResizableImageComponent = ({ node, updateAttributes, selected }: any) => {
  const [isResizing, setIsResizing] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(1);
  const imageRef = useRef<HTMLImageElement>(null);
  const resizeDataRef = useRef({ startX: 0, startWidth: 0, ratio: 1 });

  const { src, alt, width, height } = node.attrs;

  // 이미지 로드 시 비율 계산
  useEffect(() => {
    if (imageRef.current && imageRef.current.naturalWidth) {
      const ratio = imageRef.current.naturalWidth / imageRef.current.naturalHeight;
      setAspectRatio(ratio);
      resizeDataRef.current.ratio = ratio;
    }
  }, [src]);

  const handleMouseDown = useCallback((e: React.MouseEvent, corner: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    // 시작 시점의 값들을 ref에 저장 (클로저 문제 방지)
    const currentWidth = width || imageRef.current?.offsetWidth || 300;
    const ratio = imageRef.current 
      ? imageRef.current.naturalWidth / imageRef.current.naturalHeight 
      : aspectRatio;
    
    resizeDataRef.current = {
      startX: e.clientX,
      startWidth: currentWidth,
      ratio: ratio,
    };
    
    setIsResizing(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const { startX, startWidth, ratio } = resizeDataRef.current;
      
      // 마우스 이동량 계산 (감도 조절: 1:1 비율로 자연스럽게)
      const deltaX = moveEvent.clientX - startX;
      
      // 새 크기 계산 (시작 크기 + 이동량)
      let newWidth = startWidth + deltaX;
      
      // 최소/최대 크기 제한
      newWidth = Math.max(50, Math.min(newWidth, 800));
      const newHeight = Math.round(newWidth / ratio);
      
      // requestAnimationFrame으로 부드러운 업데이트
      requestAnimationFrame(() => {
        updateAttributes({ 
          width: Math.round(newWidth),
          height: newHeight,
        });
      });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    // 드래그 중 커서 및 선택 방지
    document.body.style.cursor = 'se-resize';
    document.body.style.userSelect = 'none';
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [width, aspectRatio, updateAttributes]);

  // 크기 직접 입력
  const handleSizeChange = useCallback((newWidth: number) => {
    const newHeight = Math.round(newWidth / aspectRatio);
    updateAttributes({ width: newWidth, height: newHeight });
  }, [aspectRatio, updateAttributes]);

  return (
    <NodeViewWrapper className="inline-block relative">
      <div 
        className={`relative inline-block group ${selected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}`}
        style={{ width: width || 'auto', maxWidth: '100%' }}
      >
        <img
          ref={imageRef}
          src={src}
          alt={alt || ''}
          style={{ 
            width: width ? `${width}px` : 'auto',
            height: height ? `${height}px` : 'auto',
            maxWidth: '100%',
          }}
          className="block"
          draggable={false}
          onLoad={() => {
            if (imageRef.current && !width) {
              setAspectRatio(imageRef.current.naturalWidth / imageRef.current.naturalHeight);
            }
          }}
        />
        
        {/* 선택됐을 때 리사이즈 핸들 표시 */}
        {selected && (
          <>
            {/* 크기 표시 & 조절 UI */}
            <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 bg-black/80 text-white text-xs px-2 py-1 rounded flex items-center gap-2 whitespace-nowrap">
              <button
                onClick={() => handleSizeChange(Math.max(50, (width || 300) - 50))}
                className="hover:bg-white/20 px-1 rounded"
              >
                −
              </button>
              <span>{width || imageRef.current?.offsetWidth || '?'} × {height || imageRef.current?.offsetHeight || '?'}</span>
              <button
                onClick={() => handleSizeChange(Math.min(800, (width || 300) + 50))}
                className="hover:bg-white/20 px-1 rounded"
              >
                +
              </button>
            </div>

            {/* 리사이즈 핸들 - 우하단 */}
            <div
              className="absolute -right-2 -bottom-2 w-4 h-4 bg-blue-500 rounded-full cursor-se-resize hover:bg-blue-600 shadow-lg"
              onMouseDown={(e) => handleMouseDown(e, 'se')}
            />
            
            {/* 리사이즈 핸들 - 우측 */}
            <div
              className="absolute -right-2 top-1/2 -translate-y-1/2 w-3 h-6 bg-blue-500 rounded cursor-e-resize hover:bg-blue-600 shadow-lg"
              onMouseDown={(e) => handleMouseDown(e, 'e')}
            />
          </>
        )}
      </div>
    </NodeViewWrapper>
  );
};

// TipTap 확장
export const ResizableImage = Node.create({
  name: 'image',
  
  group: 'inline',
  inline: true,
  draggable: true,
  
  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      title: {
        default: null,
      },
      width: {
        default: null,
      },
      height: {
        default: null,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'img[src]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageComponent);
  },

  addCommands() {
    return {
      setImage: (options: { src: string; alt?: string; title?: string; width?: number; height?: number }) => ({ commands }: any) => {
        return commands.insertContent({
          type: this.name,
          attrs: options,
        });
      },
    };
  },
});
