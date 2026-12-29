import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { NoteEntry, NotebookPage, TopicId } from '../types/notes';
import { TOPICS } from '../data/notesData';

interface AddNoteModalProps {
  open: boolean;
  pages: NotebookPage[];
  defaultPageId?: string;
  onClose: () => void;
  onSave: (entry: NoteEntry) => void;
}

export const AddNoteModal: React.FC<AddNoteModalProps> = ({
  open,
  pages,
  defaultPageId = 'D01',
  onClose,
  onSave,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [isWall, setIsWall] = useState(false);
  const [date, setDate] = useState(today);
  const [timeText, setTimeText] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [pageId, setPageId] = useState(defaultPageId);

  useEffect(() => {
    if (open && defaultPageId) {
      setPageId(defaultPageId);
      const target = pages.find((p) => p.id === defaultPageId);
      if (target) setIsWall(target.isWallPage);
    }
  }, [open, defaultPageId, pages]);
  const [content, setContent] = useState('');
  const [selectedTopics, setSelectedTopics] = useState<TopicId[]>(['06']);
  const [keywords, setKeywords] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const toggleTopic = (id: TopicId) => {
    setSelectedTopics((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setError('请填写笔记原文内容。');
      return;
    }
    if (selectedTopics.length === 0) {
      setError('请至少选择一个关联主题。');
      return;
    }

    const [y, m, d] = date.split('-');
    const dateDisplay = isWall ? null : `${y}.${Number(m)}.${Number(d)}`;
    const id = `user-${Date.now()}`;
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    const mainLine = lines[0];
    const subLines = lines.slice(1).map((l) => [{ text: l }]);

    const newEntry: NoteEntry = {
      id,
      pageId,
      order: 900 + Math.floor(Date.now() % 10000),
      isWallNote: isWall,
      sortDate: isWall ? null : date,
      yearExplicit: !isWall,
      dateDisplay,
      timeText: timeText.trim() || undefined,
      sourceLabel: sourceLabel.trim() || '后续新增记录',
      segments: [{ text: mainLine }],
      subLines: subLines.length > 0 ? subLines : undefined,
      rawText: lines.join(' '),
      topics: selectedTopics,
      keywords: keywords
        .split(/[,，、\s]+/)
        .map((k) => k.trim())
        .filter(Boolean),
      isUserAdded: true,
      originalText: lines.join('\n'),
      createdAt: new Date().toISOString(),
    };

    onSave(newEntry);
    setContent('');
    setTimeText('');
    setSourceLabel('');
    setKeywords('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141518]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="新增个人交易笔记"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] rounded-md border border-[#E6E4DD] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E6E4DD] px-6 py-4">
          <h2 className="text-[16px] font-semibold text-[#1F2024]">新增笔记记录</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded text-[#71757E] hover:bg-[#FAF9F6] hover:text-[#1F2024]"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5 text-[14px]">
          <div className="flex items-center gap-6">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                checked={!isWall}
                onChange={() => {
                  setIsWall(false);
                  setPageId('D01');
                }}
                className="accent-[#1D4E89]"
              />
              <span>有日期的新笔记</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                checked={isWall}
                onChange={() => {
                  setIsWall(true);
                  setPageId('W01');
                }}
                className="accent-[#B42318]"
              />
              <span>无日期墙面重点补充</span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {!isWall && (
              <label className="block">
                <span className="mb-1 block text-[13px] text-[#4B4E57]">记录日期</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[14px] text-[#1F2024] focus:border-[#1D4E89] focus:outline-none"
                />
              </label>
            )}

            <label className="block">
              <span className="mb-1 block text-[13px] text-[#4B4E57]">时间（可选）</span>
              <input
                type="text"
                value={timeText}
                onChange={(e) => setTimeText(e.target.value)}
                placeholder="例如：晚8:30 / 下午3:15"
                className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[14px] text-[#1F2024] placeholder:text-[#9CA3AF] focus:border-[#1D4E89] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[13px] text-[#4B4E57]">归档页码</span>
              <select
                value={pageId}
                onChange={(e) => setPageId(e.target.value)}
                className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[14px] text-[#1F2024] focus:border-[#1D4E89] focus:outline-none"
              >
                {pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[13px] text-[#4B4E57]">来源备注（可选）</span>
              <input
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="例如：盘后复盘 / 视频号摘录"
                className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[14px] text-[#1F2024] placeholder:text-[#9CA3AF] focus:border-[#1D4E89] focus:outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-[13px] text-[#4B4E57]">原文内容（可换行）</span>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="直接按本人原话记录，保留专业术语与编号……"
              className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[15px] leading-relaxed text-[#1F2024] placeholder:text-[#9CA3AF] focus:border-[#1D4E89] focus:outline-none"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[13px] text-[#4B4E57]">关联主题（可多选）</span>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {TOPICS.map((t) => {
                const active = selectedTopics.includes(t.id);
                return (
                  <label
                    key={t.id}
                    className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-1.5 text-[14px] transition-colors ${
                      active
                        ? 'border-[#1D4E89] bg-[#F1F5FA] text-[#1D4E89]'
                        : 'border-[#E6E4DD] text-[#4B4E57] hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggleTopic(t.id)}
                      className="accent-[#1D4E89]"
                    />
                    <span className="font-mono text-[13px]">{t.id}</span>
                    <span className="truncate">{t.title}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-[13px] text-[#4B4E57]">关键词（空格或逗号分隔，可选）</span>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="例如：MACD 15分钟K线 止损"
              className="w-full rounded border border-[#D4D1C7] bg-white px-3 py-2 text-[14px] text-[#1F2024] placeholder:text-[#9CA3AF] focus:border-[#1D4E89] focus:outline-none"
            />
          </label>

          {error && <p className="text-[13px] text-[#B42318]">{error}</p>}

          <div className="flex items-center justify-between border-t border-[#E6E4DD] pt-4">
            <span className="text-[13px] text-[#71757E]">新笔记将保存在本机浏览器，支持随时导出备份。</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-[#D4D1C7] px-4 py-1.5 text-[14px] text-[#4B4E57] hover:bg-[#FAF9F6]"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded bg-[#1D4E89] px-4 py-1.5 text-[14px] font-medium text-white hover:bg-[#173E6E]"
              >
                保存笔记
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
