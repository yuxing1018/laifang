import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { NotebookPage } from '../types/notes';

interface ScanViewerModalProps {
  page: NotebookPage | null;
  allPages: NotebookPage[];
  initialScanIndex?: number;
  onClose: () => void;
  onSwitchPage: (pageId: string) => void;
}

export const ScanViewerModal: React.FC<ScanViewerModalProps> = ({
  page,
  allPages,
  initialScanIndex = 0,
  onClose,
  onSwitchPage,
}) => {
  const [scanIndex, setScanIndex] = useState(initialScanIndex);
  const [zoom, setZoom] = useState(1);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setScanIndex(initialScanIndex);
    setZoom(1);
    setImgError(false);
  }, [page?.id, initialScanIndex]);

  useEffect(() => {
    if (!page) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))));
      if (e.key === '-') setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [page, onClose]);

  if (!page) return null;

  const activeScan = page.scans[scanIndex] || page.scans[0];
  const currentIdx = allPages.findIndex((p) => p.id === page.id);
  const prevPage = currentIdx > 0 ? allPages[currentIdx - 1] : null;
  const nextPage = currentIdx >= 0 && currentIdx < allPages.length - 1 ? allPages[currentIdx + 1] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#141518]/88 text-[#F5F5F4]"
      role="dialog"
      aria-modal="true"
      aria-label={`原始手稿查看器：${page.id} ${page.title}`}
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 bg-[#1A1B1F] px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[14px] font-medium">
            <span className="font-mono text-[#E5E7EB]">{page.id}</span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span className="truncate">{page.title}</span>
          </div>
          <div className="mt-0.5 text-[13px] text-white/60">
            {page.scanCode}
            {activeScan?.note ? ` · ${activeScan.note}` : ''}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Duplicate scan switcher if page has multiple scans */}
          {page.scans.length > 1 && (
            <div className="mr-2 flex items-center gap-1 rounded border border-white/15 bg-black/25 p-0.5 text-[14px]">
              {page.scans.map((s, idx) => (
                <button
                  key={s.url}
                  type="button"
                  onClick={() => {
                    setScanIndex(idx);
                    setImgError(false);
                  }}
                  className={`whitespace-nowrap rounded px-2.5 py-1 transition-colors ${
                    idx === scanIndex
                      ? 'bg-white text-[#141518] font-medium'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {idx === 0 ? '主扫描件' : '重复扫描件'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white/85 hover:bg-white/10"
            aria-label="缩小"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-12 text-center font-mono text-[13px] tabular-nums text-white/80">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white/85 hover:bg-white/10"
            aria-label="放大"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="flex h-9 w-9 items-center justify-center rounded border border-white/15 text-white/85 hover:bg-white/10"
            aria-label="重置缩放"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-5 w-px bg-white/15" />

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 items-center gap-1.5 rounded bg-white/10 px-3 text-[14px] text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
            <span>关闭</span>
          </button>
        </div>
      </div>

      {/* Scrollable image canvas */}
      <div
        className="relative flex-1 overflow-auto p-4 sm:p-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="mx-auto flex min-h-full w-fit items-center justify-center">
          {imgError ? (
            <div className="rounded border border-white/15 bg-white/5 px-8 py-12 text-center">
              <div className="text-[15px] font-medium text-white">原稿图片暂时无法加载</div>
              <div className="mt-2 text-[13px] text-white/60">
                文件路径：{activeScan?.url}
              </div>
            </div>
          ) : (
            <img
              src={activeScan?.url}
              alt={activeScan?.label || page.title}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              style={{
                width: `${Math.round(860 * zoom)}px`,
                maxWidth: zoom <= 1 ? '100%' : 'none',
              }}
              className="preserve-scan-white h-auto rounded bg-white shadow-2xl transition-[width] duration-150"
            />
          )}
        </div>
      </div>

      {/* Bottom page switcher */}
      <div className="flex items-center justify-between border-t border-white/12 bg-[#1A1B1F] px-4 py-2.5 text-[14px] sm:px-6">
        <button
          type="button"
          disabled={!prevPage}
          onClick={() => prevPage && onSwitchPage(prevPage.id)}
          className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-white/80 hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="truncate">{prevPage ? `上一页：${prevPage.id} ${prevPage.title}` : '已是首页'}</span>
        </button>

        <span className="hidden font-mono text-[13px] text-white/55 sm:inline tabular-nums">
          {currentIdx + 1} / {allPages.length}
        </span>

        <button
          type="button"
          disabled={!nextPage}
          onClick={() => nextPage && onSwitchPage(nextPage.id)}
          className="flex items-center gap-1.5 rounded px-2.5 py-1.5 text-white/80 hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <span className="truncate">{nextPage ? `下一页：${nextPage.id} ${nextPage.title}` : '已是末页'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
