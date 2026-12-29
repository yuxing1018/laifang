import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  Download,
  FileImage,
  FolderOpen,
  Menu,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Star,
  AlertCircle,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatDateGroupTitle,
  getAllUncertainNotes,
  getDateGroupKey,
  getPageById,
  getTopicById,
  NOTES as BASE_NOTES,
  PAGES,
  TOPICS,
} from './data/notesData';
import {
  CustomThemeColors,
  NavMode,
  NoteEditRecord,
  NoteEditsMap,
  NoteEntry,
  NoteRevision,
  PageOrderMap,
  ThemeMode,
  TopicId,
  UncertainNote,
  UndoSnapshot,
  VerificationMap,
} from './types/notes';
import { NoteEditPayload, NoteItemBlock } from './components/NoteItemBlock';
import { ScanViewerModal } from './components/ScanViewerModal';
import { NoteHistoryModal } from './components/NoteHistoryModal';
import { ThemeSettingsPopover } from './components/ThemeSettingsPopover';
import { WuDaoDaoBrace } from './components/VectorDiagrams';
import {
  applyThemeToDocument,
  DEFAULT_CUSTOM_THEME,
  noteEntryOriginalPlainText,
} from './utils/theme';

const STORAGE_USER_NOTES = 'trading_notes_user_entries_v1';
const STORAGE_VERIFICATIONS = 'trading_notes_verifications_v1';
const STORAGE_READING_SIZE = 'trading_notes_reading_size_v1';
const STORAGE_NOTE_EDITS = 'trading_notes_edits_v1';
const STORAGE_DELETED_IDS = 'trading_notes_deleted_ids_v1';
const STORAGE_ORDER_MAP = 'trading_notes_order_map_v1';
const STORAGE_STARRED_IDS = 'trading_notes_starred_ids_v1';
const STORAGE_THEME_MODE = 'trading_notes_theme_mode_v1';
const STORAGE_THEME_CUSTOM = 'trading_notes_theme_custom_v1';
const STORAGE_RIGHT_RAIL = 'trading_notes_right_rail_v1';

type ReadingSize = 'normal' | 'large' | 'xlarge';

const READING_SIZE_OPTIONS: { id: ReadingSize; label: string }[] = [
  { id: 'normal', label: '标准' },
  { id: 'large', label: '大' },
  { id: 'xlarge', label: '特大' },
];

export default function App() {
  // User-added notes & verification state persisted locally
  const [userNotes, setUserNotes] = useState<NoteEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_NOTES);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [verifications, setVerifications] = useState<VerificationMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_VERIFICATIONS);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Non-destructive edit overlays, soft deletes, custom order, and stars
  const [noteEdits, setNoteEdits] = useState<NoteEditsMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_NOTE_EDITS);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [deletedIds, setDeletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DELETED_IDS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [orderMap, setOrderMap] = useState<PageOrderMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ORDER_MAP);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [starredIds, setStarredIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STARRED_IDS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Theme preferences persisted locally
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_MODE);
      if (saved === 'light' || saved === 'eyecare' || saved === 'dark' || saved === 'custom') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [customColors, setCustomColors] = useState<CustomThemeColors>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_THEME_CUSTOM);
      if (raw) {
        return { ...DEFAULT_CUSTOM_THEME, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CUSTOM_THEME;
  });

  // Undo stack (up to 30 snapshots)
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  // Navigation state
  const [navMode, setNavMode] = useState<NavMode>('wall');
  const [selectedWallId, setSelectedWallId] = useState<string>('ALL');
  const [selectedPageId, setSelectedPageId] = useState<string>('W01');
  const [selectedTopicId, setSelectedTopicId] = useState<TopicId>('01');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [previousMode, setPreviousMode] = useState<NavMode>('wall');
  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(null);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);

  // Modals, editors & drawers
  const [scanPageId, setScanPageId] = useState<string | null>(null);
  const [themePanelOpen, setThemePanelOpen] = useState(false);
  const [toolbarEntryId, setToolbarEntryId] = useState<string | null>(null);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [historyEntryId, setHistoryEntryId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeUncertainId, setActiveUncertainId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; canUndo?: boolean } | null>(null);

  // Right contextual rail collapsed/expanded state persisted locally
  const [rightRailOpen, setRightRailOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RIGHT_RAIL);
      if (saved === '0' || saved === 'false') return false;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [readingSize, setReadingSize] = useState<ReadingSize>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_READING_SIZE);
      if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {
      // ignore storage errors
    }
    return 'normal';
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const editSessionRef = useRef<{ entryId: string; snapshotPushed: boolean; lastRevAt: number } | null>(null);

  // Persist states automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USER_NOTES, JSON.stringify(userNotes));
    } catch {
      // ignore quota errors
    }
  }, [userNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VERIFICATIONS, JSON.stringify(verifications));
    } catch {
      // ignore quota errors
    }
  }, [verifications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_NOTE_EDITS, JSON.stringify(noteEdits));
    } catch {
      // ignore quota errors
    }
  }, [noteEdits]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DELETED_IDS, JSON.stringify(deletedIds));
    } catch {
      // ignore quota errors
    }
  }, [deletedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDER_MAP, JSON.stringify(orderMap));
    } catch {
      // ignore quota errors
    }
  }, [orderMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STARRED_IDS, JSON.stringify(starredIds));
    } catch {
      // ignore quota errors
    }
  }, [starredIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_READING_SIZE, readingSize);
    } catch {
      // ignore quota errors
    }
  }, [readingSize]);

  useEffect(() => {
    applyThemeToDocument(themeMode, customColors);
    try {
      localStorage.setItem(STORAGE_THEME_MODE, themeMode);
      localStorage.setItem(STORAGE_THEME_CUSTOM, JSON.stringify(customColors));
    } catch {
      // ignore quota errors
    }
  }, [themeMode, customColors]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RIGHT_RAIL, rightRailOpen ? '1' : '0');
    } catch {
      // ignore quota errors
    }
  }, [rightRailOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.canUndo ? 4200 : 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Immutable raw pool preserving original OCR records separately from user edits
  const rawNotePool = useMemo(() => [...BASE_NOTES, ...userNotes], [userNotes]);

  const originalTextMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const n of rawNotePool) {
      map[n.id] =
        n.originalText !== undefined
          ? n.originalText
          : noteEntryOriginalPlainText(n.segments, n.subLines);
    }
    return map;
  }, [rawNotePool]);

  const deletedIdSet = useMemo(() => new Set(deletedIds), [deletedIds]);
  const starredIdSet = useMemo(() => new Set(starredIds), [starredIds]);

  // Combined single source of truth notes array with non-destructive edit overlays & custom order
  const allNotes = useMemo(() => {
    const resolved: NoteEntry[] = [];
    for (const n of rawNotePool) {
      if (deletedIdSet.has(n.id)) continue;
      const edit = noteEdits[n.id];
      const pageOrderIds = orderMap[n.pageId];
      const customIdx = pageOrderIds ? pageOrderIds.indexOf(n.id) : -1;
      const effectiveOrder = customIdx >= 0 ? customIdx : n.order;

      if (!edit) {
        resolved.push(
          customIdx >= 0
            ? { ...n, order: effectiveOrder, originalText: originalTextMap[n.id] }
            : { ...n, originalText: originalTextMap[n.id] }
        );
        continue;
      }

      let nextSegments = n.segments;
      let nextSubLines = n.subLines;
      let nextRawText = n.rawText;
      let isEdited = false;

      if (edit.editedText !== undefined) {
        const lines = edit.editedText.split('\n');
        const mainLine = lines[0] ?? '';
        const restLines = lines.slice(1).filter((l) => l.length > 0);
        nextSegments = [{ text: mainLine }];
        nextSubLines = restLines.length > 0 ? restLines.map((l) => [{ text: l }]) : undefined;
        nextRawText = lines.join(' ').trim();
        isEdited = edit.editedText !== originalTextMap[n.id];
      }

      resolved.push({
        ...n,
        order: effectiveOrder,
        marker: edit.editedMarker !== undefined ? edit.editedMarker || undefined : n.marker,
        topics: edit.editedTopics && edit.editedTopics.length > 0 ? edit.editedTopics : n.topics,
        keywords: edit.editedKeywords !== undefined ? edit.editedKeywords : n.keywords,
        segments: nextSegments,
        subLines: nextSubLines,
        rawText: nextRawText,
        originalText: originalTextMap[n.id],
        isEdited,
      });
    }
    return resolved;
  }, [rawNotePool, deletedIdSet, noteEdits, orderMap, originalTextMap]);

  const deletedNotes = useMemo(
    () => rawNotePool.filter((n) => deletedIdSet.has(n.id)),
    [rawNotePool, deletedIdSet]
  );

  const starredNotes = useMemo(
    () => allNotes.filter((n) => starredIdSet.has(n.id)),
    [allNotes, starredIdSet]
  );

  const allUncertain = useMemo(() => getAllUncertainNotes(allNotes), [allNotes]);
  const pendingUncertainCount = useMemo(
    () => allUncertain.filter((u) => !verifications[u.id]?.verified).length,
    [allUncertain, verifications]
  );

  // Wall pages (strictly W01-W05 plus P01 undated core summary section)
  const wallPages = useMemo(() => PAGES.filter((p) => p.collection === 'wall'), []);
  const orderedPages = useMemo(
    () => [...PAGES].sort((a, b) => a.pageOrder - b.pageOrder),
    []
  );

  // Search results (full-text across rawText, keywords, dateDisplay, sourceLabel, pageId, topic titles)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allNotes.filter((n) => {
      const topicNames = n.topics
        .map((tid) => `${tid} ${getTopicById(tid)?.title || ''}`)
        .join(' ');
      const haystack = [
        n.rawText,
        n.keywords.join(' '),
        n.dateDisplay || '',
        n.timeText || '',
        n.sourceLabel || '',
        n.pageId,
        topicNames,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allNotes, searchQuery]);

  // Dated timeline strictly excludes undated notes
  const { explicitDateGroups, partialDateGroups } = useMemo(() => {
    const map = new Map<string, NoteEntry[]>();
    for (const n of allNotes) {
      const key = getDateGroupKey(n);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(n);
      map.set(key, list);
    }

    const explicit: { key: string; entries: NoteEntry[] }[] = [];
    const partial: { key: string; entries: NoteEntry[] }[] = [];

    for (const [key, entries] of map.entries()) {
      entries.sort((a, b) => {
        if (a.pageId !== b.pageId) return a.pageId.localeCompare(b.pageId);
        return a.order - b.order;
      });
      if (key.startsWith('no-year:')) {
        partial.push({ key, entries });
      } else {
        explicit.push({ key, entries });
      }
    }

    explicit.sort((a, b) => a.key.localeCompare(b.key));
    partial.sort((a, b) => {
      const aa = a.entries[0]?.sortDate || '';
      const bb = b.entries[0]?.sortDate || '';
      return aa.localeCompare(bb);
    });

    return { explicitDateGroups: explicit, partialDateGroups: partial };
  }, [allNotes]);

  // Active context page (for Right Rail)
  const activePage = useMemo(() => {
    if (navMode === 'pages') return getPageById(selectedPageId) || orderedPages[0];
    if (navMode === 'wall' && selectedWallId !== 'ALL') {
      return getPageById(selectedWallId) || wallPages[0];
    }
    if (selectedEntryId) {
      const entry = allNotes.find((n) => n.id === selectedEntryId);
      if (entry) return getPageById(entry.pageId);
    }
    return navMode === 'wall' ? getPageById('W01') : undefined;
  }, [navMode, selectedPageId, selectedWallId, selectedEntryId, allNotes, orderedPages, wallPages]);

  const activeEntry = useMemo(
    () => (selectedEntryId ? allNotes.find((n) => n.id === selectedEntryId) : undefined),
    [selectedEntryId, allNotes]
  );

  // Related entries for the right rail
  const relatedEntries = useMemo(() => {
    if (activeEntry?.relatedIds && activeEntry.relatedIds.length > 0) {
      return activeEntry.relatedIds
        .map((id) => allNotes.find((n) => n.id === id))
        .filter((x): x is NoteEntry => Boolean(x));
    }
    if (!activePage) return [];
    const ids = new Set<string>();
    const list: NoteEntry[] = [];
    for (const n of allNotes) {
      if (n.pageId === activePage.id && n.relatedIds) {
        for (const rid of n.relatedIds) {
          if (!ids.has(rid)) {
            const target = allNotes.find((item) => item.id === rid);
            if (target && target.pageId !== activePage.id) {
              ids.add(rid);
              list.push(target);
            }
          }
        }
      }
    }
    return list.slice(0, 6);
  }, [activeEntry, activePage, allNotes]);

  // Uncertain items belonging to active page
  const activePageUncertains = useMemo(() => {
    if (!activePage) return [];
    return allUncertain.filter((u) => u.pageId === activePage.id);
  }, [activePage, allUncertain]);

  // Topics represented on active page
  const activePageTopics = useMemo(() => {
    if (!activePage) return [];
    const set = new Set<TopicId>();
    for (const n of allNotes) {
      if (n.pageId === activePage.id) {
        n.topics.forEach((t) => set.add(t));
      }
    }
    return TOPICS.filter((t) => set.has(t.id));
  }, [activePage, allNotes]);

  // Active uncertain note modal info
  const activeUncertainObj: UncertainNote | undefined = useMemo(
    () => (activeUncertainId ? allUncertain.find((u) => u.id === activeUncertainId) : undefined),
    [activeUncertainId, allUncertain]
  );

  // Navigation helpers
  const scrollToEntry = (entryId?: string) => {
    if (!entryId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setFocusedEntryId(entryId);
    setSelectedEntryId(entryId);
    window.setTimeout(() => {
      const el = document.getElementById(`entry-${entryId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    window.setTimeout(() => {
      setFocusedEntryId((cur) => (cur === entryId ? null : cur));
    }, 2600);
  };

  const handleJumpToPage = (pageId: string, entryId?: string) => {
    setNavMode('pages');
    setSelectedPageId(pageId);
    setMobileNavOpen(false);
    scrollToEntry(entryId);
  };

  const handleJumpToTopic = (topicId: TopicId) => {
    setNavMode('topics');
    setSelectedTopicId(topicId);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim()) {
      if (navMode !== 'search') {
        setPreviousMode(navMode);
        setNavMode('search');
      }
    } else if (navMode === 'search') {
      setNavMode(previousMode);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    if (navMode === 'search') setNavMode(previousMode);
    searchInputRef.current?.focus();
  };

  const handleToggleVerified = (uncertainId: string) => {
    setVerifications((prev) => {
      const cur = prev[uncertainId];
      return {
        ...prev,
        [uncertainId]: {
          ...cur,
          verified: !cur?.verified,
        },
      };
    });
  };

  // Undo snapshot helper
  const pushUndoSnapshot = (label: string) => {
    setUndoStack((prev) => [
      ...prev.slice(-29),
      {
        label,
        userNotes,
        noteEdits,
        deletedIds,
        orderMap,
        starredIds,
      },
    ]);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setUserNotes(last.userNotes);
    setNoteEdits(last.noteEdits);
    setDeletedIds(last.deletedIds);
    setOrderMap(last.orderMap);
    setStarredIds(last.starredIds);
    setEditingEntryId(null);
    setToolbarEntryId(null);
    setToast({ text: `已撤销：${last.label}` });
  };

  // Global Ctrl/Cmd+Z undo shortcut when not typing in form controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (undoStack.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Track pending inline-created draft ids so empty drafts clean up cleanly
  const newDraftIdsRef = useRef<Set<string>>(new Set());

  const handleInlineAddNote = () => {
    const targetPageId =
      navMode === 'pages'
        ? selectedPageId
        : navMode === 'wall' && selectedWallId !== 'ALL'
        ? selectedWallId
        : navMode === 'wall'
        ? 'W01'
        : selectedPageId || 'D01';
    const targetPage = getPageById(targetPageId);
    const isWall = Boolean(targetPage?.isWallPage);
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const sortDate = isWall
      ? null
      : `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const dateDisplay = isWall
      ? null
      : `${today.getFullYear()}.${today.getMonth() + 1}.${today.getDate()}`;
    const id = `user-${Date.now()}`;
    const existingOnPage = allNotes.filter((n) => n.pageId === targetPageId);
    const maxOrder = existingOnPage.reduce((m, n) => Math.max(m, n.order), 0);

    const newEntry: NoteEntry = {
      id,
      pageId: targetPageId,
      order: maxOrder + 10,
      isWallNote: isWall,
      sortDate,
      yearExplicit: !isWall,
      dateDisplay,
      segments: [{ text: '' }],
      rawText: '',
      originalText: '',
      topics: navMode === 'topics' ? [selectedTopicId] : ['06'],
      keywords: [],
      isUserAdded: true,
      createdAt: today.toISOString(),
    };

    pushUndoSnapshot('新增笔记');
    newDraftIdsRef.current.add(id);
    setUserNotes((prev) => [...prev, newEntry]);
    if (navMode !== 'pages' && navMode !== 'wall') {
      setNavMode('pages');
      setSelectedPageId(targetPageId);
    }
    setToolbarEntryId(null);
    setEditingEntryId(id);
    editSessionRef.current = { entryId: id, snapshotPushed: true, lastRevAt: 0 };
    scrollToEntry(id);
  };

  const handleSingleClickNote = (entry: NoteEntry) => {
    setSelectedEntryId(entry.id);
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (isCoarsePointer) {
      // Touch / mobile: single tap shows toolbar; tapping active note again enters editing
      if (toolbarEntryId === entry.id) {
        handleStartEdit(entry);
      } else {
        setToolbarEntryId(entry.id);
      }
      return;
    }

    // Desktop: if a toolbar is already open and user clicks another note, move toolbar to the new note
    if (toolbarEntryId && toolbarEntryId !== entry.id) {
      setToolbarEntryId(entry.id);
    }
  };

  const handleDoubleClickNote = (entry: NoteEntry) => {
    if (entry.diagramId === 'float-pnl-sheet') {
      setToolbarEntryId(entry.id);
      return;
    }
    // 1st double-click reveals floating toolbar; 2nd double-click on same note enters in-place edit
    if (toolbarEntryId === entry.id) {
      handleStartEdit(entry);
    } else {
      setSelectedEntryId(entry.id);
      setToolbarEntryId(entry.id);
    }
  };

  const handleStartEdit = (entry: NoteEntry) => {
    setToolbarEntryId(null);
    setEditingEntryId(entry.id);
    editSessionRef.current = { entryId: entry.id, snapshotPushed: false, lastRevAt: 0 };
  };

  const handleFinishEdit = (entryId: string, finalText: string) => {
    setEditingEntryId((cur) => (cur === entryId ? null : cur));
    editSessionRef.current = null;
    if (newDraftIdsRef.current.has(entryId)) {
      newDraftIdsRef.current.delete(entryId);
      if (!finalText.trim()) {
        // Discard untouched empty new draft cleanly without adding noise
        setUserNotes((prev) => prev.filter((n) => n.id !== entryId));
        setNoteEdits((prev) => {
          const copy = { ...prev };
          delete copy[entryId];
          return copy;
        });
        setUndoStack((prev) => prev.slice(0, -1));
      } else {
        const nowIso = new Date().toISOString();
        setUserNotes((prev) =>
          prev.map((n) => (n.id === entryId ? { ...n, originalText: finalText } : n))
        );
        setNoteEdits((prev) => ({
          ...prev,
          [entryId]: {
            ...(prev[entryId] || { updatedAt: nowIso, revisions: [] }),
            editedText: finalText,
            updatedAt: nowIso,
            revisions: [
              {
                id: `rev-${Date.now()}`,
                timestamp: nowIso,
                action: 'create',
                summary: '新增笔记',
                text: finalText,
              },
            ],
          },
        }));
      }
    }
  };

  const handleAutoSaveEdit = (
    entryId: string,
    payload: NoteEditPayload,
    commitRevision = false
  ) => {
    const baseEntry = rawNotePool.find((n) => n.id === entryId);
    if (!baseEntry) return;

    const origText = originalTextMap[entryId] || '';
    const existingRecord: NoteEditRecord | undefined = noteEdits[entryId];
    const currentText =
      existingRecord?.editedText !== undefined ? existingRecord.editedText : origText;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    if (
      editSessionRef.current &&
      editSessionRef.current.entryId === entryId &&
      !editSessionRef.current.snapshotPushed &&
      (payload.text !== currentText ||
        (payload.marker || undefined) !== (existingRecord?.editedMarker ?? baseEntry.marker))
    ) {
      pushUndoSnapshot('编辑笔记');
      editSessionRef.current.snapshotPushed = true;
    }

    const shouldRecordRevision =
      commitRevision ||
      !editSessionRef.current ||
      nowMs - (editSessionRef.current.lastRevAt || 0) > 25000;

    setNoteEdits((prev) => {
      const prevRec = prev[entryId];
      const prevRevs = prevRec?.revisions || [];
      let nextRevs = prevRevs;

      if (shouldRecordRevision && payload.text !== (prevRevs[0]?.text ?? origText)) {
        const rev: NoteRevision = {
          id: `rev-${nowMs}`,
          timestamp: nowIso,
          action: 'edit',
          summary: commitRevision ? '保存修改' : '自动保存版本',
          text: payload.text,
          marker: payload.marker || undefined,
          topics: payload.topics,
          keywords: payload.keywords,
        };
        nextRevs = [rev, ...prevRevs].slice(0, 30);
        if (editSessionRef.current && editSessionRef.current.entryId === entryId) {
          editSessionRef.current.lastRevAt = nowMs;
        }
      }

      return {
        ...prev,
        [entryId]: {
          editedText: payload.text,
          editedMarker: payload.marker,
          editedTopics: payload.topics,
          editedKeywords: payload.keywords,
          updatedAt: nowIso,
          revisions: nextRevs,
        },
      };
    });
  };

  const handleRestoreOriginal = (entryId: string) => {
    const origText = originalTextMap[entryId];
    if (origText === undefined) return;
    pushUndoSnapshot('恢复原始识别文字');
    const nowIso = new Date().toISOString();
    setNoteEdits((prev) => {
      const prevRec = prev[entryId];
      const rev: NoteRevision = {
        id: `rev-${Date.now()}`,
        timestamp: nowIso,
        action: 'restore',
        summary: '恢复为原始文字',
        text: origText,
      };
      return {
        ...prev,
        [entryId]: {
          updatedAt: nowIso,
          revisions: [rev, ...(prevRec?.revisions || [])].slice(0, 30),
        },
      };
    });
    setToast({ text: '已恢复为原始识别文字', canUndo: true });
  };

  const handleRestoreRevision = (entryId: string, revision: NoteRevision) => {
    pushUndoSnapshot('恢复历史版本');
    const nowIso = new Date().toISOString();
    setNoteEdits((prev) => {
      const prevRec = prev[entryId];
      const rev: NoteRevision = {
        id: `rev-${Date.now()}`,
        timestamp: nowIso,
        action: 'restore',
        summary: `恢复历史版本（原为${revision.summary}）`,
        text: revision.text,
        marker: revision.marker,
        topics: revision.topics,
        keywords: revision.keywords,
      };
      return {
        ...prev,
        [entryId]: {
          editedText: revision.text,
          editedMarker: revision.marker,
          editedTopics: revision.topics,
          editedKeywords: revision.keywords,
          updatedAt: nowIso,
          revisions: [rev, ...(prevRec?.revisions || [])].slice(0, 30),
        },
      };
    });
    setHistoryEntryId(null);
    setToast({ text: '已恢复至所选历史版本', canUndo: true });
  };

  const handleDeleteEntry = (entry: NoteEntry) => {
    pushUndoSnapshot('删除笔记');
    setDeletedIds((prev) => (prev.includes(entry.id) ? prev : [...prev, entry.id]));
    if (editingEntryId === entry.id) setEditingEntryId(null);
    setToast({ text: '已删除该条笔记（原始记录已保留，可撤销或恢复）', canUndo: true });
  };

  const handleRestoreDeleted = (entryId: string) => {
    pushUndoSnapshot('恢复已删除笔记');
    setDeletedIds((prev) => prev.filter((id) => id !== entryId));
    setToast({ text: '已恢复该条笔记', canUndo: true });
  };

  const handleMoveEntry = (pageId: string, entryId: string, direction: -1 | 1) => {
    const pageEntries = allNotes
      .filter((n) => n.pageId === pageId)
      .sort((a, b) => a.order - b.order);
    const ids = pageEntries.map((n) => n.id);
    const idx = ids.indexOf(entryId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
    pushUndoSnapshot('调整笔记顺序');
    const nextIds = [...ids];
    const [moved] = nextIds.splice(idx, 1);
    nextIds.splice(targetIdx, 0, moved);
    setOrderMap((prev) => ({
      ...prev,
      [pageId]: nextIds,
    }));
    setToast({ text: '已调整笔记顺序', canUndo: true });
  };

  const handleToggleStar = (entryId: string) => {
    setStarredIds((prev) => {
      const exists = prev.includes(entryId);
      const next = exists ? prev.filter((id) => id !== entryId) : [...prev, entryId];
      setToast({ text: exists ? '已取消星标' : '已加入星标收藏' });
      return next;
    });
  };

  const handleChangeCustomColor = (key: keyof CustomThemeColors, value: string) => {
    setCustomColors((prev) => ({ ...prev, [key]: value }));
  };

  // Export JSON backup (for long-term sustainable maintenance — preserves all edits, history, stars, theme)
  const handleExport = () => {
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      userNotes,
      verifications,
      noteEdits,
      deletedIds,
      orderMap,
      starredIds,
      readingSize,
      themeMode,
      customColors,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trading-notes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({ text: '已导出完整备份文件' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        pushUndoSnapshot('导入备份前状态');
        if (Array.isArray(parsed.userNotes)) {
          setUserNotes(parsed.userNotes);
        }
        if (parsed.verifications && typeof parsed.verifications === 'object') {
          setVerifications(parsed.verifications);
        }
        if (parsed.noteEdits && typeof parsed.noteEdits === 'object') {
          setNoteEdits(parsed.noteEdits);
        }
        if (Array.isArray(parsed.deletedIds)) {
          setDeletedIds(parsed.deletedIds);
        }
        if (parsed.orderMap && typeof parsed.orderMap === 'object') {
          setOrderMap(parsed.orderMap);
        }
        if (Array.isArray(parsed.starredIds)) {
          setStarredIds(parsed.starredIds);
        }
        if (
          parsed.readingSize === 'normal' ||
          parsed.readingSize === 'large' ||
          parsed.readingSize === 'xlarge'
        ) {
          setReadingSize(parsed.readingSize);
        }
        if (
          parsed.themeMode === 'light' ||
          parsed.themeMode === 'eyecare' ||
          parsed.themeMode === 'dark' ||
          parsed.themeMode === 'custom'
        ) {
          setThemeMode(parsed.themeMode);
        }
        if (parsed.customColors && typeof parsed.customColors === 'object') {
          setCustomColors({ ...DEFAULT_CUSTOM_THEME, ...parsed.customColors });
        }
        setToast({ text: '已导入备份数据', canUndo: true });
      } catch {
        setToast({ text: '备份文件格式有误，导入未执行' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Render notes belonging to a single page while faithfully preserving original groupings
  // (e.g. "悟 / 到 / 道" vertical red brace on P02, inline date separators on P01/P02/P03/P04/D01)
  const renderPageContent = (pageId: string, onlyUndated = false) => {
    const entries = allNotes
      .filter((n) => n.pageId === pageId && (!onlyUndated || n.isWallNote))
      .sort((a, b) => a.order - b.order);

    const blocks: React.ReactNode[] = [];
    let lastDateKey: string | null = null;
    let i = 0;

    while (i < entries.length) {
      const entry = entries[i];

      // Subtle inline date separator when original page starts a new dated section
      const currentDateKey = entry.dateDisplay
        ? `${entry.dateDisplay}|${entry.timeText || ''}|${entry.sourceLabel || ''}`
        : null;

      if (
        !onlyUndated &&
        currentDateKey &&
        currentDateKey !== lastDateKey &&
        entry.layout !== 'title' &&
        // Avoid repeating header inside 8种分时走势 continuation
        !(pageId === 'P03' && ['p03-03', 'p03-04', 'p03-05', 'p03-06'].includes(entry.id)) &&
        !(pageId === 'P04' && ['p04-02', 'p04-03', 'p04-04'].includes(entry.id)) &&
        !(pageId === 'P02' && entry.groupId === 'wudaodao') &&
        !(pageId === 'D01' && ['d01-07', 'd01-08'].includes(entry.id))
      ) {
        blocks.push(
          <div
            key={`date-sep-${entry.id}`}
            className="mt-3 mb-1 flex flex-wrap items-baseline gap-2 border-t border-[#ECEAE2] pt-2.5 text-[13px] font-medium text-[#1D4E89]"
          >
            <span className="tabular-nums">{entry.dateDisplay}</span>
            {entry.timeText && <span className="text-[#4B4E57] font-normal">{entry.timeText}</span>}
            {!entry.yearExplicit && (
              <span className="text-[13px] font-normal text-[#71757E]">（原稿未注明年份）</span>
            )}
            {entry.sourceLabel && (
              <span className="text-[13px] font-normal text-[#71757E]">· {entry.sourceLabel}</span>
            )}
          </div>
        );
      }
      if (currentDateKey) lastDateKey = currentDateKey;

      // Special faithful vertical red brace grouping for "悟 / 到 / 道" on P02
      if (entry.groupId === 'wudaodao') {
        const group: NoteEntry[] = [];
        while (i < entries.length && entries[i].groupId === 'wudaodao') {
          group.push(entries[i]);
          i++;
        }
        blocks.push(
          <WuDaoDaoBrace key="wudaodao-group">
            {group.map((gEntry) => {
              const gIdx = entries.findIndex((x) => x.id === gEntry.id);
              const editRec = noteEdits[gEntry.id];
              return (
                <NoteItemBlock
                  key={gEntry.id}
                  entry={gEntry}
                  isFocused={focusedEntryId === gEntry.id}
                  highlightQuery={navMode === 'search' ? searchQuery : undefined}
                  verifications={verifications}
                  isStarred={starredIdSet.has(gEntry.id)}
                  isToolbarOpen={toolbarEntryId === gEntry.id}
                  isEditing={editingEntryId === gEntry.id}
                  hasHistory={Boolean(editRec?.revisions?.length)}
                  historyCount={editRec?.revisions?.length || 0}
                  currentEditText={
                    editRec?.editedText !== undefined
                      ? editRec.editedText
                      : originalTextMap[gEntry.id] || ''
                  }
                  canMoveUp={!onlyUndated && gIdx > 0}
                  canMoveDown={!onlyUndated && gIdx < entries.length - 1}
                  onMoveUp={(id) => handleMoveEntry(pageId, id, -1)}
                  onMoveDown={(id) => handleMoveEntry(pageId, id, 1)}
                  onToggleStar={handleToggleStar}
                  onSingleClickNote={handleSingleClickNote}
                  onDoubleClickNote={handleDoubleClickNote}
                  onStartEdit={handleStartEdit}
                  onAutoSaveEdit={handleAutoSaveEdit}
                  onFinishEdit={handleFinishEdit}
                  onOpenHistory={(e) => setHistoryEntryId(e.id)}
                  onDeleteEntry={handleDeleteEntry}
                  onOpenScan={setScanPageId}
                  onClickUncertain={setActiveUncertainId}
                />
              );
            })}
          </WuDaoDaoBrace>
        );
        continue;
      }

      const editRec = noteEdits[entry.id];
      blocks.push(
        <NoteItemBlock
          key={entry.id}
          entry={entry}
          isFocused={focusedEntryId === entry.id}
          highlightQuery={navMode === 'search' ? searchQuery : undefined}
          verifications={verifications}
          isStarred={starredIdSet.has(entry.id)}
          isToolbarOpen={toolbarEntryId === entry.id}
          isEditing={editingEntryId === entry.id}
          hasHistory={Boolean(editRec?.revisions?.length)}
          historyCount={editRec?.revisions?.length || 0}
          currentEditText={
            editRec?.editedText !== undefined
              ? editRec.editedText
              : originalTextMap[entry.id] || ''
          }
          canMoveUp={!onlyUndated && i > 0}
          canMoveDown={!onlyUndated && i < entries.length - 1}
          onMoveUp={(id) => handleMoveEntry(pageId, id, -1)}
          onMoveDown={(id) => handleMoveEntry(pageId, id, 1)}
          onToggleStar={handleToggleStar}
          onSingleClickNote={handleSingleClickNote}
          onDoubleClickNote={handleDoubleClickNote}
          onStartEdit={handleStartEdit}
          onAutoSaveEdit={handleAutoSaveEdit}
          onFinishEdit={handleFinishEdit}
          onOpenHistory={(e) => setHistoryEntryId(e.id)}
          onDeleteEntry={handleDeleteEntry}
          onOpenScan={setScanPageId}
          onClickUncertain={setActiveUncertainId}
        />
      );
      i++;
    }

    return <div className="space-y-0.5">{blocks}</div>;
  };

  // Shared props builder for list views (Topic, Date, Search, Starred)
  const buildItemProps = (entry: NoteEntry) => {
    const editRec = noteEdits[entry.id];
    return {
      isStarred: starredIdSet.has(entry.id),
      isToolbarOpen: toolbarEntryId === entry.id,
      isEditing: editingEntryId === entry.id,
      hasHistory: Boolean(editRec?.revisions?.length),
      historyCount: editRec?.revisions?.length || 0,
      currentEditText:
        editRec?.editedText !== undefined
          ? editRec.editedText
          : originalTextMap[entry.id] || '',
      onToggleStar: handleToggleStar,
      onSingleClickNote: handleSingleClickNote,
      onDoubleClickNote: handleDoubleClickNote,
      onStartEdit: handleStartEdit,
      onAutoSaveEdit: handleAutoSaveEdit,
      onFinishEdit: handleFinishEdit,
      onOpenHistory: (e: NoteEntry) => setHistoryEntryId(e.id),
      onDeleteEntry: handleDeleteEntry,
    };
  };

  // Current page index for prev/next navigation
  const currentPageIdx = orderedPages.findIndex((p) => p.id === selectedPageId);
  const prevPage = currentPageIdx > 0 ? orderedPages[currentPageIdx - 1] : null;
  const nextPage =
    currentPageIdx >= 0 && currentPageIdx < orderedPages.length - 1
      ? orderedPages[currentPageIdx + 1]
      : null;

  // Sidebar content (shared between desktop rail & mobile drawer)
  const renderSidebarInner = () => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="border-b border-[#E6E4DD] px-5 py-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setNavMode('wall');
              setSelectedWallId('ALL');
              setMobileNavOpen(false);
            }}
            className="text-left text-[17px] font-semibold tracking-tight text-[#1F2024] whitespace-nowrap"
          >
            个人交易笔记
          </button>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded text-[#71757E] hover:bg-[#EFECE4] lg:hidden"
            aria-label="关闭目录"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Unified Search */}
      <div className="px-4 pt-4 pb-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71757E]" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="搜索原文、指标、日期…"
            className="w-full rounded border border-[#D4D1C7] bg-white py-2 pl-8 pr-7 text-[14px] text-[#1F2024] placeholder:text-[#9CA3AF] focus:border-[#1D4E89] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#71757E] hover:text-[#1F2024]"
              aria-label="清空搜索"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Primary navigation modes */}
      <nav className="space-y-0.5 border-b border-[#E6E4DD] px-3 pb-3 text-[16px]" aria-label="浏览维度">
        {[
          { id: 'wall' as NavMode, label: '墙面重点', icon: Pin, hint: '无日期' },
          { id: 'pages' as NavMode, label: '按页浏览', icon: BookOpen, hint: '11页' },
          { id: 'topics' as NavMode, label: '按主题分类', icon: FolderOpen, hint: '6类' },
          { id: 'dates' as NavMode, label: '按日期浏览', icon: CalendarDays, hint: '' },
          {
            id: 'starred' as NavMode,
            label: '星标收藏',
            icon: Star,
            hint: starredNotes.length > 0 ? `${starredNotes.length}` : '',
          },
          {
            id: 'verify' as NavMode,
            label: '待核对清单',
            icon: AlertCircle,
            hint: pendingUncertainCount > 0 ? `${pendingUncertainCount}` : '已清',
            isRed: pendingUncertainCount > 0,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = navMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setNavMode(item.id);
                setMobileNavOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left transition-colors ${
                active
                  ? 'bg-[#1D4E89]/10 font-medium text-[#1D4E89]'
                  : 'text-[#4B4E57] hover:bg-[#EFECE4]/70 hover:text-[#1F2024]'
              }`}
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.hint && (
                <span
                  className={`font-mono text-[13px] tabular-nums ${
                    item.isRed ? 'text-[#B42318]' : 'text-[#71757E]'
                  }`}
                >
                  {item.hint}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Secondary index list based on active view */}
      <div className="flex-1 overflow-y-auto px-3 py-3 text-[14px]">
        {navMode === 'wall' && (
          <div className="space-y-0.5">
            <div className="px-2 pb-1.5 text-[13px] text-[#71757E]">墙面重点</div>
            <button
              type="button"
              onClick={() => {
                setSelectedWallId('ALL');
                setMobileNavOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`block w-full rounded px-2 py-1.5 text-left text-[16px] transition-colors ${
                selectedWallId === 'ALL'
                  ? 'font-medium text-[#B42318] bg-[#B42318]/[0.06]'
                  : 'text-[#4B4E57] hover:bg-[#EFECE4]/60'
              }`}
            >
              全部墙面重点总览
            </button>
            {wallPages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedWallId(p.id);
                  setSelectedEntryId(null);
                  setMobileNavOpen(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`flex w-full items-baseline gap-2 rounded px-2 py-1.5 text-left transition-colors ${
                  selectedWallId === p.id
                    ? 'font-medium text-[#B42318] bg-[#B42318]/[0.06]'
                    : 'text-[#4B4E57] hover:bg-[#EFECE4]/60'
                }`}
              >
                <span className="font-mono text-[16px] shrink-0">{p.id}</span>
                <span className="truncate text-[14px]">{p.title}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSelectedWallId('P01');
                setSelectedEntryId(null);
                setMobileNavOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex w-full items-baseline gap-2 rounded px-2 py-1.5 text-left transition-colors ${
                selectedWallId === 'P01'
                  ? 'font-medium text-[#B42318] bg-[#B42318]/[0.06]'
                  : 'text-[#4B4E57] hover:bg-[#EFECE4]/60'
              }`}
            >
              <span className="font-mono text-[16px] shrink-0">P01</span>
              <span className="truncate text-[14px]">11条综合交易要点（主体）</span>
            </button>
          </div>
        )}

        {navMode === 'pages' && (
          <div className="space-y-3">
            {(['wall', 'notebook', 'dated'] as const).map((col) => {
              const colPages = orderedPages.filter((p) => p.collection === col);
              const label =
                col === 'wall'
                  ? '墙面重点'
                  : col === 'notebook'
                  ? '笔记本'
                  : '日期笔记';
              return (
                <div key={col}>
                  <div className="px-2 pb-1 text-[13px] text-[#71757E]">{label}</div>
                  <div className="space-y-0.5">
                    {colPages.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPageId(p.id);
                          setSelectedEntryId(null);
                          setMobileNavOpen(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`flex w-full items-baseline gap-2 rounded px-2 py-1.5 text-left transition-colors ${
                          selectedPageId === p.id
                            ? 'font-medium text-[#1D4E89] bg-[#1D4E89]/[0.08]'
                            : 'text-[#4B4E57] hover:bg-[#EFECE4]/60'
                        }`}
                      >
                        <span className="font-mono text-[16px] shrink-0">{p.id}</span>
                        <span className="truncate text-[14px]">{p.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {navMode === 'topics' && (
          <div className="space-y-0.5">
            <div className="px-2 pb-1.5 text-[13px] text-[#71757E]">主题</div>
            {TOPICS.map((t) => {
              const count = allNotes.filter((n) => n.topics.includes(t.id)).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleJumpToTopic(t.id)}
                  className={`flex w-full items-baseline justify-between gap-2 rounded px-2 py-1.5 text-left transition-colors ${
                    selectedTopicId === t.id
                      ? 'font-medium text-[#1D4E89] bg-[#1D4E89]/[0.08]'
                      : 'text-[#4B4E57] hover:bg-[#EFECE4]/60'
                  }`}
                >
                  <span className="truncate text-[14px]">
                    <span className="mr-1.5 font-mono text-[16px]">{t.id}</span>
                    {t.title}
                  </span>
                  <span className="font-mono text-[13px] tabular-nums text-[#71757E]">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {navMode === 'dates' && (
          <div className="space-y-3">
            <div>
              <div className="px-2 pb-1 text-[13px] text-[#71757E]">明确年份（按时间排序）</div>
              <div className="space-y-0.5">
                {explicitDateGroups.map(({ key, entries }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      const el = document.getElementById(`date-${key}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="flex w-full items-baseline justify-between rounded px-2 py-1 text-left text-[#4B4E57] hover:bg-[#EFECE4]/60"
                  >
                    <span className="font-mono text-[13px] tabular-nums">{key}</span>
                    <span className="text-[13px] text-[#71757E]">{entries.length}条</span>
                  </button>
                ))}
              </div>
            </div>
            {partialDateGroups.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-[13px] text-[#71757E]">原稿未注明年份</div>
                <div className="space-y-0.5">
                  {partialDateGroups.map(({ key, entries }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setMobileNavOpen(false);
                        const el = document.getElementById(`date-${key}`);
                        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="flex w-full items-baseline justify-between rounded px-2 py-1 text-left text-[#4B4E57] hover:bg-[#EFECE4]/60"
                    >
                      <span className="text-[13px] tabular-nums">{key.replace('no-year:', '')}</span>
                      <span className="text-[13px] text-[#71757E]">{entries.length}条</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom maintenance actions */}
      <div className="border-t border-[#E6E4DD] p-3 text-[14px]">
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            handleInlineAddNote();
          }}
          className="mb-2 flex w-full items-center justify-center gap-1.5 rounded border border-[#1D4E89] bg-white px-3 py-1.5 text-[14px] font-medium text-[#1D4E89] hover:bg-[#F1F5FA]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>新增笔记</span>
        </button>
        <div className="flex items-center justify-between px-1 text-[#71757E]">
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1 text-[14px] hover:text-[#1F2024]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出备份</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 text-[14px] hover:text-[#1F2024]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>导入</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen bg-[#FAF9F6] text-[#1F2024]"
      onClick={() => {
        if (toolbarEntryId) setToolbarEntryId(null);
      }}
    >
      {/* Mobile compact sticky header (< 15% viewport height) */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-[#E6E4DD] bg-[#FAF9F6]/95 px-4 backdrop-blur-sm lg:hidden no-print">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="flex items-center gap-2 text-[14px] font-medium text-[#1F2024]"
          aria-label="打开目录"
        >
          <Menu className="h-5 w-5" />
          <span>个人交易笔记</span>
        </button>
        <div className="flex items-center gap-2.5 text-[14px]">
          <button
            type="button"
            data-theme-trigger="true"
            onClick={() => setThemePanelOpen((v) => !v)}
            className="flex items-center gap-1 text-[14px] text-[#4B4E57] whitespace-nowrap"
            aria-label="外观主题设置"
          >
            <Palette className="h-4 w-4" />
            <span>外观</span>
          </button>
          {activePage && (
            <button
              type="button"
              onClick={() => setScanPageId(activePage.id)}
              className="flex items-center gap-1 text-[14px] text-[#1D4E89] whitespace-nowrap"
            >
              <FileImage className="h-4 w-4" />
              <span>原稿</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleInlineAddNote()}
            className="text-[14px] text-[#4B4E57] whitespace-nowrap"
          >
            新增
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-72 max-w-[85vw] border-r border-[#E6E4DD] bg-[#FAF9F6] shadow-xl">
            {renderSidebarInner()}
          </div>
          <div
            className="flex-1 bg-black/35"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      )}

      {/* Main 3-Column Reading Layout */}
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Left Navigation Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-[#E6E4DD] bg-[#F6F5F0] lg:block xl:w-72 no-print">
          {renderSidebarInner()}
        </aside>

        {/* Center Main Document Reading Sheet */}
        <main className="min-w-0 flex-1 bg-white px-5 pt-4 pb-10 sm:px-9 sm:pt-4 lg:px-12">
          <div className={`mx-auto transition-[max-width] duration-150 ${rightRailOpen ? 'max-w-[780px]' : 'max-w-[960px]'}`}>
            {/* Compact top-right utility bar: Undo, Reading font-size toggle, Appearance, Right-rail toggle */}
            <div className="mb-3 flex flex-wrap items-center justify-end gap-2 bg-white/95 py-1.5 lg:sticky lg:top-0 lg:z-20 lg:border-b lg:border-[#F0EFEA] lg:backdrop-blur-sm no-print">
              {undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  title={`撤销：${undoStack[undoStack.length - 1].label}（Ctrl+Z）`}
                  className="mr-auto flex items-center gap-1 rounded border border-[#D4D1C7] bg-[#FAF9F6] px-2.5 py-0.5 text-[14px] text-[#4B4E57] transition-colors hover:border-[#1D4E89] hover:text-[#1D4E89]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>撤销</span>
                </button>
              )}

              <span className="text-[13px] text-[#71757E]">正文字号</span>
              <div
                className="inline-flex items-center rounded border border-[#E6E4DD] bg-[#FAF9F6] p-0.5"
                role="group"
                aria-label="正文字号切换"
              >
                {READING_SIZE_OPTIONS.map((opt) => {
                  const active = readingSize === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReadingSize(opt.id)}
                      aria-pressed={active}
                      className={`whitespace-nowrap rounded px-2.5 py-0.5 text-[14px] transition-colors ${
                        active
                          ? 'bg-white font-medium text-[#1D4E89] shadow-xs ring-1 ring-[#E6E4DD]'
                          : 'text-[#4B4E57] hover:text-[#1F2024]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                data-theme-trigger="true"
                onClick={() => setThemePanelOpen((v) => !v)}
                aria-expanded={themePanelOpen}
                className={`flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-[14px] transition-colors whitespace-nowrap ${
                  themePanelOpen
                    ? 'border-[#1D4E89] bg-[#F1F5FA] text-[#1D4E89] font-medium'
                    : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#4B4E57] hover:border-[#1D4E89] hover:text-[#1D4E89]'
                }`}
              >
                <Palette className="h-3.5 w-3.5" />
                <span>外观</span>
              </button>

              {!rightRailOpen && (
                <button
                  type="button"
                  onClick={() => setRightRailOpen(true)}
                  title="展开右侧信息栏"
                  className="hidden items-center gap-1 rounded border border-[#E6E4DD] bg-[#FAF9F6] px-2.5 py-0.5 text-[14px] text-[#4B4E57] transition-colors hover:border-[#1D4E89] hover:text-[#1D4E89] xl:flex whitespace-nowrap"
                >
                  <PanelRightOpen className="h-3.5 w-3.5" />
                  <span>信息栏</span>
                </button>
              )}
            </div>
            {/* ===== VIEW 1: WALL NOTES (无日期墙面重点独立区域) ===== */}
            {navMode === 'wall' && (
              <div>
                <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                    {selectedWallId === 'ALL'
                      ? '墙面重点总览'
                      : `${selectedWallId} · ${getPageById(selectedWallId)?.title || ''}`}
                  </h1>
                  {selectedWallId !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setScanPageId(selectedWallId)}
                      className="flex items-center gap-1 text-[14px] text-[#1D4E89] hover:underline whitespace-nowrap"
                    >
                      <FileImage className="h-3.5 w-3.5" />
                      <span>查看原始手稿</span>
                    </button>
                  )}
                </header>

                <div data-reading-size={readingSize}>
                  {selectedWallId === 'ALL' ? (
                    <div className="space-y-4">
                      {[...wallPages, getPageById('P01')!].map((page) => (
                        <section key={page.id} className="border-b border-[#E6E4DD] pb-3.5 last:border-b-0">
                          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                            <h2 className="flex items-baseline gap-2 text-[17px] font-semibold text-[#111827]">
                              <span className="font-mono text-[14px] font-medium text-[#B42318]">
                                {page.id}
                              </span>
                              <span>{page.title}</span>
                            </h2>
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => handleJumpToPage(page.id)}
                                className="text-[14px] text-[#1D4E89] hover:underline whitespace-nowrap"
                              >
                                整页视图
                              </button>
                              <button
                                type="button"
                                onClick={() => setScanPageId(page.id)}
                                className="text-[14px] text-[#4B4E57] hover:text-[#1D4E89] hover:underline whitespace-nowrap"
                              >
                                查看原始手稿
                              </button>
                            </div>
                          </div>
                          {renderPageContent(page.id, page.id === 'P01')}
                        </section>
                      ))}
                    </div>
                  ) : (
                    <div>
                      {renderPageContent(selectedWallId, selectedWallId === 'P01')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ===== VIEW 2: BY PAGE (按页浏览) ===== */}
            {navMode === 'pages' && activePage && (
              <div>
                <header className="mb-3 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="flex items-baseline gap-2 text-[22px] font-semibold tracking-tight text-[#111827]">
                    <span className="font-mono text-[16px] font-medium text-[#1D4E89]">
                      {activePage.id}
                    </span>
                    <span>{activePage.title}</span>
                  </h1>
                  <button
                    type="button"
                    onClick={() => setScanPageId(activePage.id)}
                    className="flex items-center gap-1.5 text-[14px] font-medium text-[#1D4E89] hover:underline whitespace-nowrap"
                  >
                    <FileImage className="h-4 w-4" />
                    <span>查看原始手稿</span>
                  </button>
                </header>

                <div data-reading-size={readingSize}>
                  {renderPageContent(activePage.id)}
                </div>

                {/* Prev / Next page navigation */}
                <footer className="mt-6 flex items-center justify-between gap-4 border-t border-[#E6E4DD] pt-4 text-[14px] no-print">
                  {prevPage ? (
                    <button
                      type="button"
                      onClick={() => handleJumpToPage(prevPage.id)}
                      className="flex min-w-0 items-center gap-2 text-[14px] text-[#1D4E89] hover:underline"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        {prevPage.id} · {prevPage.title}
                      </span>
                    </button>
                  ) : (
                    <span className="text-[14px] text-[#9CA3AF]">已至第一页</span>
                  )}

                  {nextPage ? (
                    <button
                      type="button"
                      onClick={() => handleJumpToPage(nextPage.id)}
                      className="flex min-w-0 items-center gap-2 text-[14px] text-[#1D4E89] hover:underline"
                    >
                      <span className="truncate">
                        {nextPage.id} · {nextPage.title}
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0" />
                    </button>
                  ) : (
                    <span className="text-[14px] text-[#9CA3AF]">已至最后一页</span>
                  )}
                </footer>
              </div>
            )}

            {/* ===== VIEW 3: BY TOPIC (按主题分类) ===== */}
            {navMode === 'topics' && (
              <div>
                {(() => {
                  const topic = getTopicById(selectedTopicId) || TOPICS[0];
                  const topicEntries = allNotes.filter((n) => n.topics.includes(topic.id));
                  // Group by page order while keeping single underlying source
                  const byPage = new Map<string, NoteEntry[]>();
                  for (const n of topicEntries) {
                    const arr = byPage.get(n.pageId) || [];
                    arr.push(n);
                    byPage.set(n.pageId, arr);
                  }
                  const orderedGroups = orderedPages
                    .filter((p) => byPage.has(p.id))
                    .map((p) => ({
                      page: p,
                      entries: byPage.get(p.id)!.sort((a, b) => a.order - b.order),
                    }));

                  return (
                    <>
                      <header className="mb-3 border-b border-[#E6E4DD] pb-2.5">
                        <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                          {topic.id}｜{topic.title}
                        </h1>
                      </header>

                      <div data-reading-size={readingSize} className="space-y-4">
                        {orderedGroups.map(({ page, entries }) => (
                          <section key={page.id} className="border-b border-[#E6E4DD] pb-3 last:border-b-0">
                            <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                              <h2 className="text-[15.5px] font-semibold text-[#1F2024]">
                                <button
                                  type="button"
                                  onClick={() => handleJumpToPage(page.id)}
                                  className="mr-2 font-mono text-[#1D4E89] hover:underline"
                                >
                                  {page.id}
                                </button>
                                <span>{page.title}</span>
                              </h2>
                              <button
                                type="button"
                                onClick={() => setScanPageId(page.id)}
                                className="text-[14px] text-[#71757E] hover:text-[#1D4E89] hover:underline whitespace-nowrap"
                              >
                                查看原始手稿
                              </button>
                            </div>
                            <div className="divide-y divide-[#F0EFEA]">
                              {entries.map((entry) => (
                                <NoteItemBlock
                                  key={entry.id}
                                  entry={entry}
                                  showSourceMeta
                                  isFocused={focusedEntryId === entry.id}
                                  verifications={verifications}
                                  {...buildItemProps(entry)}
                                  onJumpToPage={handleJumpToPage}
                                  onOpenScan={setScanPageId}
                                  onClickUncertain={setActiveUncertainId}
                                />
                              ))}
                            </div>
                          </section>
                        ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* ===== VIEW 4: BY DATE (按日期时间线，严格不含无日期墙面重点) ===== */}
            {navMode === 'dates' && (
              <div>
                <header className="mb-3 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                    日期记录
                  </h1>
                </header>

                <div data-reading-size={readingSize}>
                  {/* Explicit Year Section */}
                  <section className="space-y-4">
                    {explicitDateGroups.map(({ key, entries }) => {
                      const { title } = formatDateGroupTitle(key);
                      return (
                        <div
                          key={key}
                          id={`date-${key}`}
                          className="scroll-mt-20 border-b border-[#E6E4DD] pb-3 last:border-b-0"
                        >
                          <h2 className="mb-1 text-[18px] font-semibold tracking-tight text-[#111827] tabular-nums">
                            {title}
                          </h2>
                          <div className="divide-y divide-[#F0EFEA]">
                            {entries.map((entry) => (
                              <NoteItemBlock
                                key={entry.id}
                                entry={entry}
                                showSourceMeta
                                isFocused={focusedEntryId === entry.id}
                                verifications={verifications}
                                {...buildItemProps(entry)}
                                onJumpToPage={handleJumpToPage}
                                onOpenScan={setScanPageId}
                                onClickUncertain={setActiveUncertainId}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </section>

                  {/* Partial Date (No Year Stated) Section */}
                  {partialDateGroups.length > 0 && (
                    <section className="mt-6 border-t border-[#E6E4DD] pt-4">
                      <h2 className="mb-3 text-[18px] font-semibold text-[#111827]">
                        未注明年份
                      </h2>
                      <div className="space-y-4">
                        {partialDateGroups.map(({ key, entries }) => {
                          const { title } = formatDateGroupTitle(key);
                          return (
                            <div
                              key={key}
                              id={`date-${key}`}
                              className="scroll-mt-20 border-b border-[#E6E4DD] pb-3 last:border-b-0"
                            >
                              <h3 className="mb-1 text-[17px] font-semibold text-[#1F2024] tabular-nums">
                                {title}
                              </h3>
                              <div className="divide-y divide-[#F0EFEA]">
                                {entries.map((entry) => (
                                  <NoteItemBlock
                                    key={entry.id}
                                    entry={entry}
                                    showSourceMeta
                                    isFocused={focusedEntryId === entry.id}
                                    verifications={verifications}
                                    {...buildItemProps(entry)}
                                    onJumpToPage={handleJumpToPage}
                                    onOpenScan={setScanPageId}
                                    onClickUncertain={setActiveUncertainId}
                                  />
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}

            {/* ===== VIEW 4B: STARRED BOOKMARKS (星标收藏) ===== */}
            {navMode === 'starred' && (
              <div>
                <header className="mb-3 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                    星标收藏
                  </h1>
                </header>

                {starredNotes.length === 0 ? (
                  <div className="py-10 text-center text-[14px] text-[#71757E]">
                    暂无星标笔记
                  </div>
                ) : (
                  <div data-reading-size={readingSize} className="divide-y divide-[#ECEAE2]">
                    {starredNotes.map((entry) => (
                      <NoteItemBlock
                        key={entry.id}
                        entry={entry}
                        showSourceMeta
                        isFocused={focusedEntryId === entry.id}
                        verifications={verifications}
                        {...buildItemProps(entry)}
                        onJumpToPage={handleJumpToPage}
                        onOpenScan={setScanPageId}
                        onClickUncertain={setActiveUncertainId}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== VIEW 5: VERIFICATION CHECKLIST (待核对清单) ===== */}
            {navMode === 'verify' && (
              <div>
                <header className="mb-3 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                    待核对清单
                  </h1>
                </header>

                <div className="divide-y divide-[#E6E4DD]">
                  {allUncertain.map((item) => {
                    const isVerified = Boolean(verifications[item.id]?.verified);
                    return (
                      <div key={item.id} className="py-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-[#71757E]">
                              <button
                                type="button"
                                onClick={() => handleJumpToPage(item.pageId, item.entryId)}
                                className="font-mono text-[14px] font-medium text-[#1D4E89] hover:underline"
                              >
                                {item.pageId}
                              </button>
                              <span aria-hidden="true">·</span>
                              <span className={isVerified ? 'text-[#1D4E89]' : 'text-[#B42318]'}>
                                {item.type}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{isVerified ? '已核对' : '待核对'}</span>
                            </div>
                            <div className="mt-1 text-[16px] font-medium text-[#111827]">
                              {item.snippet}
                            </div>
                            <p className="mt-0.5 text-[14px] leading-relaxed text-[#4B4E57]">
                              {item.issue}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2 text-[14px]">
                            <button
                              type="button"
                              onClick={() => setScanPageId(item.pageId)}
                              className="rounded border border-[#D4D1C7] px-2.5 py-1 text-[14px] text-[#4B4E57] hover:bg-[#FAF9F6] hover:text-[#1D4E89]"
                            >
                              对照原稿
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleVerified(item.id)}
                              className={`flex items-center gap-1 rounded px-2.5 py-1 text-[14px] font-medium transition-colors ${
                                isVerified
                                  ? 'border border-[#1D4E89]/30 bg-[#F1F5FA] text-[#1D4E89]'
                                  : 'bg-[#1F2024] text-white hover:bg-[#32343B]'
                              }`}
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{isVerified ? '已核对' : '标记已核'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Soft-deleted notes recovery list */}
                {deletedNotes.length > 0 && (
                  <section className="mt-6 border-t-2 border-[#E6E4DD] pt-4">
                    <h2 className="mb-2.5 text-[17px] font-semibold text-[#111827]">
                      已删除（{deletedNotes.length}）
                    </h2>
                    <div className="divide-y divide-[#ECEAE2] rounded border border-[#E6E4DD]">
                      {deletedNotes.map((dn) => (
                        <div
                          key={dn.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-[14px]"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="mr-2 font-mono text-[13px] text-[#1D4E89]">
                              {dn.pageId}
                            </span>
                            <span className="text-[#4B4E57]">
                              {dn.rawText || originalTextMap[dn.id]}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRestoreDeleted(dn.id)}
                            className="flex shrink-0 items-center gap-1 rounded border border-[#1D4E89] px-2.5 py-0.5 text-[14px] text-[#1D4E89] hover:bg-[#F1F5FA]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>恢复</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* ===== VIEW 6: FULL-TEXT SEARCH (全文搜索结果) ===== */}
            {navMode === 'search' && (
              <div>
                <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E6E4DD] pb-2.5">
                  <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">
                    “{searchQuery}”
                  </h1>
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="text-[14px] text-[#71757E] hover:text-[#1F2024]"
                  >
                    清空
                  </button>
                </header>

                {searchResults.length === 0 ? (
                  <div className="py-10 text-center text-[14px] text-[#71757E]">
                    无匹配结果
                  </div>
                ) : (
                  <div data-reading-size={readingSize} className="divide-y divide-[#ECEAE2]">
                    {searchResults.map((entry) => (
                      <NoteItemBlock
                        key={entry.id}
                        entry={entry}
                        showSourceMeta
                        highlightQuery={searchQuery}
                        verifications={verifications}
                        {...buildItemProps(entry)}
                        onJumpToPage={handleJumpToPage}
                        onOpenScan={setScanPageId}
                        onClickUncertain={setActiveUncertainId}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>

        {/* Right Contextual Rail (collapsible, persisted) */}
        {rightRailOpen && (
          <aside className="sticky top-0 hidden h-screen w-64 shrink-0 overflow-y-auto border-l border-[#E6E4DD] bg-[#FAF9F6] px-5 py-4 xl:block xl:w-72 no-print">
            <div className="mb-4 flex items-center justify-end border-b border-[#E6E4DD] pb-2.5">
              <button
                type="button"
                onClick={() => setRightRailOpen(false)}
                title="收起右侧信息栏"
                className="flex items-center gap-1 rounded px-2 py-0.5 text-[14px] text-[#71757E] transition-colors hover:bg-[#EFECE4] hover:text-[#1F2024]"
              >
                <PanelRightClose className="h-4 w-4" />
                <span>收起</span>
              </button>
            </div>

            <div className="space-y-6 text-[13px]">
              {/* Manuscript entry (NEVER displays image inline!) */}
              {activePage && (
                <section>
                  <h2 className="mb-2 text-[13px] font-medium text-[#71757E]">原始手稿</h2>
                  <button
                    type="button"
                    onClick={() => setScanPageId(activePage.id)}
                    className="flex w-full items-center gap-2.5 rounded border border-[#D4D1C7] bg-white px-3 py-2.5 text-left transition-colors hover:border-[#1D4E89] hover:bg-[#F1F5FA]/50"
                  >
                    <FileImage className="h-4 w-4 shrink-0 text-[#1D4E89]" />
                    <span className="text-[14px] font-medium text-[#1F2024]">
                      查看原稿（{activePage.id}）
                    </span>
                  </button>
                </section>
              )}

              {/* Topics for current page */}
              {activePageTopics.length > 0 && (
                <section className="border-t border-[#E6E4DD] pt-4">
                  <h2 className="mb-2 text-[13px] font-medium text-[#71757E]">所属主题</h2>
                  <ul className="space-y-1.5">
                    {activePageTopics.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpToTopic(t.id)}
                          className="text-left text-[14px] text-[#1D4E89] hover:underline"
                        >
                          <span className="mr-1.5 font-mono text-[13px]">{t.id}</span>
                          <span>{t.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Uncertain items on current page */}
              {activePageUncertains.length > 0 && (
                <section className="border-t border-[#E6E4DD] pt-4">
                  <h2 className="mb-2 text-[13px] font-medium text-[#B42318]">
                    待核对（{activePageUncertains.length}）
                  </h2>
                  <ul className="space-y-2">
                    {activePageUncertains.map((u) => {
                      const verified = Boolean(verifications[u.id]?.verified);
                      return (
                        <li key={u.id} className="leading-snug">
                          <button
                            type="button"
                            onClick={() => setActiveUncertainId(u.id)}
                            className="text-left text-[14px] hover:underline"
                          >
                            <span className={`font-medium ${verified ? 'text-[#1D4E89]' : 'text-[#B42318]'}`}>
                              {u.snippet}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {/* Cross-referenced related notes */}
              {relatedEntries.length > 0 && (
                <section className="border-t border-[#E6E4DD] pt-4">
                  <h2 className="mb-2 text-[13px] font-medium text-[#71757E]">关联笔记</h2>
                  <ul className="space-y-2.5">
                    {relatedEntries.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpToPage(r.pageId, r.id)}
                          className="block w-full text-left group"
                        >
                          <div className="flex items-center gap-1.5 text-[13px] text-[#71757E]">
                            <span className="font-mono text-[#1D4E89] group-hover:underline">{r.pageId}</span>
                            {r.dateDisplay && (
                              <span className="tabular-nums">{r.dateDisplay}</span>
                            )}
                          </div>
                          <div className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug text-[#4B4E57] group-hover:text-[#111827]">
                            {r.rawText}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Uncertain Item Quick Detail Modal */}
      {activeUncertainObj && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141518]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveUncertainId(null);
          }}
        >
          <div className="w-full max-w-[440px] rounded-md border border-[#E6E4DD] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="text-[13px] font-medium text-[#B42318]">
                待核对说明 · {activeUncertainObj.pageId} · {activeUncertainObj.type}
              </div>
              <button
                type="button"
                onClick={() => setActiveUncertainId(null)}
                className="text-[#71757E] hover:text-[#1F2024]"
                aria-label="关闭"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-2 text-[17px] font-semibold text-[#111827]">
              {activeUncertainObj.snippet}
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-[#4B4E57]">
              {activeUncertainObj.issue}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E4DD] pt-4 text-[14px]">
              <button
                type="button"
                onClick={() => {
                  const pid = activeUncertainObj.pageId;
                  setActiveUncertainId(null);
                  setScanPageId(pid);
                }}
                className="text-[14px] text-[#1D4E89] hover:underline"
              >
                查看原始手稿对照
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleVerified(activeUncertainObj.id);
                  setActiveUncertainId(null);
                }}
                className={`rounded px-3.5 py-1.5 text-[14px] font-medium ${
                  verifications[activeUncertainObj.id]?.verified
                    ? 'border border-[#D4D1C7] text-[#4B4E57] hover:bg-[#FAF9F6]'
                    : 'bg-[#1D4E89] text-white hover:bg-[#173E6E]'
                }`}
              >
                {verifications[activeUncertainObj.id]?.verified ? '取消已核对' : '标记为已核对'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* High-Resolution Manuscript Viewer Modal */}
      <ScanViewerModal
        page={scanPageId ? getPageById(scanPageId) || null : null}
        allPages={orderedPages}
        onClose={() => setScanPageId(null)}
        onSwitchPage={(pid) => setScanPageId(pid)}
      />

      {/* Note Revision History Modal */}
      <NoteHistoryModal
        entry={historyEntryId ? rawNotePool.find((n) => n.id === historyEntryId) || null : null}
        editRecord={historyEntryId ? noteEdits[historyEntryId] : undefined}
        originalText={historyEntryId ? originalTextMap[historyEntryId] || '' : ''}
        onClose={() => setHistoryEntryId(null)}
        onRestoreOriginal={handleRestoreOriginal}
        onRestoreRevision={handleRestoreRevision}
      />

      {/* Appearance Theme Settings Popover */}
      <ThemeSettingsPopover
        open={themePanelOpen}
        themeMode={themeMode}
        customColors={customColors}
        onChangeMode={setThemeMode}
        onChangeCustomColor={handleChangeCustomColor}
        onResetCustom={() => setCustomColors(DEFAULT_CUSTOM_THEME)}
        onClose={() => setThemePanelOpen(false)}
      />

      {/* Subtle Toast Feedback with optional Undo */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded border border-[#E6E4DD] bg-[#1F2024] px-4 py-2 text-[13px] text-white shadow-lg"
        >
          <span>{toast.text}</span>
          {toast.canUndo && undoStack.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="rounded border border-white/30 px-2 py-0.5 text-[13px] font-medium hover:bg-white/15"
            >
              撤销
            </button>
          )}
        </div>
      )}
    </div>
  );
}
