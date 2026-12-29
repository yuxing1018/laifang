import React, { useEffect, useRef } from 'react';
import { Eye, Moon, Palette, RotateCcw, Sun, X } from 'lucide-react';
import { CustomThemeColors, ThemeMode } from '../types/notes';
import {
  computeThemeTokens,
  DEFAULT_CUSTOM_THEME,
  THEME_PRESETS,
} from '../utils/theme';

interface ThemeSettingsPopoverProps {
  open: boolean;
  themeMode: ThemeMode;
  customColors: CustomThemeColors;
  onChangeMode: (mode: ThemeMode) => void;
  onChangeCustomColor: (key: keyof CustomThemeColors, value: string) => void;
  onResetCustom: () => void;
  onClose: () => void;
}

const CUSTOM_FIELDS: { key: keyof CustomThemeColors; label: string }[] = [
  { key: 'bg', label: '页面背景' },
  { key: 'surface', label: '卡片与正文底' },
  { key: 'sidebar', label: '侧边栏背景' },
  { key: 'text', label: '正文文字' },
  { key: 'accent', label: '强调色' },
];

export const ThemeSettingsPopover: React.FC<ThemeSettingsPopoverProps> = ({
  open,
  themeMode,
  customColors,
  onChangeMode,
  onChangeCustomColor,
  onResetCustom,
  onClose,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-theme-trigger="true"]')) return;
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => {
      window.addEventListener('mousedown', onClickOutside);
    }, 0);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
      window.removeEventListener('mousedown', onClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  const previewTokens = computeThemeTokens(themeMode, customColors);

  const modes: { id: ThemeMode; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      id: 'light',
      label: THEME_PRESETS.light.label,
      desc: THEME_PRESETS.light.desc,
      icon: <Sun className="h-4 w-4" />,
    },
    {
      id: 'eyecare',
      label: THEME_PRESETS.eyecare.label,
      desc: THEME_PRESETS.eyecare.desc,
      icon: <Eye className="h-4 w-4" />,
    },
    {
      id: 'dark',
      label: THEME_PRESETS.dark.label,
      desc: THEME_PRESETS.dark.desc,
      icon: <Moon className="h-4 w-4" />,
    },
    {
      id: 'custom',
      label: '自定义模式',
      desc: '自选背景 · 文字 · 强调色',
      icon: <Palette className="h-4 w-4" />,
    },
  ];

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="外观主题设置"
      className="fixed inset-x-3 top-14 z-50 rounded-md border border-[#E6E4DD] bg-white p-4 shadow-xl sm:inset-x-auto sm:right-6 sm:top-14 sm:w-[340px]"
    >
      <div className="mb-3 flex items-center justify-between border-b border-[#E6E4DD] pb-2.5">
        <div className="text-[15px] font-semibold text-[#111827]">外观主题设置</div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded text-[#71757E] hover:bg-[#FAF9F6] hover:text-[#1F2024]"
          aria-label="关闭外观设置"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Four preset modes */}
      <div className="grid grid-cols-2 gap-2">
        {modes.map((m) => {
          const active = themeMode === m.id;
          const swatch =
            m.id === 'custom' ? customColors : THEME_PRESETS[m.id].preview;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeMode(m.id)}
              aria-pressed={active}
              className={`flex flex-col items-start rounded border p-2.5 text-left transition-colors ${
                active
                  ? 'border-[#1D4E89] bg-[#F1F5FA]'
                  : 'border-[#E6E4DD] bg-[#FAF9F6] hover:border-[#D4D1C7]'
              }`}
            >
              <div className="mb-1.5 flex w-full items-center justify-between">
                <span className={active ? 'text-[#1D4E89]' : 'text-[#4B4E57]'}>
                  {m.icon}
                </span>
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: swatch.surface }}
                  />
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: swatch.sidebar }}
                  />
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: swatch.accent }}
                  />
                </span>
              </div>
              <div
                className={`text-[14px] font-medium ${
                  active ? 'text-[#1D4E89]' : 'text-[#1F2024]'
                }`}
              >
                {m.label}
              </div>
              <div className="mt-0.5 text-[12px] text-[#71757E]">{m.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Live Preview Card */}
      <div className="mt-3">
        <div className="mb-1.5 text-[13px] text-[#71757E]">效果预览</div>
        <div
          className="overflow-hidden rounded border text-[13px]"
          style={{
            backgroundColor: previewTokens.bg,
            borderColor: previewTokens.border,
          }}
        >
          <div className="flex min-h-[76px]">
            <div
              className="w-16 shrink-0 border-r p-2"
              style={{
                backgroundColor: previewTokens.sidebar,
                borderColor: previewTokens.border,
              }}
            >
              <div
                className="mb-1.5 h-2 w-10 rounded-sm"
                style={{ backgroundColor: previewTokens.accent }}
              />
              <div
                className="mb-1 h-1.5 w-8 rounded-sm opacity-60"
                style={{ backgroundColor: previewTokens.textSecondary }}
              />
              <div
                className="h-1.5 w-9 rounded-sm opacity-45"
                style={{ backgroundColor: previewTokens.textMuted }}
              />
            </div>
            <div
              className="flex-1 p-2.5"
              style={{
                backgroundColor: previewTokens.surface,
                color: previewTokens.text,
              }}
            >
              <div
                className="text-[13px] font-semibold"
                style={{ color: previewTokens.textStrong }}
              >
                W01 · 核心交易规则
              </div>
              <div className="mt-1 text-[12px] leading-snug">
                先看大盘，
                <span
                  style={{
                    textDecoration: 'underline',
                    textDecorationColor: previewTokens.redStroke,
                    textUnderlineOffset: '3px',
                  }}
                >
                  控制仓位风险
                </span>
                。
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span
                  className="inline-block rounded px-1.5 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: previewTokens.accent,
                    color: previewTokens.accentTextOnFill,
                  }}
                >
                  主按钮
                </span>
                <span
                  className="text-[11px]"
                  style={{ color: previewTokens.red }}
                >
                  重点标记
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom color pickers */}
      {themeMode === 'custom' && (
        <div className="mt-3 border-t border-[#E6E4DD] pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#1F2024]">自定义颜色</span>
            <button
              type="button"
              onClick={onResetCustom}
              className="flex items-center gap-1 text-[13px] text-[#1D4E89] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>恢复默认</span>
            </button>
          </div>
          <div className="space-y-2">
            {CUSTOM_FIELDS.map(({ key, label }) => {
              const val = customColors[key] || DEFAULT_CUSTOM_THEME[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 text-[13px]"
                >
                  <label htmlFor={`custom-color-${key}`} className="text-[#4B4E57]">
                    {label}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      id={`custom-color-${key}`}
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : DEFAULT_CUSTOM_THEME[key]}
                      onChange={(e) => onChangeCustomColor(key, e.target.value)}
                      className="h-7 w-9 cursor-pointer rounded border border-[#D4D1C7] bg-transparent p-0.5"
                    />
                    <input
                      type="text"
                      value={val}
                      aria-label={`${label}色值`}
                      onChange={(e) => {
                        const next = e.target.value.trim();
                        if (/^#[0-9a-fA-F]{0,6}$/.test(next)) {
                          onChangeCustomColor(key, next);
                        }
                      }}
                      className="w-[78px] rounded border border-[#D4D1C7] bg-white px-2 py-0.5 font-mono text-[12.5px] text-[#1F2024] focus:border-[#1D4E89] focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
