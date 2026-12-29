import React from 'react';

/**
 * 1:1 Vector redraw of the hand-drawn "岛型反转" (Island Reversal) schematic
 * from doc3_p01.jpg (D01, 3.26日晚 老汪聊财经).
 *
 * Strictly preserves:
 * - Relative positions of the two clusters of vertical bars
 * - Exact bar counts (left cluster: 3 falling -> gap -> 2 bottom -> 1 rising;
 *   right cluster: 4 falling -> gap -> 2 bottom -> 1 rising)
 * - No fabricated price axis, volume bars, or invented arrows
 * - Aligned handwritten captions placed faithfully beside the bars
 */
export const IslandReversalSVG: React.FC<{ onOpenScan?: () => void }> = ({ onOpenScan }) => {
  return (
    <figure className="my-4 rounded border border-[#E6E4DD] bg-[#FAF9F6] p-4">
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E4DD] pb-1.5">
        <div className="text-[13px] font-medium text-[#1F2024]">岛型反转</div>
        {onOpenScan && (
          <button
            type="button"
            onClick={onOpenScan}
            className="text-[14px] text-[#1D4E89] hover:underline"
          >
            查看原图
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 640 215"
          className="h-auto w-full max-w-[600px]"
          role="img"
          aria-label="岛型反转手绘示意图电子矢量重绘，保留两组竖向K线短线与缺口位置"
        >
          {/* Subtle baseline notebook rules evoking original lined page lightly */}
          {[32, 64, 96, 128, 160, 192].map((y) => (
            <line
              key={y}
              x1="12"
              y1={y}
              x2="628"
              y2={y}
              stroke="var(--th-border-subtle)"
              strokeWidth="1"
            />
          ))}

          {/* Top caption inside diagram matching handwritten layout */}
          <text x="20" y="26" fill="var(--th-text)" fontSize="14" fontWeight="500">
            岛型反转 · 很厉害
          </text>
          <text x="348" y="26" fill="var(--th-text)" fontSize="14">
            <tspan>回补弱势缺口，转强</tspan>
          </text>
          <text x="348" y="58" fill="var(--th-text)" fontSize="14">
            <tspan>回补强势缺口，转弱</tspan>
          </text>

          {/* Left cluster: 3 declining bars -> gap -> 2 bottom bars -> 1 rising bar */}
          <g stroke="var(--th-text)" strokeWidth="2.2" strokeLinecap="round">
            {/* Descending leg (3 bars) */}
            <line x1="68" y1="68" x2="68" y2="92" />
            <line x1="80" y1="86" x2="80" y2="112" />
            <line x1="92" y1="108" x2="92" y2="136" />

            {/* Subtle dashed gap guide strictly indicating horizontal separation */}
            <line
              x1="56"
              y1="146"
              x2="146"
              y2="146"
              stroke="var(--th-red-stroke)"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.72"
            />

            {/* Bottom isolated bars (2 bars) */}
            <line x1="106" y1="154" x2="106" y2="176" />
            <line x1="118" y1="166" x2="118" y2="190" />

            {/* Rising bar on right */}
            <line x1="132" y1="144" x2="132" y2="158" />
          </g>

          {/* Right cluster: 4 declining bars -> gap -> 2 bottom bars -> 1 rising bar */}
          <g stroke="var(--th-text)" strokeWidth="2.2" strokeLinecap="round">
            {/* Descending leg (4 bars) */}
            <line x1="216" y1="36" x2="216" y2="54" />
            <line x1="229" y1="54" x2="229" y2="74" />
            <line x1="242" y1="74" x2="242" y2="98" />
            <line x1="255" y1="98" x2="255" y2="118" />

            {/* Subtle dashed gap guide */}
            <line
              x1="204"
              y1="126"
              x2="306"
              y2="126"
              stroke="var(--th-red-stroke)"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.72"
            />

            {/* Bottom isolated bars (2 bars stepping slightly up) */}
            <line x1="268" y1="136" x2="268" y2="156" />
            <line x1="281" y1="130" x2="281" y2="148" />

            {/* Rising bar on right */}
            <line x1="294" y1="112" x2="294" y2="126" />
          </g>

          {/* Quiet positional labels (strictly noting no axis in original) */}
          <text x="64" y="207" fill="var(--th-text-muted)" fontSize="11">
            左组（原稿3跌·缺口·2底·1升）
          </text>
          <text x="208" y="207" fill="var(--th-text-muted)" fontSize="11">
            右组（原稿4跌·缺口·2底·1升）
          </text>
        </svg>
      </div>
    </figure>
  );
};

/**
 * Clean tabular transcription of the 5-step handwritten arithmetic on P05 (doc1_p05.jpg).
 */
export const FloatPnLSheet: React.FC<{ onOpenScan?: () => void }> = ({ onOpenScan }) => {
  return (
    <div className="my-2.5 rounded border border-[#E6E4DD] bg-[#FAF9F6] p-4">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E4DD] pb-1.5">
        <span className="text-[13px] font-medium text-[#1F2024]">浮动盈亏算式</span>
        {onOpenScan && (
          <button
            type="button"
            onClick={onOpenScan}
            className="text-[14px] text-[#1D4E89] hover:underline"
          >
            查看原图
          </button>
        )}
      </div>

      <ol className="space-y-2.5 reading-note-text text-[#1F2024]">
        <li className="grid gap-1 sm:grid-cols-[190px_1fr]">
          <span className="font-medium text-[#4B4E57]">1. 计算原有持仓成本</span>
          <div className="space-y-0.5 tabular-nums">
            <div>原持仓 18000 股，成本价 38.03 元</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">18000 × 38.03 = 684540 元</div>
          </div>
        </li>

        <li className="grid gap-1 border-t border-[#ECEAE2] pt-2.5 sm:grid-cols-[190px_1fr]">
          <span className="font-medium text-[#4B4E57]">2. 计算加仓部分的成本</span>
          <div className="space-y-0.5 tabular-nums">
            <div>加仓 10000 股，当前价 24.97 元</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">10000 × 24.97 = 249700 元</div>
          </div>
        </li>

        <li className="grid gap-1 border-t border-[#ECEAE2] pt-2.5 sm:grid-cols-[190px_1fr]">
          <span className="font-medium text-[#4B4E57]">3. 计算总成本与平均成本价</span>
          <div className="space-y-0.5 tabular-nums">
            <div>总成本 = 原成本 + 加仓成本</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">684540 + 249700 = 934240 元</div>
            <div>
              总股数 = 28000 股，平均成本价：
              <span className="ml-1 font-mono text-[0.9em]">934240 ÷ 28000 = 33.37 元</span>
            </div>
          </div>
        </li>

        <li className="grid gap-1 border-t border-[#ECEAE2] pt-2.5 sm:grid-cols-[190px_1fr]">
          <span className="font-medium text-[#4B4E57]">4. 计算当前持仓市值</span>
          <div className="space-y-0.5 tabular-nums">
            <div>当前股价 24.97 元，总市值：</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">28000 × 24.97 = 699160 元</div>
          </div>
        </li>

        <li className="grid gap-1 border-t border-[#ECEAE2] pt-2.5 sm:grid-cols-[190px_1fr]">
          <span className="font-medium text-[#4B4E57]">5. 计算浮动盈亏</span>
          <div className="space-y-0.5 tabular-nums">
            <div>总亏损 = 总成本 - 当前市值（总市值）</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">934240 - 699160 = 235080 元</div>
            <div className="font-mono text-[0.9em] text-[#1F2024]">
              浮动盈亏率：235080 ÷ 934240 × 100% ={' '}
              <span className="mark-red-underline font-medium text-[#B42318]">-25.17%</span>
            </div>
            <div className="mt-1.5 border-t border-dashed border-[#D4D1C7] pt-1.5 text-[0.92em] text-[#4B4E57]">
              原稿结论：加仓后成本价 = <span className="font-mono text-[#1F2024]">33.37</span> 元 · 浮动盈亏率 ={' '}
              <span className="font-mono text-[#B42318]">-25.17%</span>
            </div>
          </div>
        </li>
      </ol>

      <p className="mt-2.5 text-[12px] text-[#71757E]">
        原稿结论保留 -25.17%（精确计算约 -25.16%，尾差 0.01%）。
      </p>
    </div>
  );
};

/**
 * Inline red triangle containing "G" as drawn on W05 (doc2_p05.jpg).
 */
export const InlineTriangleG: React.FC = () => (
  <svg
    viewBox="0 0 26 24"
    className="mx-0.5 inline-block h-[1.25em] w-[1.35em] align-[-0.22em]"
    role="img"
    aria-label="红色三角内字母G符号（待核对）"
  >
    <polygon
      points="13,2 24,22 2,22"
      fill="none"
      stroke="var(--th-red-stroke)"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <text
      x="13"
      y="19.5"
      textAnchor="middle"
      fill="var(--th-red-stroke)"
      fontSize="11.5"
      fontWeight="600"
      fontFamily="IBM Plex Mono, sans-serif"
    >
      G
    </text>
  </svg>
);

/**
 * Inline red star/arrow mark before "先看大盘黄白线" on W01 (doc2_p01.jpg).
 */
export const InlineRedStar: React.FC = () => (
  <svg
    viewBox="0 0 20 20"
    className="mr-1.5 inline-block h-[1em] w-[1em] align-[-0.14em]"
    role="img"
    aria-label="红色标记符号"
  >
    <path
      d="M4 15L14 5M14 5H7M14 5V12"
      fill="none"
      stroke="var(--th-red-stroke)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Vertical red margin brace "悟 / 到 / 道" faithfully matching P02 (doc1_p02.jpg).
 */
export const WuDaoDaoBrace: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="my-2 flex items-stretch gap-3">
    <div className="flex shrink-0 items-center gap-1.5 select-none">
      <div className="flex flex-col items-center justify-between py-2 text-[14px] font-medium leading-none text-[#B42318]">
        <span>悟</span>
        <span>到</span>
        <span>道</span>
      </div>
      <svg
        viewBox="0 0 14 120"
        preserveAspectRatio="none"
        className="h-full min-h-[120px] w-3.5 text-[#B42318]"
        aria-hidden="true"
      >
        <path
          d="M12 2 C6 2 6 12 6 24 L6 52 C6 58 2 60 2 60 C2 60 6 62 6 68 L6 96 C6 108 6 118 12 118"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
    <div className="min-w-0 flex-1 space-y-3">{children}</div>
  </div>
);
