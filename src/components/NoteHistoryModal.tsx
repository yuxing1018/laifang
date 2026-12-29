import React from 'react';
import { History, RotateCcw, X } from 'lucide-react';
import { NoteEditRecord, NoteEntry, NoteRevision } from '../types/notes';

interface NoteHistoryModalProps {
  entry: NoteEntry | null;
  editRecord?: NoteEditRecord;
  originalText: string;
  onClose: () => void;
  onRestoreOriginal: (entryId: string) => void;
  onRestoreRevision: (entryId: string, revision: NoteRevision) => void;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
      d.getHours()
    )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  } catch {
    return iso;
  }
}

export const NoteHistoryModal: React.FC<NoteHistoryModalProps> = ({
  entry,
  editRecord,
  originalText,
  onClose,
  onRestoreOriginal,
  onRestoreRevision,
}) => {
  if (!entry) return null;

  const revisions = editRecord?.revisions || [];
  const isEdited = Boolean(editRecord?.editedText !== undefined);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="笔记修改历史"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-[620px] flex-col rounded-md border border-[#E6E4DD] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#1D4E89]" />
            <h2 className="text-[16px] font-semibold text-[#111827]">
              修改历史 · {entry.pageId}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded text-[#71757E] hover:bg-[#FAF9F6] hover:text-[#1F2024]"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Untouched OCR Baseline */}
          <section className="rounded border border-[#E6E4DD] bg-[#FAF9F6] p-3.5">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px] font-medium text-[#1D4E89]">
                {entry.isUserAdded ? '初始创建文本（独立保存）' : '原始 OCR / 转录文本（只读保护）'}
              </div>
              {isEdited && (
                <button
                  type="button"
                  onClick={() => onRestoreOriginal(entry.id)}
                  className="flex items-center gap-1 rounded border border-[#1D4E89] bg-white px-2.5 py-0.5 text-[14px] text-[#1D4E89] hover:bg-[#F1F5FA]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>恢复原始文字</span>
                </button>
              )}
            </div>
            <pre className="whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-[#1F2024]">
              {originalText || '（空）'}
            </pre>
          </section>

          {/* Current Edited Text */}
          {isEdited && (
            <section className="rounded border border-[#D4D1C7] bg-white p-3.5">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[13px]">
                <span className="font-medium text-[#111827]">当前展示（已修改版本）</span>
                {editRecord?.updatedAt && (
                  <span className="tabular-nums text-[#71757E]">
                    更新于 {formatTime(editRecord.updatedAt)}
                  </span>
                )}
              </div>
              <pre className="whitespace-pre-wrap break-words font-sans text-[15px] leading-relaxed text-[#1F2024]">
                {editRecord?.editedText}
              </pre>
            </section>
          )}

          {/* Revision timeline */}
          <section>
            <div className="mb-2 text-[13px] font-medium text-[#71757E]">
              历史版本记录（{revisions.length}）
            </div>
            {revisions.length === 0 ? (
              <div className="rounded border border-dashed border-[#D4D1C7] px-4 py-6 text-center text-[14px] text-[#71757E]">
                该条笔记尚未产生修改记录，当前显示即为原始文本。
              </div>
            ) : (
              <ol className="divide-y divide-[#ECEAE2] rounded border border-[#E6E4DD]">
                {revisions.map((rev, idx) => (
                  <li key={rev.id} className="p-3.5">
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-[13px]">
                        <span className="font-mono text-[#1D4E89]">v{revisions.length - idx}</span>
                        <span className="font-medium text-[#1F2024]">{rev.summary}</span>
                        <span className="tabular-nums text-[#71757E]">
                          {formatTime(rev.timestamp)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRestoreRevision(entry.id, rev)}
                        className="flex items-center gap-1 rounded border border-[#D4D1C7] px-2.5 py-0.5 text-[14px] text-[#4B4E57] hover:border-[#1D4E89] hover:text-[#1D4E89]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>恢复此版</span>
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap break-words font-sans text-[14px] leading-relaxed text-[#4B4E57]">
                      {rev.text}
                    </pre>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#E6E4DD] px-5 py-3">
          <span className="text-[13px] text-[#71757E]">
            电子文字修改不会影响原始手写扫描图片。
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#D4D1C7] px-4 py-1 text-[14px] text-[#4B4E57] hover:bg-[#FAF9F6]"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};
