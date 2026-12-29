import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  History,
  Pencil,
  Star,
  Trash2,
} from 'lucide-react';
import { NoteEntry, TopicId, VerificationMap } from '../types/notes';
import { RichText } from './RichText';
import { FloatPnLSheet, IslandReversalSVG } from './VectorDiagrams';

export interface NoteEditPayload {
  text: string;
  marker: string;
  topics: TopicId[];
  keywords: string[];
}

interface NoteItemBlockProps {
  entry: NoteEntry;
  /** Minimal source link shown only in cross-page views (Topic, Date, Search, Starred) */
  showSourceMeta?: boolean;
  /** Whether this entry is currently focused/highlighted by a jump */
  isFocused?: boolean;
  highlightQuery?: string;
  verifications: VerificationMap;
  /** Interaction states */
  isStarred?: boolean;
  isToolbarOpen?: boolean;
  isEditing?: boolean;
  hasHistory?: boolean;
  historyCount?: number;
  currentEditText?: string;
  /** Reorder controls (enabled in single-page views) */
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: (entryId: string) => void;
  onMoveDown?: (entryId: string) => void;
  onToggleStar?: (entryId: string) => void;
  onSingleClickNote?: (entry: NoteEntry) => void;
  onDoubleClickNote?: (entry: NoteEntry) => void;
  onStartEdit?: (entry: NoteEntry) => void;
  onAutoSaveEdit?: (entryId: string, payload: NoteEditPayload, commitRevision?: boolean) => void;
  onFinishEdit?: (entryId: string, finalText: string) => void;
  onOpenHistory?: (entry: NoteEntry) => void;
  onDeleteEntry?: (entry: NoteEntry) => void;
  onJumpToPage?: (pageId: string, entryId?: string) => void;
  onOpenScan?: (pageId: string) => void;
  onClickUncertain?: (uncertainId: string) => void;
}

export const NoteItemBlock: React.FC<NoteItemBlockProps> = ({
  entry,
  showSourceMeta = false,
  isFocused = false,
  highlightQuery,
  verifications,
  isStarred = false,
  isToolbarOpen = false,
  isEditing = false,
  hasHistory = false,
  historyCount = 0,
  currentEditText = '',
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onToggleStar,
  onSingleClickNote,
  onDoubleClickNote,
  onStartEdit,
  onAutoSaveEdit,
  onFinishEdit,
  onOpenHistory,
  onDeleteEntry,
  onJumpToPage,
  onOpenScan,
  onClickUncertain,
}) => {
  const isTitle = entry.layout === 'title';
  const isRedHeader = entry.layout === 'red-boxed-header';

  const [draftText, setDraftText] = useState(currentEditText);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dirtyRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // Sync draft when entering edit mode
  useEffect(() => {
    if (isEditing) {
      finishedRef.current = false;
      setDraftText(currentEditText);
      setSaveState('idle');
      dirtyRef.current = false;
      window.setTimeout(() => {
        const el = textareaRef.current;
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
          el.style.height = 'auto';
          el.style.height = `${el.scrollHeight}px`;
        }
      }, 10);
    } else if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    // Intentionally reset only on edit toggle / entry switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, entry.id]);

  // Auto-resize textarea to match document line height cleanly
  useEffect(() => {
    if (!isEditing) return;
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [draftText, isEditing]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const flushSave = (nextText: string, commitRevision: boolean) => {
    if (!onAutoSaveEdit) return;
    onAutoSaveEdit(
      entry.id,
      {
        text: nextText,
        marker: entry.marker || '',
        topics: entry.topics,
        keywords: entry.keywords,
      },
      commitRevision
    );
    dirtyRef.current = false;
    setSaveState('saved');
  };

  const scheduleAutoSave = (nextText: string) => {
    dirtyRef.current = true;
    setSaveState('saving');
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      flushSave(nextText, false);
    }, 500);
  };

  const commitAndFinish = (nextText: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (dirtyRef.current || nextText !== currentEditText) {
      flushSave(nextText, true);
    }
    onFinishEdit?.(entry.id, nextText);
  };

  const isMultiLine = draftText.includes('\n');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      commitAndFinish(draftText);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      commitAndFinish(draftText);
      return;
    }
    // Single-line note: Enter commits cleanly; multi-line note: Enter inserts newline (avoid accidental submit)
    if (e.key === 'Enter' && !e.shiftKey && !isMultiLine) {
      e.preventDefault();
      commitAndFinish(draftText);
    }
  };

  return (
    <article
      id={`entry-${entry.id}`}
      data-note-entry="true"
      onClick={(e) => {
        e.stopPropagation();
        if (isEditing) return;
        onSingleClickNote?.(entry);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (isEditing) return;
        onDoubleClickNote?.(entry);
      }}
      className={`relative scroll-mt-24 rounded-sm px-2 py-1 transition-colors select-text ${
        isFocused
          ? 'bg-[#1D4E89]/[0.06] ring-1 ring-[#1D4E89]/25'
          : isToolbarOpen && !isEditing
          ? 'bg-[#FAF9F6]/90 ring-1 ring-[#E6E4DD]'
          : ''
      }`}
    >
      {/* Floating compact toolbar — appears ONLY when double-clicked (or tapped on mobile), zero layout shift */}
      {isToolbarOpen && !isEditing && (
        <div
          data-note-toolbar="true"
          role="toolbar"
          aria-label="笔记操作"
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className="no-print absolute -top-8 right-1 z-20 flex items-center gap-0.5 rounded-md border border-[#E6E4DD] bg-white px-1 py-0.5 shadow-sm"
        >
          {onToggleStar && (
            <button
              type="button"
              onClick={() => onToggleStar(entry.id)}
              title={isStarred ? '取消星标' : '星标'}
              aria-label={isStarred ? '取消星标' : '星标'}
              aria-pressed={isStarred}
              className={`rounded p-1.5 transition-colors hover:bg-[#FAF9F6] ${
                isStarred ? 'text-[#B42318]' : 'text-[#71757E] hover:text-[#1F2024]'
              }`}
            >
              <Star className={`h-3.5 w-3.5 ${isStarred ? 'fill-current' : ''}`} />
            </button>
          )}

          {onStartEdit && entry.diagramId !== 'float-pnl-sheet' && (
            <button
              type="button"
              onClick={() => onStartEdit(entry)}
              title="编辑文字"
              aria-label="编辑文字"
              className="rounded p-1.5 text-[#71757E] transition-colors hover:bg-[#FAF9F6] hover:text-[#1D4E89]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}

          {onOpenHistory && (hasHistory || entry.isEdited) && (
            <button
              type="button"
              onClick={() => onOpenHistory(entry)}
              title="修改历史"
              aria-label="修改历史"
              className="flex items-center gap-0.5 rounded px-1.5 py-1 text-[#71757E] transition-colors hover:bg-[#FAF9F6] hover:text-[#1D4E89]"
            >
              <History className="h-3.5 w-3.5" />
              {historyCount > 0 && (
                <span className="font-mono text-[11px] tabular-nums">{historyCount}</span>
              )}
            </button>
          )}

          {canMoveUp && onMoveUp && (
            <button
              type="button"
              onClick={() => onMoveUp(entry.id)}
              title="上移"
              aria-label="上移"
              className="rounded p-1.5 text-[#71757E] transition-colors hover:bg-[#FAF9F6] hover:text-[#1D4E89]"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          )}

          {canMoveDown && onMoveDown && (
            <button
              type="button"
              onClick={() => onMoveDown(entry.id)}
              title="下移"
              aria-label="下移"
              className="rounded p-1.5 text-[#71757E] transition-colors hover:bg-[#FAF9F6] hover:text-[#1D4E89]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          )}

          {onDeleteEntry && (
            <button
              type="button"
              onClick={() => onDeleteEntry(entry)}
              title="删除"
              aria-label="删除"
              className="rounded p-1.5 text-[#71757E] transition-colors hover:bg-[#FAF9F6] hover:text-[#B42318]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Minimal source link shown only in Topic / Date / Search / Starred views */}
      {showSourceMeta && !isEditing && (
        <div className="mb-0.5 flex flex-wrap items-center gap-x-2 text-[13px] text-[#71757E]">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onJumpToPage?.(entry.pageId, entry.id);
            }}
            className="font-mono text-[#1D4E89] hover:underline"
          >
            {entry.pageId}
          </button>
          {entry.dateDisplay && (
            <span className="tabular-nums">
              {entry.dateDisplay}
              {entry.timeText ? ` ${entry.timeText}` : ''}
            </span>
          )}
        </div>
      )}

      {/* Main note content or seamless in-place editor */}
      {entry.diagramId === 'float-pnl-sheet' ? (
        <FloatPnLSheet onOpenScan={() => onOpenScan?.(entry.pageId)} />
      ) : (
        <div
          className={`flex items-start gap-2.5 ${
            isTitle
              ? 'pt-1 pb-0.5 reading-note-title font-semibold tracking-tight text-[#111827]'
              : 'reading-note-text text-[#1F2024]'
          }`}
        >
          {entry.marker && (
            <span
              className={`shrink-0 select-none ${
                entry.markerStyle === 'red-circle'
                  ? 'mark-red-circle mt-[0.2em]'
                  : entry.markerStyle === 'red-wave'
                  ? 'mark-dark-wave-underline mr-1 font-mono text-[0.84em] font-medium text-[#B42318]'
                  : 'min-w-[1.5rem] font-medium text-[#1F2024]'
              }`}
            >
              {entry.marker}
            </span>
          )}

          <div className="relative min-w-0 flex-1">
            {isEditing ? (
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={draftText}
                  rows={1}
                  placeholder="输入笔记内容…"
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraftText(val);
                    scheduleAutoSave(val);
                  }}
                  onKeyDown={handleKeyDown}
                  onBlur={() => commitAndFinish(draftText)}
                  className={`block w-full resize-none overflow-hidden rounded-sm bg-[#FAF9F6]/60 px-1 py-0 outline-none ring-1 ring-[#1D4E89]/35 placeholder:text-[#9CA3AF] ${
                    isTitle
                      ? 'reading-note-title font-semibold tracking-tight text-[#111827]'
                      : 'reading-note-text text-[#1F2024]'
                  }`}
                />
                {saveState !== 'idle' && (
                  <span
                    role="status"
                    className="pointer-events-none absolute -top-5 right-0 text-[12px] text-[#71757E]"
                  >
                    {saveState === 'saving' ? '保存中…' : '已保存'}
                  </span>
                )}
              </div>
            ) : (
              <>
                <div
                  className={
                    isRedHeader
                      ? 'inline-block border-[1.5px] border-[#C02A20] px-2.5 py-0.5 mark-dark-wave-underline'
                      : ''
                  }
                >
                  <RichText
                    segments={entry.segments}
                    highlightQuery={highlightQuery}
                    verifications={verifications}
                    onClickUncertain={onClickUncertain}
                  />
                </div>

                {entry.subLines && entry.subLines.length > 0 && (
                  <div className="mt-0.5 space-y-0.5">
                    {entry.subLines.map((line, idx) => (
                      <div key={idx} className="leading-[var(--note-line-height,1.58)]">
                        <RichText
                          segments={line}
                          highlightQuery={highlightQuery}
                          verifications={verifications}
                          onClickUncertain={onClickUncertain}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {entry.diagramId === 'island-reversal' && (
                  <IslandReversalSVG onOpenScan={() => onOpenScan?.(entry.pageId)} />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
};
