export type TopicId = '01' | '02' | '03' | '04' | '05' | '06';

export type NavMode = 'wall' | 'pages' | 'topics' | 'dates' | 'starred' | 'verify' | 'search';

export type InlineStyle =
  | 'normal'
  | 'red-text'
  | 'faint-red'
  | 'red-underline'
  | 'red-double-underline'
  | 'red-wave-underline'
  | 'dark-wave-underline'
  | 'red-highlight'
  | 'red-box'
  | 'black-box'
  | 'bold'
  | 'strikethrough'
  | 'margin-label';

export interface TextSegment {
  text: string;
  style?: InlineStyle;
  /** Optional reference to an uncertain note id attached to this segment */
  uncertainId?: string;
  /** Optional inline SVG notation token instead of plain text */
  symbol?: 'triangle-g' | 'red-star';
  /** Optional superscript note number */
  noteRef?: string;
}

export interface UncertainNote {
  id: string;
  pageId: string;
  entryId: string;
  snippet: string;
  issue: string;
  type: '文字辨认' | '用字/笔误' | '边缘裁切' | '图形待核对' | '算式核对' | '年份未注明' | '原文未完';
}

export interface NoteEntry {
  id: string;
  pageId: string;
  /** Order within the original page */
  order: number;
  /** True when the note belongs to the undated wall/core sheets */
  isWallNote: boolean;
  /** Normalized sort key for dated timeline (YYYY-MM-DD); null for undated entries */
  sortDate: string | null;
  /** Whether the original manuscript explicitly wrote the year */
  yearExplicit: boolean;
  /** Date string displayed faithfully from original note */
  dateDisplay: string | null;
  /** Optional time written on original note */
  timeText?: string;
  /** Optional sub-heading / course / video source on original note */
  sourceLabel?: string;
  /** Original item marker e.g. "1.", "①", "KDJ", "BOLL" */
  marker?: string;
  markerStyle?: 'plain' | 'red-circle' | 'red-wave' | 'red-bold';
  /** Optional group wrapper inside a page (e.g., vertical brace or condition brace) */
  groupId?: string;
  groupPosition?: 'start' | 'middle' | 'end' | 'only';
  /** Optional extra line styling */
  layout?: 'default' | 'title' | 'red-boxed-header' | 'formula' | 'annotation';
  /** Structured inline segments faithfully preserving original emphasis */
  segments: TextSegment[];
  /** Secondary indented line(s) if originally separated in the same item */
  subLines?: TextSegment[][];
  /** Exact plain text used for full-text search (strictly matching segments) */
  rawText: string;
  /** Associated topic ids (many-to-many, single source of truth) */
  topics: TopicId[];
  /** Key terms for quick association */
  keywords: string[];
  /** Optional vector diagram id */
  diagramId?: 'island-reversal' | 'float-pnl-sheet';
  /** Optional cross-referenced entry ids */
  relatedIds?: string[];
  /** Optional uncertain marks linked to this entry */
  uncertainNotes?: UncertainNote[];
  /** Optional flag for user-added entries */
  isUserAdded?: boolean;
  createdAt?: string;
  /** Original untouched OCR/input text preserved separately from user edits */
  originalText?: string;
  /** Whether this entry currently displays user-edited text */
  isEdited?: boolean;
}

export interface ScanAsset {
  url: string;
  label: string;
  note?: string;
}

export interface NotebookPage {
  id: string;
  /** Original book/batch label */
  collection: 'wall' | 'notebook' | 'dated';
  collectionTitle: string;
  title: string;
  subtitle?: string;
  /** Source scan reference label (e.g. 扫描件 2-01) */
  scanCode: string;
  /** Source CamScanner share code */
  sourceBatch: string;
  /** Whether this page is predominantly undated wall/core material */
  isWallPage: boolean;
  /** Original stationery hint shown only in manuscript metadata */
  stationeryNote?: string;
  /** Scans belonging to this page (index 0 primary, optional duplicate scan) */
  scans: ScanAsset[];
  /** Date summary strictly from manuscript, never fabricated */
  dateSummary: string;
  /** Order in the "按页浏览" view */
  pageOrder: number;
  /** Optional brief structural note (strictly factual, no invented trading advice) */
  editorialNote?: string;
}

export interface Topic {
  id: TopicId;
  title: string;
  description: string;
}

export interface VerificationMap {
  /** Maps uncertainId -> verified boolean */
  [uncertainId: string]: {
    verified: boolean;
    confirmedText?: string;
    note?: string;
  };
}

export interface NoteRevision {
  id: string;
  timestamp: string;
  action: 'edit' | 'restore' | 'create';
  summary: string;
  text: string;
  marker?: string;
  topics?: TopicId[];
  keywords?: string[];
}

export interface NoteEditRecord {
  editedText?: string;
  editedMarker?: string;
  editedTopics?: TopicId[];
  editedKeywords?: string[];
  updatedAt: string;
  revisions: NoteRevision[];
}

export type NoteEditsMap = Record<string, NoteEditRecord>;
export type PageOrderMap = Record<string, string[]>;

export type ThemeMode = 'light' | 'eyecare' | 'dark' | 'custom';

export interface CustomThemeColors {
  bg: string;
  text: string;
  accent: string;
  sidebar: string;
  surface: string;
}

export interface UndoSnapshot {
  label: string;
  userNotes: NoteEntry[];
  noteEdits: NoteEditsMap;
  deletedIds: string[];
  orderMap: PageOrderMap;
  starredIds: string[];
}
