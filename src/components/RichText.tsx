import React from 'react';
import { InlineStyle, TextSegment, VerificationMap } from '../types/notes';
import { InlineRedStar, InlineTriangleG } from './VectorDiagrams';

interface RichTextProps {
  segments: TextSegment[];
  highlightQuery?: string;
  verifications?: VerificationMap;
  onClickUncertain?: (uncertainId: string) => void;
}

function getStyleClass(style?: InlineStyle): string {
  switch (style) {
    case 'red-text':
      return 'text-[#B42318]';
    case 'faint-red':
      return 'text-[#B42318]/75 text-[0.92em]';
    case 'red-underline':
      return 'mark-red-underline';
    case 'red-double-underline':
      return 'mark-red-double-underline font-medium';
    case 'red-wave-underline':
      return 'mark-red-wave-underline';
    case 'dark-wave-underline':
      return 'mark-dark-wave-underline';
    case 'red-highlight':
      return 'mark-red-highlight-bar';
    case 'red-box':
      return 'mark-red-box text-[#B42318]';
    case 'black-box':
      return 'mark-black-box';
    case 'bold':
      return 'font-semibold text-[#111827]';
    case 'strikethrough':
      return 'line-through text-[#71757E]';
    case 'margin-label':
      return 'text-[#B42318] font-medium';
    default:
      return '';
  }
}

function renderWithHighlight(text: string, query?: string): React.ReactNode {
  const q = query?.trim();
  if (!q || !text) return text;
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let idx = lowerText.indexOf(lowerQ, cursor);
  let k = 0;
  while (idx !== -1) {
    if (idx > cursor) {
      parts.push(text.slice(cursor, idx));
    }
    parts.push(
      <mark key={k++} className="search-hit">
        {text.slice(idx, idx + q.length)}
      </mark>
    );
    cursor = idx + q.length;
    idx = lowerText.indexOf(lowerQ, cursor);
  }
  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }
  return parts.length > 0 ? parts : text;
}

export const RichText: React.FC<RichTextProps> = ({
  segments,
  highlightQuery,
  verifications,
  onClickUncertain,
}) => {
  return (
    <>
      {segments.map((seg, i) => {
        const cls = getStyleClass(seg.style);
        const vInfo = seg.uncertainId ? verifications?.[seg.uncertainId] : undefined;
        const isVerified = Boolean(vInfo?.verified);
        const displayText = vInfo?.confirmedText ? vInfo.confirmedText : seg.text;

        const inner = seg.symbol === 'triangle-g' ? (
          <InlineTriangleG />
        ) : seg.symbol === 'red-star' ? (
          <InlineRedStar />
        ) : (
          renderWithHighlight(displayText, highlightQuery)
        );

        if (seg.uncertainId) {
          return (
            <span key={i} className="inline">
              <span
                className={`${cls} ${
                  isVerified
                    ? ''
                    : 'border-b border-dashed border-[#B42318]/65'
                }`}
              >
                {inner}
              </span>
              <button
                type="button"
                onClick={() => onClickUncertain?.(seg.uncertainId!)}
                title={isVerified ? '已核对确认（点击查看详情）' : '待核对项（点击查看说明）'}
                className={`ml-0.5 inline-block align-super text-[11px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#1D4E89] ${
                  isVerified
                    ? 'text-[#1D4E89] hover:text-[#153a66]'
                    : 'text-[#B42318] hover:text-[#8E1B12]'
                }`}
              >
                {isVerified ? '已核' : '待核对'}
              </button>
            </span>
          );
        }

        if (cls) {
          return (
            <span key={i} className={cls}>
              {inner}
            </span>
          );
        }

        return <React.Fragment key={i}>{inner}</React.Fragment>;
      })}
    </>
  );
};
