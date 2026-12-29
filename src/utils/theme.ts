import { CustomThemeColors, ThemeMode } from '../types/notes';

export const DEFAULT_CUSTOM_THEME: CustomThemeColors = {
  bg: '#F7F8FA',
  text: '#1E232A',
  accent: '#1D4E89',
  sidebar: '#EEF1F5',
  surface: '#FFFFFF',
};

export const THEME_PRESETS: Record<
  Exclude<ThemeMode, 'custom'>,
  { label: string; desc: string; preview: CustomThemeColors }
> = {
  light: {
    label: '日光模式',
    desc: '纯白底色 · 深色文字',
    preview: {
      bg: '#FAF9F6',
      text: '#1F2024',
      accent: '#1D4E89',
      sidebar: '#F6F5F0',
      surface: '#FFFFFF',
    },
  },
  eyecare: {
    label: '护眼模式',
    desc: '柔和米白 · 暖灰护眼',
    preview: {
      bg: '#ECE6D8',
      text: '#2B2823',
      accent: '#235B6E',
      sidebar: '#E5DEC9',
      surface: '#F4EFE3',
    },
  },
  dark: {
    label: '夜间模式',
    desc: '深灰底色 · 柔和浅字',
    preview: {
      bg: '#16181C',
      text: '#E4E6EB',
      accent: '#6EA8FE',
      sidebar: '#1B1E24',
      surface: '#20232A',
    },
  },
};

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const full = clean.length === 6 ? clean : 'FFFFFF';
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toH = (v: number) => clampByte(v).toString(16).padStart(2, '0');
  return `#${toH(r)}${toH(g)}${toH(b)}`;
}

function mixHex(a: string, b: string, ratioB: number): string {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    ar + (br - ar) * ratioB,
    ag + (bg - ag) * ratioB,
    ab + (bb - ab) * ratioB
  );
}

function hexAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function isColorDark(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export interface ComputedThemeTokens {
  bg: string;
  surface: string;
  card: string;
  sidebar: string;
  hover: string;
  text: string;
  textStrong: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  borderSubtle: string;
  accent: string;
  accentSoft: string;
  accentTextOnFill: string;
  red: string;
  redStroke: string;
  redSoft: string;
  redBar: string;
  searchHitBg: string;
  searchHitText: string;
  isDark: boolean;
}

export function computeThemeTokens(
  mode: ThemeMode,
  custom: CustomThemeColors
): ComputedThemeTokens {
  if (mode === 'light') {
    return {
      bg: '#FAF9F6',
      surface: '#FFFFFF',
      card: '#FAF9F6',
      sidebar: '#F6F5F0',
      hover: '#EFECE4',
      text: '#1F2024',
      textStrong: '#111827',
      textSecondary: '#4B4E57',
      textMuted: '#71757E',
      border: '#E6E4DD',
      borderStrong: '#D4D1C7',
      borderSubtle: '#ECEAE2',
      accent: '#1D4E89',
      accentSoft: '#F1F5FA',
      accentTextOnFill: '#FFFFFF',
      red: '#B42318',
      redStroke: '#C02A20',
      redSoft: '#FDF2F1',
      redBar: 'rgba(210, 62, 54, 0.34)',
      searchHitBg: '#FDE68A',
      searchHitText: '#111827',
      isDark: false,
    };
  }

  if (mode === 'eyecare') {
    return {
      bg: '#EAE4D5',
      surface: '#F4EFE3',
      card: '#EDE7D9',
      sidebar: '#E5DEC9',
      hover: '#DBD3BD',
      text: '#2B2823',
      textStrong: '#1E1B16',
      textSecondary: '#514A3E',
      textMuted: '#6D6557',
      border: '#D4CBB4',
      borderStrong: '#C2B79C',
      borderSubtle: '#DDD5C0',
      accent: '#235B6E',
      accentSoft: '#E3ECEE',
      accentTextOnFill: '#F9F7F1',
      red: '#A33425',
      redStroke: '#B13B2B',
      redSoft: '#F5E5E0',
      redBar: 'rgba(186, 67, 50, 0.28)',
      searchHitBg: '#EED183',
      searchHitText: '#1E1B16',
      isDark: false,
    };
  }

  if (mode === 'dark') {
    return {
      bg: '#16181C',
      surface: '#1F2229',
      card: '#252932',
      sidebar: '#1B1E24',
      hover: '#2B303A',
      text: '#E1E4EB',
      textStrong: '#F3F4F6',
      textSecondary: '#B5BCC9',
      textMuted: '#8D95A5',
      border: '#323742',
      borderStrong: '#434A58',
      borderSubtle: '#282C35',
      accent: '#6EA8FE',
      accentSoft: 'rgba(110, 168, 254, 0.14)',
      accentTextOnFill: '#0F172A',
      red: '#F07F74',
      redStroke: '#F07F74',
      redSoft: 'rgba(240, 127, 116, 0.14)',
      redBar: 'rgba(240, 127, 116, 0.34)',
      searchHitBg: '#66501A',
      searchHitText: '#FEF3C7',
      isDark: true,
    };
  }

  // Custom theme mode: derive readable secondary/border/semantic tokens dynamically
  const dark = isColorDark(custom.surface) || isColorDark(custom.bg);
  const textStrong = dark ? mixHex(custom.text, '#FFFFFF', 0.22) : mixHex(custom.text, '#000000', 0.22);
  const textSecondary = mixHex(custom.text, custom.surface, 0.26);
  const textMuted = mixHex(custom.text, custom.surface, 0.46);
  const border = mixHex(custom.surface, custom.text, dark ? 0.16 : 0.12);
  const borderStrong = mixHex(custom.surface, custom.text, dark ? 0.26 : 0.22);
  const borderSubtle = mixHex(custom.surface, custom.text, dark ? 0.1 : 0.08);
  const card = mixHex(custom.surface, custom.bg, 0.55);
  const hover = mixHex(custom.sidebar, custom.text, 0.08);
  const red = dark ? '#F07F74' : '#B42318';

  return {
    bg: custom.bg,
    surface: custom.surface,
    card,
    sidebar: custom.sidebar,
    hover,
    text: custom.text,
    textStrong,
    textSecondary,
    textMuted,
    border,
    borderStrong,
    borderSubtle,
    accent: custom.accent,
    accentSoft: hexAlpha(custom.accent, dark ? 0.18 : 0.1),
    accentTextOnFill: isColorDark(custom.accent) ? '#FFFFFF' : '#111827',
    red,
    redStroke: red,
    redSoft: hexAlpha(red, dark ? 0.16 : 0.09),
    redBar: hexAlpha(red, dark ? 0.35 : 0.28),
    searchHitBg: dark ? '#66501A' : '#FDE68A',
    searchHitText: dark ? '#FEF3C7' : '#111827',
    isDark: dark,
  };
}

export function applyThemeToDocument(mode: ThemeMode, custom: CustomThemeColors): void {
  const root = document.documentElement;
  const tokens = computeThemeTokens(mode, custom);
  root.setAttribute('data-theme', mode);
  root.style.setProperty('--th-bg', tokens.bg);
  root.style.setProperty('--th-surface', tokens.surface);
  root.style.setProperty('--th-card', tokens.card);
  root.style.setProperty('--th-sidebar', tokens.sidebar);
  root.style.setProperty('--th-hover', tokens.hover);
  root.style.setProperty('--th-text', tokens.text);
  root.style.setProperty('--th-text-strong', tokens.textStrong);
  root.style.setProperty('--th-text-secondary', tokens.textSecondary);
  root.style.setProperty('--th-text-muted', tokens.textMuted);
  root.style.setProperty('--th-border', tokens.border);
  root.style.setProperty('--th-border-strong', tokens.borderStrong);
  root.style.setProperty('--th-border-subtle', tokens.borderSubtle);
  root.style.setProperty('--th-accent', tokens.accent);
  root.style.setProperty('--th-accent-soft', tokens.accentSoft);
  root.style.setProperty('--th-accent-on-fill', tokens.accentTextOnFill);
  root.style.setProperty('--th-red', tokens.red);
  root.style.setProperty('--th-red-stroke', tokens.redStroke);
  root.style.setProperty('--th-red-soft', tokens.redSoft);
  root.style.setProperty('--th-red-bar', tokens.redBar);
  root.style.setProperty('--th-search-hit-bg', tokens.searchHitBg);
  root.style.setProperty('--th-search-hit-text', tokens.searchHitText);
}

/** Convert NoteEntry segments + subLines to editable multi-line plain text */
export function noteEntryOriginalPlainText(
  segments: { text: string; symbol?: 'triangle-g' | 'red-star' }[],
  subLines?: { text: string; symbol?: 'triangle-g' | 'red-star' }[][]
): string {
  const segToText = (segs: { text: string; symbol?: 'triangle-g' | 'red-star' }[]) =>
    segs
      .map((s) => {
        if (s.symbol === 'triangle-g') return '△G';
        if (s.symbol === 'red-star') return '↗';
        return s.text;
      })
      .join('');
  const lines = [segToText(segments)];
  if (subLines && subLines.length > 0) {
    for (const sl of subLines) {
      lines.push(segToText(sl));
    }
  }
  return lines.join('\n');
}
