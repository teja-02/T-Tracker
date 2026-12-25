import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import {
  BookOpen,
  Layers,
  Feather,
  Lock,
  Plus,
  Search,
  Download,
  Upload,
  Sun,
  Moon,
  Star,
  Pencil,
  Trash2,
  ExternalLink,
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  Calendar,
  LogOut,
  Cloud,
  CloudOff,
  Loader2,
} from 'lucide-react';

// ============================================================================
// FIREBASE CONFIGURATION (PASTE YOUR KEYS HERE)
// ============================================================================

// Import the functions you need from the SDKs you need
//import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCk9tH5F7OgiLxVm0TP6x2Aan8Z4Mial1g",
  authDomain: "t-tracker-d0a99.firebaseapp.com",
  projectId: "t-tracker-d0a99",
  storageBucket: "t-tracker-d0a99.firebasestorage.app",
  messagingSenderId: "525638246540",
  appId: "1:525638246540:web:258d864b82958e662b1ba9"
};

// Initialize Firebase
//const app = initializeApp(firebaseConfig);


const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

let firebaseApp = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
    googleProvider = new GoogleAuthProvider();
  } catch (err) {
    console.error('Firebase initialization failed:', err);
  }
}

// ============================================================================
// CONSTANTS & WORKSPACE CONFIGURATION
// ============================================================================

const LOCAL_STORAGE_KEYS = {
  published: 't_tracker_published',
  manhwa: 't_tracker_manhwa',
  fanfic: 't_tracker_fanfic',
  theme: 't_tracker_theme',
};

const WORKSPACES = {
  published: {
    id: 'published',
    label: 'Published Works',
    shortLabel: 'Published',
    icon: BookOpen,
    accent: '#F59E0B',
    accentBg: 'rgba(245, 158, 11, 0.14)',
    accentBorder: 'rgba(245, 158, 11, 0.35)',
    shelves: ['To-Read', 'Currently Reading', 'Finished', 'Paused/DNF'],
    defaultShelf: 'Currently Reading',
  },
  manhwa: {
    id: 'manhwa',
    label: 'Manhwa',
    shortLabel: 'Manhwa',
    icon: Layers,
    accent: '#06B6D4',
    accentBg: 'rgba(6, 182, 212, 0.14)',
    accentBorder: 'rgba(6, 182, 212, 0.35)',
    shelves: ['To-Read', 'Currently Reading', 'Up to Date', 'Finished'],
    defaultShelf: 'Currently Reading',
  },
  fanfic: {
    id: 'fanfic',
    label: 'Fanfic',
    shortLabel: 'Fanfic',
    icon: Feather,
    accent: '#8B5CF6',
    accentBg: 'rgba(139, 92, 246, 0.14)',
    accentBorder: 'rgba(139, 92, 246, 0.35)',
    shelves: ['Marked for Later', 'Currently Reading', 'Subscribed (WIP)', 'Finished'],
    defaultShelf: 'Currently Reading',
  },
};

// ============================================================================
// INITIAL SAMPLE DATA (USED IN LOCAL/OFFLINE MODE WHEN STORAGE IS EMPTY)
// ============================================================================

const SAMPLE_DATA = {
  published: [
    {
      id: 'pub-sample-1',
      title: 'Babel',
      author: 'R.F. Kuang',
      format: 'Physical',
      status: 'Currently Reading',
      progressMode: 'Pages',
      currentProgress: 312,
      totalProgress: 544,
      startDate: '2026-12-08',
      finishDate: '',
      rating: 5,
      notes: 'Translation magic system and footnote worldbuilding are phenomenal.',
      updatedAt: '2026-12-22T10:00:00Z',
    },
    {
      id: 'pub-sample-2',
      title: 'Project Hail Mary',
      author: 'Andy Weir',
      format: 'Audiobook',
      status: 'Finished',
      progressMode: 'Percentage',
      currentProgress: 100,
      totalProgress: 100,
      startDate: '2026-11-10',
      finishDate: '2026-11-24',
      rating: 5,
      notes: "Ray Porter's narration makes Rocky unforgettable.",
      updatedAt: '2026-11-24T18:30:00Z',
    },
  ],
  manhwa: [
    {
      id: 'man-sample-1',
      title: "Omniscient Reader's Viewpoint",
      author: 'Sing Shong / Sleepy-C',
      platform: 'Webtoon',
      releaseStatus: 'Ongoing',
      status: 'Currently Reading',
      currentChapter: 238,
      totalChapters: '',
      startDate: '2026-10-02',
      finishDate: '',
      rating: 5,
      notes: 'Constellation banter never misses. Peak art in the Demon King arc.',
      updatedAt: '2026-12-21T21:15:00Z',
    },
    {
      id: 'man-sample-2',
      title: 'Solo Leveling',
      author: 'Chugong / Dubu',
      platform: 'Tapas',
      releaseStatus: 'Completed',
      status: 'Finished',
      currentChapter: 179,
      totalChapters: 179,
      startDate: '2026-08-14',
      finishDate: '2026-09-03',
      rating: 4,
      notes: 'Fast-paced power fantasy with iconic shadow monarch panels.',
      updatedAt: '2026-09-03T14:20:00Z',
    },
  ],
  fanfic: [
    {
      id: 'fic-sample-1',
      title: 'The Long Road to Dawn',
      author: 'quiet_starlight',
      fandom: 'Jujutsu Kaisen',
      shipTag: 'Satoru/Suguru',
      wordCount: 84500,
      completionStatus: 'Complete',
      sourceUrl: 'https://archiveofourown.org',
      status: 'Finished',
      currentChapter: 18,
      totalChapters: 18,
      startDate: '2026-11-28',
      finishDate: '2026-12-05',
      rating: 5,
      notes: '"Even if the winter lasts forever, we still know the shape of spring." Brilliant canon-divergence.',
      updatedAt: '2026-12-05T23:00:00Z',
    },
    {
      id: 'fic-sample-2',
      title: 'Static Between Frequencies',
      author: 'radio_ghost',
      fandom: 'Arcane',
      shipTag: 'Caitlyn/Vi',
      wordCount: 42300,
      completionStatus: 'WIP',
      sourceUrl: 'https://archiveofourown.org',
      status: 'Subscribed (WIP)',
      currentChapter: 9,
      totalChapters: '',
      startDate: '2026-12-14',
      finishDate: '',
      rating: 4,
      notes: 'Slow-burn Piltover detective AU. Waiting on Ch 10 update!',
      updatedAt: '2026-12-20T19:45:00Z',
    },
  ],
};

// ============================================================================
// UTILITIES
// ============================================================================

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function loadLocalData(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function sortEntries(items) {
  return [...items].sort((a, b) => {
    const da = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const dbTime = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    if (dbTime !== da) return dbTime - da;
    return (a.title || '').localeCompare(b.title || '');
  });
}

function sanitizeForFirestore(obj) {
  const clean = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) clean[k] = v;
  });
  return clean;
}

function formatNumber(num) {
  const n = Number(num) || 0;
  return n.toLocaleString();
}

function formatWordCount(words) {
  const n = Number(words) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return n.toLocaleString();
}

function buildEmptyForm(workspace, item = null) {
  if (workspace === 'published') {
    return {
      id: item?.id || '',
      title: item?.title || '',
      author: item?.author || '',
      format: item?.format || 'Physical',
      status: item?.status || WORKSPACES.published.defaultShelf,
      progressMode: item?.progressMode || 'Pages',
      currentProgress: item?.currentProgress ?? '',
      totalProgress: item?.totalProgress ?? '',
      startDate: item?.startDate || '',
      finishDate: item?.finishDate || '',
      rating: item?.rating ?? 0,
      notes: item?.notes || '',
    };
  }
  if (workspace === 'manhwa') {
    return {
      id: item?.id || '',
      title: item?.title || '',
      author: item?.author || '',
      platform: item?.platform || '',
      releaseStatus: item?.releaseStatus || 'Ongoing',
      status: item?.status || WORKSPACES.manhwa.defaultShelf,
      currentChapter: item?.currentChapter ?? '',
      totalChapters: item?.totalChapters ?? '',
      startDate: item?.startDate || '',
      finishDate: item?.finishDate || '',
      rating: item?.rating ?? 0,
      notes: item?.notes || '',
    };
  }
  return {
    id: item?.id || '',
    title: item?.title || '',
    author: item?.author || '',
    fandom: item?.fandom || '',
    shipTag: item?.shipTag || '',
    wordCount: item?.wordCount ?? '',
    completionStatus: item?.completionStatus || 'Complete',
    sourceUrl: item?.sourceUrl || '',
    status: item?.status || WORKSPACES.fanfic.defaultShelf,
    currentChapter: item?.currentChapter ?? '',
    totalChapters: item?.totalChapters ?? '',
    startDate: item?.startDate || '',
    finishDate: item?.finishDate || '',
    rating: item?.rating ?? 0,
    notes: item?.notes || '',
  };
}

// ============================================================================
// MAIN APPLICATION
// ============================================================================

export default function App() {
  // Theme (Dark-first)
  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEYS.theme);
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  // Firebase Auth & Cloud Sync State
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [syncLoading, setSyncLoading] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Active Workspace
  const [activeTab, setActiveTab] = useState('published');

  // Strictly Isolated Data Stores (Firestore when signed in, localStorage when signed out)
  const [publishedItems, setPublishedItems] = useState(() =>
    loadLocalData(LOCAL_STORAGE_KEYS.published, SAMPLE_DATA.published)
  );
  const [manhwaItems, setManhwaItems] = useState(() =>
    loadLocalData(LOCAL_STORAGE_KEYS.manhwa, SAMPLE_DATA.manhwa)
  );
  const [fanficItems, setFanficItems] = useState(() =>
    loadLocalData(LOCAL_STORAGE_KEYS.fanfic, SAMPLE_DATA.fanfic)
  );

  // Strictly Isolated Filter & Search States per Workspace
  const [shelfFilters, setShelfFilters] = useState({
    published: 'All',
    manhwa: 'All',
    fanfic: 'All',
  });
  const [searchQueries, setSearchQueries] = useState({
    published: '',
    manhwa: '',
    fanfic: '',
  });

  // Drawer & Modal States
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formState, setFormState] = useState(() => buildEmptyForm('published'));
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Confirmation Modals
  const [finishPrompt, setFinishPrompt] = useState(null); // { workspace, item }
  const [deletePrompt, setDeletePrompt] = useState(null); // { workspace, item }

  // Toast Notifications
  const [toasts, setToasts] = useState([]);

  const fileInputRef = useRef(null);
  const titleInputRef = useRef(null);

  // Persist theme preference
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {}
  }, [isDark]);

  // Persist local data ONLY when signed out (offline/local mode)
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.published, JSON.stringify(publishedItems));
    } catch {}
  }, [publishedItems, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.manhwa, JSON.stringify(manhwaItems));
    } catch {}
  }, [manhwaItems, user]);

  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOCAL_STORAGE_KEYS.fanfic, JSON.stringify(fanficItems));
    } catch {}
  }, [fanficItems, user]);

  // Listen to Firebase Auth State
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
      if (!firebaseUser) {
        // Restore local offline data when signed out
        setPublishedItems(loadLocalData(LOCAL_STORAGE_KEYS.published, SAMPLE_DATA.published));
        setManhwaItems(loadLocalData(LOCAL_STORAGE_KEYS.manhwa, SAMPLE_DATA.manhwa));
        setFanficItems(loadLocalData(LOCAL_STORAGE_KEYS.fanfic, SAMPLE_DATA.fanfic));
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-Time Firestore onSnapshot Listeners (Isolated Subcollections)
  useEffect(() => {
    if (!user || !db) return;

    setSyncLoading(true);
    const loadedFlags = { published: false, manhwa: false, fanfic: false };
    const markLoaded = (key) => {
      loadedFlags[key] = true;
      if (loadedFlags.published && loadedFlags.manhwa && loadedFlags.fanfic) {
        setSyncLoading(false);
      }
    };

    const unsubPublished = onSnapshot(
      collection(db, 'users', user.uid, 'published'),
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        setPublishedItems(sortEntries(docs));
        markLoaded('published');
      },
      (err) => {
        console.error('Published sync error:', err);
        showToast('Firestore sync error on Published Works.', 'error');
        markLoaded('published');
      }
    );

    const unsubManhwa = onSnapshot(
      collection(db, 'users', user.uid, 'manhwa'),
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        setManhwaItems(sortEntries(docs));
        markLoaded('manhwa');
      },
      (err) => {
        console.error('Manhwa sync error:', err);
        showToast('Firestore sync error on Manhwa.', 'error');
        markLoaded('manhwa');
      }
    );

    const unsubFanfic = onSnapshot(
      collection(db, 'users', user.uid, 'fanfic'),
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        setFanficItems(sortEntries(docs));
        markLoaded('fanfic');
      },
      (err) => {
        console.error('Fanfic sync error:', err);
        showToast('Firestore sync error on Fanfic.', 'error');
        markLoaded('fanfic');
      }
    );

    return () => {
      unsubPublished();
      unsubManhwa();
      unsubFanfic();
    };
  }, [user]);

  // Keyboard Escape handler
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (finishPrompt) setFinishPrompt(null);
        else if (deletePrompt) setDeletePrompt(null);
        else if (drawerOpen) setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, finishPrompt, deletePrompt]);

  // Focus title field when drawer opens
  useEffect(() => {
    if (drawerOpen) {
      setTimeout(() => {
        titleInputRef.current?.focus();
      }, 60);
    }
  }, [drawerOpen]);

  // Toast helper
  const showToast = (message, type = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Auth Actions
  const handleSignIn = async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      showToast('Paste your Firebase keys in firebaseConfig at the top of App.jsx first.', 'error');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google — real-time sync active');
    } catch (err) {
      console.error('Sign-in error:', err);
      if (err?.code !== 'auth/popup-closed-by-user') {
        showToast(err?.message || 'Google Sign-In failed.', 'error');
      }
    }
  };

  const handleSignOut = async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      showToast('Signed out — switched to local mode', 'info');
    } catch (err) {
      console.error('Sign-out error:', err);
      showToast('Failed to sign out.', 'error');
    }
  };

  // Workspace Helpers
  const ws = WORKSPACES[activeTab];

  const getItemsByWorkspace = (tab) => {
    if (tab === 'published') return publishedItems;
    if (tab === 'manhwa') return manhwaItems;
    return fanficItems;
  };

  const setItemsByWorkspace = (tab, updater) => {
    if (tab === 'published') setPublishedItems(updater);
    else if (tab === 'manhwa') setManhwaItems(updater);
    else setFanficItems(updater);
  };

  const currentItems = getItemsByWorkspace(activeTab);
  const currentShelfFilter = shelfFilters[activeTab];
  const currentSearch = searchQueries[activeTab];

  // ==========================================================================
  // KPI CALCULATIONS (ISOLATED PER TAB)
  // ==========================================================================

  const kpis = useMemo(() => {
    if (activeTab === 'published') {
      const booksRead = publishedItems.filter((i) => i.status === 'Finished').length;
      const totalPages = publishedItems
        .filter((i) => i.progressMode === 'Pages')
        .reduce((acc, i) => acc + (Number(i.currentProgress) || 0), 0);
      const totalChapters = publishedItems
        .filter((i) => i.progressMode === 'Chapters')
        .reduce((acc, i) => acc + (Number(i.currentProgress) || 0), 0);

      let progressText = `${formatNumber(totalPages)} p`;
      if (totalChapters > 0) {
        progressText = `${formatNumber(totalPages)} p · ${formatNumber(totalChapters)} ch`;
      }

      const rated = publishedItems.filter((i) => Number(i.rating) > 0);
      const avgRating =
        rated.length > 0
          ? (rated.reduce((acc, i) => acc + Number(i.rating), 0) / rated.length).toFixed(1)
          : '—';

      return [
        { label: 'Total Books Read', value: formatNumber(booksRead) },
        { label: 'Pages / Chapters Logged', value: progressText },
        { label: 'Average Rating', value: avgRating === '—' ? '—' : `${avgRating} ★` },
      ];
    }

    if (activeTab === 'manhwa') {
      const totalSeries = manhwaItems.length;
      const totalChaptersRead = manhwaItems.reduce(
        (acc, i) => acc + (Number(i.currentChapter) || 0),
        0
      );
      const activeOngoing = manhwaItems.filter(
        (i) => i.releaseStatus === 'Ongoing' && i.status !== 'Finished'
      ).length;

      return [
        { label: 'Total Series Tracked', value: formatNumber(totalSeries) },
        { label: 'Total Chapters Read', value: formatNumber(totalChaptersRead) },
        { label: 'Active Ongoing Series', value: formatNumber(activeOngoing) },
      ];
    }

    const totalFicsRead = fanficItems.filter((i) => i.status === 'Finished').length;
    const totalChaptersRead = fanficItems.reduce(
      (acc, i) => acc + (Number(i.currentChapter) || 0),
      0
    );
    const totalWordsConsumed = fanficItems.reduce((acc, i) => {
      const wc = Number(i.wordCount) || 0;
      if (wc <= 0) return acc;
      if (i.status === 'Finished') return acc + wc;
      const cur = Number(i.currentChapter) || 0;
      const tot = Number(i.totalChapters) || 0;
      if (cur <= 0) return acc;
      if (tot > 0) return acc + Math.round(wc * Math.min(1, cur / tot));
      return acc + wc;
    }, 0);

    return [
      { label: 'Total Fics Read', value: formatNumber(totalFicsRead) },
      { label: 'Total Chapters Read', value: formatNumber(totalChaptersRead) },
      { label: 'Word Count Consumed', value: formatNumber(totalWordsConsumed) },
    ];
  }, [activeTab, publishedItems, manhwaItems, fanficItems]);

  // ==========================================================================
  // SHELF COUNTS & FILTERED ENTRIES (STRICTLY ISOLATED)
  // ==========================================================================

  const shelfCounts = useMemo(() => {
    const counts = { All: currentItems.length };
    ws.shelves.forEach((shelf) => {
      counts[shelf] = currentItems.filter((item) => item.status === shelf).length;
    });
    return counts;
  }, [currentItems, ws.shelves]);

  const filteredItems = useMemo(() => {
    const q = currentSearch.trim().toLowerCase();
    return currentItems.filter((item) => {
      if (currentShelfFilter !== 'All' && item.status !== currentShelfFilter) {
        return false;
      }
      if (!q) return true;
      const searchableFields = [
        item.title,
        item.author,
        item.notes,
        item.format,
        item.platform,
        item.fandom,
        item.shipTag,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return searchableFields.includes(q);
    });
  }, [currentItems, currentShelfFilter, currentSearch]);

  // ==========================================================================
  // FIRESTORE / LOCAL CRUD & QUICK ACTIONS
  // ==========================================================================

  const openCreateDrawer = () => {
    setEditingItem(null);
    const defaultShelf =
      currentShelfFilter !== 'All' ? currentShelfFilter : ws.defaultShelf;
    const base = buildEmptyForm(activeTab);
    base.status = defaultShelf;
    setFormState(base);
    setFormError('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (item) => {
    setEditingItem(item);
    setFormState(buildEmptyForm(activeTab, item));
    setFormError('');
    setDrawerOpen(true);
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!formState.title.trim()) {
      setFormError('Title is required.');
      titleInputRef.current?.focus();
      return;
    }
    if (!formState.status) {
      setFormError('Status shelf is required.');
      return;
    }

    const now = new Date().toISOString();
    let normalized = {
      ...formState,
      id: editingItem ? editingItem.id : generateId(activeTab.slice(0, 3)),
      title: formState.title.trim(),
      author: formState.author.trim(),
      notes: formState.notes.trim(),
      rating: Number(formState.rating) || 0,
      updatedAt: now,
    };

    if (activeTab === 'published') {
      const totalP =
        formState.progressMode === 'Percentage'
          ? 100
          : formState.totalProgress === ''
          ? ''
          : Math.max(0, Number(formState.totalProgress) || 0);
      const curP =
        formState.currentProgress === ''
          ? 0
          : Math.max(0, Number(formState.currentProgress) || 0);
      normalized = {
        ...normalized,
        currentProgress: totalP !== '' && totalP > 0 ? Math.min(curP, totalP) : curP,
        totalProgress: totalP,
      };
    } else if (activeTab === 'manhwa') {
      const tot =
        formState.totalChapters === ''
          ? ''
          : Math.max(0, Number(formState.totalChapters) || 0);
      const cur =
        formState.currentChapter === ''
          ? 0
          : Math.max(0, Number(formState.currentChapter) || 0);
      normalized = {
        ...normalized,
        platform: formState.platform.trim(),
        currentChapter: tot !== '' && tot > 0 ? Math.min(cur, tot) : cur,
        totalChapters: tot,
      };
    } else {
      const tot =
        formState.totalChapters === ''
          ? ''
          : Math.max(0, Number(formState.totalChapters) || 0);
      const cur =
        formState.currentChapter === ''
          ? 0
          : Math.max(0, Number(formState.currentChapter) || 0);
      normalized = {
        ...normalized,
        fandom: formState.fandom.trim(),
        shipTag: formState.shipTag.trim(),
        sourceUrl: formState.sourceUrl.trim(),
        wordCount:
          formState.wordCount === '' ? '' : Math.max(0, Number(formState.wordCount) || 0),
        currentChapter: tot !== '' && tot > 0 ? Math.min(cur, tot) : cur,
        totalChapters: tot,
      };
    }

    if (user && db) {
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, 'users', user.uid, activeTab, normalized.id),
          sanitizeForFirestore(normalized)
        );
        showToast(
          editingItem
            ? `Synced update for "${normalized.title}"`
            : `Added "${normalized.title}" to ${normalized.status}`
        );
        setDrawerOpen(false);
        setEditingItem(null);
      } catch (err) {
        console.error('Firestore save error:', err);
        showToast('Failed to save to cloud. Check connection.', 'error');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    // Offline / Local mode
    if (editingItem) {
      setItemsByWorkspace(activeTab, (prev) =>
        prev.map((item) => (item.id === normalized.id ? normalized : item))
      );
      showToast(`Updated "${normalized.title}"`);
    } else {
      setItemsByWorkspace(activeTab, (prev) => [normalized, ...prev]);
      showToast(`Added "${normalized.title}" to ${normalized.status}`);
    }
    setDrawerOpen(false);
    setEditingItem(null);
  };

  const handleIncrementProgress = async (item) => {
    const now = new Date().toISOString();

    if (activeTab === 'published') {
      const cur = Number(item.currentProgress) || 0;
      const tot = Number(item.totalProgress) || 0;
      if (tot > 0 && cur >= tot) return;
      const nextVal = cur + 1;
      const updated = { ...item, currentProgress: nextVal, updatedAt: now };

      if (user && db) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'published', item.id), {
            currentProgress: nextVal,
            updatedAt: now,
          });
        } catch (err) {
          console.error('Firestore +1 error:', err);
          showToast('Failed to sync progress.', 'error');
          return;
        }
      } else {
        setPublishedItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
      }

      const unit =
        item.progressMode === 'Percentage'
          ? '%'
          : item.progressMode === 'Chapters'
          ? ' ch'
          : ' p';
      showToast(`${item.title}: ${nextVal}${unit}`);

      if (tot > 0 && nextVal === tot && item.status !== 'Finished') {
        setFinishPrompt({ workspace: 'published', item: updated });
      }
      return;
    }

    // Manhwa & Fanfic
    const cur = Number(item.currentChapter) || 0;
    const tot = Number(item.totalChapters) || 0;
    if (tot > 0 && cur >= tot) return;

    const nextCh = cur + 1;
    const updated = { ...item, currentChapter: nextCh, updatedAt: now };

    if (user && db) {
      try {
        await updateDoc(doc(db, 'users', user.uid, activeTab, item.id), {
          currentChapter: nextCh,
          updatedAt: now,
        });
      } catch (err) {
        console.error('Firestore +1 error:', err);
        showToast('Failed to sync chapter.', 'error');
        return;
      }
    } else {
      setItemsByWorkspace(activeTab, (prev) =>
        prev.map((x) => (x.id === item.id ? updated : x))
      );
    }

    showToast(`${item.title}: Chapter ${nextCh}`);

    if (tot > 0 && nextCh === tot && item.status !== 'Finished') {
      setFinishPrompt({ workspace: activeTab, item: updated });
    }
  };

  const confirmMoveToFinished = async () => {
    if (!finishPrompt) return;
    const { workspace, item } = finishPrompt;
    const today = getTodayISO();
    const finishDate = item.finishDate || today;
    const now = new Date().toISOString();

    if (user && db) {
      try {
        await updateDoc(doc(db, 'users', user.uid, workspace, item.id), {
          status: 'Finished',
          finishDate,
          updatedAt: now,
        });
      } catch (err) {
        console.error('Firestore finish update error:', err);
        showToast('Failed to update status in cloud.', 'error');
        return;
      }
    } else {
      setItemsByWorkspace(workspace, (prev) =>
        prev.map((x) =>
          x.id === item.id
            ? { ...x, status: 'Finished', finishDate, updatedAt: now }
            : x
        )
      );
    }

    showToast(`Moved "${item.title}" to Finished (${finishDate})`);
    setFinishPrompt(null);
  };

  const handleQuickRating = async (item, newRating) => {
    const ratingVal = item.rating === newRating ? 0 : newRating;
    const now = new Date().toISOString();

    if (user && db) {
      try {
        await updateDoc(doc(db, 'users', user.uid, activeTab, item.id), {
          rating: ratingVal,
          updatedAt: now,
        });
      } catch (err) {
        console.error('Firestore rating error:', err);
        showToast('Failed to save rating.', 'error');
      }
      return;
    }

    setItemsByWorkspace(activeTab, (prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, rating: ratingVal, updatedAt: now } : x))
    );
  };

  const confirmDelete = async () => {
    if (!deletePrompt) return;
    const { workspace, item } = deletePrompt;

    if (user && db) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, workspace, item.id));
      } catch (err) {
        console.error('Firestore delete error:', err);
        showToast('Failed to delete from cloud.', 'error');
        return;
      }
    } else {
      setItemsByWorkspace(workspace, (prev) => prev.filter((x) => x.id !== item.id));
    }

    showToast(`Removed "${item.title}"`, 'info');
    setDeletePrompt(null);
  };

  // Optional one-click sample loader when a signed-in user's cloud workspace is empty
  const handleLoadCloudSamples = async () => {
    if (!user || !db) return;
    try {
      const batch = writeBatch(db);
      ['published', 'manhwa', 'fanfic'].forEach((colName) => {
        SAMPLE_DATA[colName].forEach((entry) => {
          const ref = doc(db, 'users', user.uid, colName, entry.id);
          batch.set(ref, sanitizeForFirestore(entry));
        });
      });
      await batch.commit();
      showToast('Sample entries added to your cloud account');
    } catch (err) {
      console.error('Sample load error:', err);
      showToast('Failed to load sample entries.', 'error');
    }
  };

  // ==========================================================================
  // JSON EXPORT / IMPORT (SUPPORTS BOTH FIRESTORE & LOCAL MODE)
  // ==========================================================================

  const handleExportJSON = () => {
    const payload = {
      app: 'T Tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        published: publishedItems,
        manhwa: manhwaItems,
        fanfic: fanficItems,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `t-tracker-backup-${getTodayISO()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const source = parsed?.data ? parsed.data : parsed;
        if (
          !source ||
          (!Array.isArray(source.published) &&
            !Array.isArray(source.manhwa) &&
            !Array.isArray(source.fanfic))
        ) {
          showToast('Invalid T Tracker backup file.', 'error');
          return;
        }

        if (user && db) {
          // Bulk-import directly into Firestore in chunks of 450 writes
          const operations = [];
          ['published', 'manhwa', 'fanfic'].forEach((colName) => {
            if (Array.isArray(source[colName])) {
              source[colName].forEach((entry) => {
                const entryId = entry.id || generateId(colName.slice(0, 3));
                const payload = sanitizeForFirestore({
                  ...entry,
                  id: entryId,
                  updatedAt: entry.updatedAt || new Date().toISOString(),
                });
                operations.push({ colName, entryId, payload });
              });
            }
          });

          const CHUNK_SIZE = 450;
          for (let i = 0; i < operations.length; i += CHUNK_SIZE) {
            const chunk = operations.slice(i, i + CHUNK_SIZE);
            const batch = writeBatch(db);
            chunk.forEach(({ colName, entryId, payload }) => {
              batch.set(doc(db, 'users', user.uid, colName, entryId), payload);
            });
            await batch.commit();
          }
          showToast(`Imported ${operations.length} entries into Cloud Firestore`);
        } else {
          if (Array.isArray(source.published)) setPublishedItems(source.published);
          if (Array.isArray(source.manhwa)) setManhwaItems(source.manhwa);
          if (Array.isArray(source.fanfic)) setFanficItems(source.fanfic);
          showToast('All three workspaces restored locally');
        }
      } catch (err) {
        console.error('Import error:', err);
        showToast('Failed to import JSON backup.', 'error');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  // ==========================================================================
  // THEME TOKENS
  // ==========================================================================

  const theme = isDark
    ? {
        canvas: 'bg-[#09090B] text-[#FAFAFA]',
        header: 'bg-[#09090B]/85 border-[#27272A]',
        card: 'bg-[#121215] border-[#27272A] hover:bg-[#18181B]',
        surface: 'bg-[#121215] border-[#27272A]',
        recessed: 'bg-[#09090B] border-[#27272A]',
        border: 'border-[#27272A]',
        textPrimary: 'text-[#FAFAFA]',
        textMuted: 'text-[#A1A1AA]',
        input:
          'bg-[#09090B] border-[#27272A] text-[#FAFAFA] placeholder-[#71717A] focus:border-[#52525B]',
        pillIdle:
          'bg-[#121215] text-[#A1A1AA] border-[#27272A] hover:bg-[#18181B] hover:text-[#FAFAFA]',
        iconBtn:
          'text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-[#18181B] border-[#27272A]',
        drawer: 'bg-[#121215] border-l border-[#27272A]',
      }
    : {
        canvas: 'bg-[#F4F4F5] text-[#09090B]',
        header: 'bg-white/85 border-[#E4E4E7]',
        card: 'bg-white border-[#E4E4E7] hover:bg-[#FAFAFA]',
        surface: 'bg-white border-[#E4E4E7]',
        recessed: 'bg-[#F4F4F5] border-[#E4E4E7]',
        border: 'border-[#E4E4E7]',
        textPrimary: 'text-[#09090B]',
        textMuted: 'text-[#71717A]',
        input:
          'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] placeholder-[#71717A] focus:border-[#A1A1AA] focus:bg-white',
        pillIdle:
          'bg-white text-[#71717A] border-[#E4E4E7] hover:bg-[#FAFAFA] hover:text-[#09090B]',
        iconBtn:
          'text-[#71717A] hover:text-[#09090B] hover:bg-[#F4F4F5] border-[#E4E4E7]',
        drawer: 'bg-white border-l border-[#E4E4E7]',
      };

  // ==========================================================================
  // RENDER HELPERS
  // ==========================================================================

  const renderProgressModule = (item) => {
    let current = 0;
    let total = null;
    let fractionLabel = '';
    let pct = 0;
    let hasKnownTotal = false;

    if (activeTab === 'published') {
      current = Number(item.currentProgress) || 0;
      const totVal = item.totalProgress === '' ? null : Number(item.totalProgress);
      hasKnownTotal = totVal !== null && totVal > 0;
      total = hasKnownTotal ? totVal : null;
      pct = hasKnownTotal ? Math.min(100, Math.round((current / total) * 100)) : 0;

      if (item.progressMode === 'Percentage') {
        fractionLabel = `${pct}%`;
      } else {
        const unit = item.progressMode === 'Chapters' ? 'ch' : 'p';
        fractionLabel = hasKnownTotal
          ? `${formatNumber(current)} / ${formatNumber(total)} ${unit}`
          : `${formatNumber(current)} ${unit}`;
      }
    } else {
      current = Number(item.currentChapter) || 0;
      const totVal = item.totalChapters === '' ? null : Number(item.totalChapters);
      hasKnownTotal = totVal !== null && totVal > 0;
      total = hasKnownTotal ? totVal : null;
      pct = hasKnownTotal ? Math.min(100, Math.round((current / total) * 100)) : 0;
      fractionLabel = hasKnownTotal
        ? `Ch. ${formatNumber(current)} / ${formatNumber(total)}`
        : `Ch. ${formatNumber(current)} / ?`;
    }

    const atMax = hasKnownTotal && current >= total;

    return (
      <div className={`mt-3 rounded-lg border p-2.5 ${theme.recessed}`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs font-medium tabular-nums tracking-tight truncate">
              {fractionLabel}
            </span>
            {(hasKnownTotal && activeTab !== 'published') ||
            (hasKnownTotal && activeTab === 'published' && item.progressMode !== 'Percentage') ? (
              <span className={`text-[11px] tabular-nums ${theme.textMuted}`}>
                {pct}%
              </span>
            ) : null}
          </div>

          <button
            type="button"
            disabled={atMax}
            onClick={() => handleIncrementProgress(item)}
            title={atMax ? 'Reached total' : 'Increment +1'}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium tabular-nums border transition-all ${
              atMax
                ? 'opacity-40 cursor-not-allowed border-transparent'
                : isDark
                ? 'bg-[#18181B] border-[#27272A] hover:border-[#3F3F46] text-[#FAFAFA] active:scale-95'
                : 'bg-white border-[#E4E4E7] hover:border-[#D4D4D8] text-[#09090B] active:scale-95'
            }`}
          >
            <span>+1</span>
            {activeTab !== 'published' && <span className={theme.textMuted}>Ch</span>}
          </button>
        </div>

        {/* 4px Progress Bar */}
        <div
          className={`w-full h-1 rounded-full overflow-hidden ${
            isDark ? 'bg-[#27272A]' : 'bg-[#E4E4E7]'
          }`}
        >
          {hasKnownTotal ? (
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${pct}%`,
                backgroundColor: ws.accent,
              }}
            />
          ) : (
            <div
              className="h-full rounded-full transition-all duration-300 opacity-50"
              style={{
                width: current > 0 ? '35%' : '0%',
                backgroundColor: ws.accent,
              }}
            />
          )}
        </div>
      </div>
    );
  };

  const userInitial =
    (user?.displayName?.[0] || user?.email?.[0] || 'U').toUpperCase();

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${theme.canvas}`}
      style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, sans-serif' }}
    >
      {/* ==================================================================== */}
      {/* STICKY GLASSMORPHIC HEADER (56px)                                    */}
      {/* ==================================================================== */}
      <header
        className={`sticky top-0 z-30 h-14 border-b backdrop-blur-md transition-colors ${theme.header}`}
      >
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2">
          {/* Left: Logo + Sync Status */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center border font-semibold text-xs tracking-tight transition-colors"
              style={{
                backgroundColor: ws.accentBg,
                borderColor: ws.accentBorder,
                color: ws.accent,
              }}
            >
              T
            </div>
            <span className="font-semibold text-sm tracking-tight hidden sm:inline">
              T Tracker
            </span>
            {user && (
              <span
                title={syncLoading ? 'Syncing with Firestore...' : 'Real-time Firestore sync active'}
                className={`hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${
                  isDark
                    ? 'bg-[#121215] border-[#27272A] text-[#A1A1AA]'
                    : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#52525B]'
                }`}
              >
                {syncLoading ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Cloud className="w-2.5 h-2.5 text-emerald-500" />
                )}
                <span>{syncLoading ? 'Syncing' : 'Live'}</span>
              </span>
            )}
          </div>

          {/* Center: Segmented Workspace Switcher */}
          <nav
            aria-label="Reading Workspaces"
            className={`inline-flex items-center p-1 rounded-lg border ${
              isDark ? 'bg-[#121215] border-[#27272A]' : 'bg-[#F4F4F5] border-[#E4E4E7]'
            }`}
          >
            {Object.values(WORKSPACES).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    isActive
                      ? isDark
                        ? 'bg-[#18181B] text-[#FAFAFA] shadow-sm'
                        : 'bg-white text-[#09090B] shadow-sm'
                      : `${theme.textMuted} hover:opacity-90`
                  }`}
                  style={
                    isActive
                      ? {
                          boxShadow: `inset 0 0 0 1px ${tab.accentBorder}`,
                        }
                      : undefined
                  }
                >
                  <Icon
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: isActive ? tab.accent : undefined }}
                  />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="hidden sm:inline md:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Export / Import / Theme / Auth */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportJSON}
              title="Export JSON Backup"
              className={`inline-flex items-center gap-1.5 h-8 px-2 lg:px-2.5 rounded-md border text-xs font-medium transition-colors ${theme.iconBtn}`}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Export</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={user ? 'Import JSON Backup to Firestore' : 'Import JSON Backup Locally'}
              className={`inline-flex items-center gap-1.5 h-8 px-2 lg:px-2.5 rounded-md border text-xs font-medium transition-colors ${theme.iconBtn}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Import</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJSON}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle color theme"
              className={`inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors ${theme.iconBtn}`}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {/* Auth Divider */}
            <div
              className={`h-4 w-px mx-0.5 ${isDark ? 'bg-[#27272A]' : 'bg-[#E4E4E7]'}`}
            />

            {authLoading ? (
              <div
                className={`inline-flex items-center justify-center w-8 h-8 rounded-md border ${theme.surface}`}
              >
                <Loader2 className={`w-3.5 h-3.5 animate-spin ${theme.textMuted}`} />
              </div>
            ) : user ? (
              <div className="flex items-center gap-1.5">
                <div
                  title={user.displayName || user.email || 'Signed in'}
                  className={`w-8 h-8 rounded-full border overflow-hidden flex items-center justify-center text-xs font-semibold shrink-0 ${
                    isDark
                      ? 'bg-[#18181B] border-[#27272A] text-[#FAFAFA]'
                      : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B]'
                  }`}
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User avatar'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{userInitial}</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign Out"
                  className={`inline-flex items-center gap-1.5 h-8 px-2 lg:px-2.5 rounded-md border text-xs font-medium transition-colors ${theme.iconBtn}`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden lg:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                title="Sign in with Google for cross-device Firestore sync"
                className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-[#18181B] border-[#27272A] text-[#FAFAFA] hover:bg-[#27272A]'
                    : 'bg-white border-[#E4E4E7] text-[#09090B] hover:bg-[#F4F4F5]'
                }`}
              >
                <GoogleMark />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* MAIN DASHBOARD WORKSPACE                                             */}
      {/* ==================================================================== */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Offline / Local Mode Sign-In Prompt Banner */}
        {!authLoading && !user && !bannerDismissed && (
          <div
            className={`rounded-xl border px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${theme.surface}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <CloudOff className={`w-4 h-4 shrink-0 ${theme.textMuted}`} />
              <p className={`text-xs ${theme.textMuted}`}>
                <span className={`font-medium ${theme.textPrimary}`}>
                  Offline / Local Mode.
                </span>{' '}
                {isFirebaseConfigured
                  ? 'Sign in with Google to sync your reading lists in real time across your laptop and phone.'
                  : 'Add your Firebase config keys in App.jsx, then sign in with Google to enable cross-device sync.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleSignIn}
                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border text-xs font-medium transition-colors ${
                  isDark
                    ? 'bg-[#18181B] border-[#27272A] text-[#FAFAFA] hover:bg-[#27272A]'
                    : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#09090B] hover:bg-[#E4E4E7]'
                }`}
              >
                <GoogleMark />
                <span>Sign in with Google</span>
              </button>
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss banner"
                className={`p-1 rounded ${theme.textMuted} hover:opacity-80`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 3-Card KPI Strip */}
        <section aria-label="Workspace Statistics" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className={`rounded-xl border px-4 py-3.5 transition-colors ${theme.surface}`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-medium uppercase tracking-wider ${theme.textMuted}`}
                >
                  {kpi.label}
                </span>
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: ws.accent }}
                />
              </div>
              <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
                {kpi.value}
              </div>
            </div>
          ))}
        </section>

        {/* Control Toolbar */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Left: Shelf Filter Pills (+ Privacy Badge for Fanfic) */}
          <div className="flex items-center flex-wrap gap-1.5">
            {activeTab === 'fanfic' && (
              <div
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium mr-1"
                style={{
                  backgroundColor: ws.accentBg,
                  borderColor: ws.accentBorder,
                  color: ws.accent,
                }}
                title="All Fanfic logs, ratings, and notes stay strictly private to your account."
              >
                <Lock className="w-3 h-3" />
                <span>Private Workspace</span>
              </div>
            )}

            {['All', ...ws.shelves].map((shelf) => {
              const isSelected = currentShelfFilter === shelf;
              return (
                <button
                  key={shelf}
                  type="button"
                  onClick={() =>
                    setShelfFilters((prev) => ({ ...prev, [activeTab]: shelf }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-all ${
                    isSelected ? '' : theme.pillIdle
                  }`}
                  style={
                    isSelected
                      ? {
                          backgroundColor: ws.accentBg,
                          borderColor: ws.accentBorder,
                          color: isDark ? '#FAFAFA' : '#09090B',
                        }
                      : undefined
                  }
                >
                  <span>{shelf}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? '' : theme.textMuted
                    }`}
                  >
                    {shelfCounts[shelf] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Search & + New Entry */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex-1 sm:w-64">
              <Search
                className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${theme.textMuted}`}
              />
              <input
                type="text"
                value={currentSearch}
                onChange={(e) =>
                  setSearchQueries((prev) => ({
                    ...prev,
                    [activeTab]: e.target.value,
                  }))
                }
                placeholder={
                  activeTab === 'fanfic'
                    ? 'Search title, fandom, ship...'
                    : activeTab === 'manhwa'
                    ? 'Search title, artist, platform...'
                    : 'Search title, author, notes...'
                }
                className={`w-full h-8 pl-8 pr-7 rounded-md border text-xs outline-none transition-colors ${theme.input}`}
              />
              {currentSearch && (
                <button
                  type="button"
                  onClick={() =>
                    setSearchQueries((prev) => ({ ...prev, [activeTab]: '' }))
                  }
                  className={`absolute right-2 top-1/2 -translate-y-1/2 ${theme.textMuted} hover:opacity-80`}
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium transition-transform active:scale-95 shrink-0 shadow-sm"
              style={{
                backgroundColor: ws.accent,
                color: activeTab === 'fanfic' ? '#FAFAFA' : '#09090B',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Entry</span>
            </button>
          </div>
        </section>

        {/* Entry Cards Grid */}
        {user && syncLoading && currentItems.length === 0 ? (
          <div className={`rounded-xl border py-14 px-6 text-center ${theme.surface}`}>
            <Loader2 className={`w-5 h-5 animate-spin mx-auto ${theme.textMuted}`} />
            <p className={`mt-2 text-xs ${theme.textMuted}`}>
              Syncing {ws.label} from Firestore...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            className={`rounded-xl border border-dashed py-14 px-6 text-center ${theme.surface}`}
          >
            <p className="text-sm font-medium">No entries match this view</p>
            <p className={`mt-1 text-xs ${theme.textMuted}`}>
              {currentItems.length === 0
                ? `Your ${ws.label} shelf is empty. Add your first title or import a backup.`
                : 'Try switching shelves or clearing your search query.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {(currentShelfFilter !== 'All' || currentSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setShelfFilters((prev) => ({ ...prev, [activeTab]: 'All' }));
                    setSearchQueries((prev) => ({ ...prev, [activeTab]: '' }));
                  }}
                  className={`h-8 px-3 rounded-md border text-xs font-medium ${theme.pillIdle}`}
                >
                  Reset Filters
                </button>
              )}
              {user &&
                publishedItems.length === 0 &&
                manhwaItems.length === 0 &&
                fanficItems.length === 0 && (
                  <button
                    type="button"
                    onClick={handleLoadCloudSamples}
                    className={`h-8 px-3 rounded-md border text-xs font-medium ${theme.pillIdle}`}
                  >
                    Load Sample Entries
                  </button>
                )}
              <button
                type="button"
                onClick={openCreateDrawer}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium"
                style={{
                  backgroundColor: ws.accent,
                  color: activeTab === 'fanfic' ? '#FAFAFA' : '#09090B',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Entry</span>
              </button>
            </div>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <article
                key={item.id}
                className={`group rounded-xl border p-4 flex flex-col justify-between transition-colors ${theme.card}`}
              >
                <div>
                  {/* Top Row: Title + Status Pill */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-semibold tracking-tight truncate">
                          {item.title}
                        </h3>
                        {activeTab === 'fanfic' && item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Source URL"
                            className={`shrink-0 ${theme.textMuted} hover:opacity-80`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className={`text-xs truncate mt-0.5 ${theme.textMuted}`}>
                        {item.author || 'Unknown Creator'}
                      </p>
                    </div>

                    <span
                      className="shrink-0 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border"
                      style={{
                        backgroundColor: ws.accentBg,
                        borderColor: ws.accentBorder,
                        color: ws.accent,
                      }}
                    >
                      {item.status}
                    </span>
                  </div>

                  {/* Metadata Tags */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {activeTab === 'published' && (
                      <>
                        {item.format && <MetaTag isDark={isDark} label={item.format} />}
                        <MetaTag isDark={isDark} label={item.progressMode} />
                      </>
                    )}

                    {activeTab === 'manhwa' && (
                      <>
                        {item.platform && (
                          <MetaTag isDark={isDark} label={item.platform} />
                        )}
                        {item.releaseStatus && (
                          <MetaTag isDark={isDark} label={item.releaseStatus} />
                        )}
                      </>
                    )}

                    {activeTab === 'fanfic' && (
                      <>
                        {item.fandom && <MetaTag isDark={isDark} label={item.fandom} />}
                        {item.shipTag && <MetaTag isDark={isDark} label={item.shipTag} />}
                        {item.wordCount !== '' && Number(item.wordCount) > 0 && (
                          <MetaTag
                            isDark={isDark}
                            label={`${formatWordCount(item.wordCount)} words`}
                            tabular
                          />
                        )}
                        {item.completionStatus && (
                          <MetaTag isDark={isDark} label={item.completionStatus} />
                        )}
                      </>
                    )}

                    {(item.startDate || item.finishDate) && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] tabular-nums ${theme.textMuted}`}
                      >
                        <Calendar className="w-3 h-3" />
                        {item.finishDate || item.startDate}
                      </span>
                    )}
                  </div>

                  {/* Recessed Progress Module */}
                  {renderProgressModule(item)}
                </div>

                {/* Bottom Row: Stars + Note Preview + Hover Actions */}
                <div
                  className={`mt-3 pt-2.5 border-t flex items-center justify-between gap-2 ${theme.border}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {/* Interactive 1-5 Star Rating */}
                    <div
                      className="flex items-center gap-0.5 shrink-0"
                      title={
                        activeTab === 'fanfic'
                          ? 'Private Enjoyment Rating'
                          : 'Personal Rating'
                      }
                    >
                      {[1, 2, 3, 4, 5].map((star) => {
                        const filled = (Number(item.rating) || 0) >= star;
                        return (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleQuickRating(item, star)}
                            aria-label={`Rate ${star} stars`}
                            className="p-0.5 transition-transform hover:scale-110"
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              style={{
                                color: filled
                                  ? ws.accent
                                  : isDark
                                  ? '#3F3F46'
                                  : '#D4D4D8',
                                fill: filled ? ws.accent : 'transparent',
                              }}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {item.notes && (
                      <p
                        className={`text-[11px] truncate ${theme.textMuted}`}
                        title={item.notes}
                      >
                        {item.notes}
                      </p>
                    )}
                  </div>

                  {/* Hover-revealed Edit / Delete Actions (always visible on mobile) */}
                  <div className="flex items-center gap-1 shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(item)}
                      title="Edit entry"
                      aria-label={`Edit ${item.title}`}
                      className={`p-1 rounded border transition-colors ${theme.iconBtn}`}
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePrompt({ workspace: activeTab, item })}
                      title="Delete entry"
                      aria-label={`Delete ${item.title}`}
                      className={`p-1 rounded border transition-colors hover:text-red-400 ${theme.iconBtn}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>

      {/* ==================================================================== */}
      {/* RIGHT SLIDE-OVER DRAWER (420px)                                      */}
      {/* ==================================================================== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={editingItem ? 'Edit Entry' : 'New Entry'}
            className={`relative z-50 w-full sm:w-[420px] h-full flex flex-col shadow-2xl ${theme.drawer}`}
          >
            {/* Drawer Header */}
            <div
              className={`h-14 px-5 border-b flex items-center justify-between shrink-0 ${theme.border}`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: ws.accent }}
                />
                <h2 className="text-sm font-semibold tracking-tight">
                  {editingItem ? 'Edit Entry' : `New ${ws.shortLabel} Entry`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className={`p-1.5 rounded-md border ${theme.iconBtn}`}
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Form */}
            <form
              onSubmit={handleSaveEntry}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
            >
              {formError && (
                <div className="flex items-center gap-2 p-2.5 rounded-md bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Required Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider mb-1">
                    Title <span style={{ color: ws.accent }}>*</span>
                  </label>
                  <input
                    ref={titleInputRef}
                    type="text"
                    required
                    value={formState.title}
                    onChange={(e) => {
                      setFormError('');
                      setFormState((f) => ({ ...f, title: e.target.value }));
                    }}
                    placeholder="Enter title..."
                    className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider mb-1">
                    Status Shelf <span style={{ color: ws.accent }}>*</span>
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, status: e.target.value }))
                    }
                    className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                  >
                    {ws.shelves.map((shelf) => (
                      <option key={shelf} value={shelf}>
                        {shelf}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={`border-t pt-4 space-y-3 ${theme.border}`}>
                <p
                  className={`text-[11px] uppercase tracking-wider font-medium ${theme.textMuted}`}
                >
                  Optional Metadata
                </p>

                <div>
                  <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                    {activeTab === 'manhwa'
                      ? 'Author / Artist'
                      : activeTab === 'fanfic'
                      ? 'Author / Creator'
                      : 'Author'}
                  </label>
                  <input
                    type="text"
                    value={formState.author}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, author: e.target.value }))
                    }
                    placeholder="Creator name"
                    className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                  />
                </div>

                {/* Format-Specific Optional Metadata */}
                {activeTab === 'published' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                        Format
                      </label>
                      <select
                        value={formState.format}
                        onChange={(e) =>
                          setFormState((f) => ({ ...f, format: e.target.value }))
                        }
                        className={`w-full h-9 px-2.5 rounded-md border text-xs outline-none ${theme.input}`}
                      >
                        <option value="Physical">Physical</option>
                        <option value="E-book">E-book</option>
                        <option value="Audiobook">Audiobook</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                        Progress Mode
                      </label>
                      <select
                        value={formState.progressMode}
                        onChange={(e) => {
                          const mode = e.target.value;
                          setFormState((f) => ({
                            ...f,
                            progressMode: mode,
                            totalProgress: mode === 'Percentage' ? 100 : f.totalProgress,
                          }));
                        }}
                        className={`w-full h-9 px-2.5 rounded-md border text-xs outline-none ${theme.input}`}
                      >
                        <option value="Pages">Pages</option>
                        <option value="Chapters">Chapters</option>
                        <option value="Percentage">Percentage</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeTab === 'manhwa' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                        Platform / Source
                      </label>
                      <input
                        type="text"
                        value={formState.platform}
                        onChange={(e) =>
                          setFormState((f) => ({ ...f, platform: e.target.value }))
                        }
                        placeholder="Webtoon, Tapas..."
                        className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                      />
                    </div>
                    <div>
                      <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                        Release Status
                      </label>
                      <select
                        value={formState.releaseStatus}
                        onChange={(e) =>
                          setFormState((f) => ({ ...f, releaseStatus: e.target.value }))
                        }
                        className={`w-full h-9 px-2.5 rounded-md border text-xs outline-none ${theme.input}`}
                      >
                        <option value="Ongoing">Ongoing</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                  </div>
                )}

                {activeTab === 'fanfic' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                          Fandom
                        </label>
                        <input
                          type="text"
                          value={formState.fandom}
                          onChange={(e) =>
                            setFormState((f) => ({ ...f, fandom: e.target.value }))
                          }
                          placeholder="e.g. Arcane"
                          className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                          Relationship / Ship
                        </label>
                        <input
                          type="text"
                          value={formState.shipTag}
                          onChange={(e) =>
                            setFormState((f) => ({ ...f, shipTag: e.target.value }))
                          }
                          placeholder="e.g. Caitlyn/Vi"
                          className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                          Word Count
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formState.wordCount}
                          onChange={(e) =>
                            setFormState((f) => ({ ...f, wordCount: e.target.value }))
                          }
                          placeholder="e.g. 45000"
                          className={`w-full h-9 px-3 rounded-md border text-xs tabular-nums outline-none ${theme.input}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                          Completion Status
                        </label>
                        <select
                          value={formState.completionStatus}
                          onChange={(e) =>
                            setFormState((f) => ({
                              ...f,
                              completionStatus: e.target.value,
                            }))
                          }
                          className={`w-full h-9 px-2.5 rounded-md border text-xs outline-none ${theme.input}`}
                        >
                          <option value="Complete">Complete</option>
                          <option value="WIP">WIP</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                        Source URL
                      </label>
                      <input
                        type="url"
                        value={formState.sourceUrl}
                        onChange={(e) =>
                          setFormState((f) => ({ ...f, sourceUrl: e.target.value }))
                        }
                        placeholder="https://archiveofourown.org/works/..."
                        className={`w-full h-9 px-3 rounded-md border text-xs outline-none ${theme.input}`}
                      />
                    </div>
                  </>
                )}

                {/* Progress Inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                      {activeTab === 'published'
                        ? `Current (${formState.progressMode})`
                        : 'Current Chapter'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={
                        activeTab === 'published'
                          ? formState.currentProgress
                          : formState.currentChapter
                      }
                      onChange={(e) =>
                        setFormState((f) =>
                          activeTab === 'published'
                            ? { ...f, currentProgress: e.target.value }
                            : { ...f, currentChapter: e.target.value }
                        )
                      }
                      placeholder="0"
                      className={`w-full h-9 px-3 rounded-md border text-xs tabular-nums outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                      {activeTab === 'published'
                        ? `Total (${formState.progressMode})`
                        : 'Total Chapters (optional)'}
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={
                        activeTab === 'published' &&
                        formState.progressMode === 'Percentage'
                      }
                      value={
                        activeTab === 'published'
                          ? formState.progressMode === 'Percentage'
                            ? 100
                            : formState.totalProgress
                          : formState.totalChapters
                      }
                      onChange={(e) =>
                        setFormState((f) =>
                          activeTab === 'published'
                            ? { ...f, totalProgress: e.target.value }
                            : { ...f, totalChapters: e.target.value }
                        )
                      }
                      placeholder={activeTab === 'published' ? 'e.g. 320' : '?'}
                      className={`w-full h-9 px-3 rounded-md border text-xs tabular-nums outline-none ${theme.input}`}
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={formState.startDate}
                      onChange={(e) =>
                        setFormState((f) => ({ ...f, startDate: e.target.value }))
                      }
                      className={`w-full h-9 px-3 rounded-md border text-xs tabular-nums outline-none ${theme.input}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                      Finish Date
                    </label>
                    <input
                      type="date"
                      value={formState.finishDate}
                      onChange={(e) =>
                        setFormState((f) => ({ ...f, finishDate: e.target.value }))
                      }
                      className={`w-full h-9 px-3 rounded-md border text-xs tabular-nums outline-none ${theme.input}`}
                    />
                  </div>
                </div>

                {/* Rating */}
                <div>
                  <label className={`block text-xs mb-1.5 ${theme.textMuted}`}>
                    {activeTab === 'fanfic'
                      ? 'Private Enjoyment Rating (1–5)'
                      : 'Rating (1–5)'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = (Number(formState.rating) || 0) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() =>
                            setFormState((f) => ({
                              ...f,
                              rating: f.rating === star ? 0 : star,
                            }))
                          }
                          className={`p-1.5 rounded-md border transition-colors ${theme.recessed}`}
                        >
                          <Star
                            className="w-4 h-4"
                            style={{
                              color: filled
                                ? ws.accent
                                : isDark
                                ? '#3F3F46'
                                : '#D4D4D8',
                              fill: filled ? ws.accent : 'transparent',
                            }}
                          />
                        </button>
                      );
                    })}
                    {formState.rating > 0 && (
                      <button
                        type="button"
                        onClick={() => setFormState((f) => ({ ...f, rating: 0 }))}
                        className={`ml-2 text-[11px] ${theme.textMuted} hover:underline`}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className={`block text-xs mb-1 ${theme.textMuted}`}>
                    {activeTab === 'fanfic'
                      ? 'Private Notes / Favorite Quotes'
                      : 'Short Notes'}
                  </label>
                  <textarea
                    rows={3}
                    value={formState.notes}
                    onChange={(e) =>
                      setFormState((f) => ({ ...f, notes: e.target.value }))
                    }
                    placeholder={
                      activeTab === 'fanfic'
                        ? 'Private reflections, favorite lines...'
                        : 'Thoughts, impressions, reminders...'
                    }
                    className={`w-full p-3 rounded-md border text-xs outline-none resize-none ${theme.input}`}
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div
                className={`pt-4 border-t flex items-center justify-end gap-2 ${theme.border}`}
              >
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className={`h-9 px-4 rounded-md border text-xs font-medium ${theme.pillIdle}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-xs font-medium transition-transform active:scale-95 disabled:opacity-60"
                  style={{
                    backgroundColor: ws.accent,
                    color: activeTab === 'fanfic' ? '#FAFAFA' : '#09090B',
                  }}
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{editingItem ? 'Save Changes' : 'Save Entry'}</span>
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* ==================================================================== */}
      {/* FINISH PROMPT MODAL (WHEN +1 REACHES TOTAL CHAPTERS / PROGRESS)      */}
      {/* ==================================================================== */}
      {finishPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setFinishPrompt(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full max-w-sm rounded-xl border p-5 shadow-2xl ${theme.surface}`}
          >
            <div className="flex items-start gap-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
                style={{
                  backgroundColor: WORKSPACES[finishPrompt.workspace].accentBg,
                  borderColor: WORKSPACES[finishPrompt.workspace].accentBorder,
                  color: WORKSPACES[finishPrompt.workspace].accent,
                }}
              >
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold">Mark as Finished?</h3>
                <p className={`mt-1 text-xs leading-relaxed ${theme.textMuted}`}>
                  You reached the final{' '}
                  {finishPrompt.workspace === 'published' ? 'milestone' : 'chapter'} of{' '}
                  <span className={`font-medium ${theme.textPrimary}`}>
                    {finishPrompt.item.title}
                  </span>
                  . Move it to <span className="font-medium">Finished</span> and set today's
                  Finish Date ({getTodayISO()})?
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFinishPrompt(null)}
                className={`h-8 px-3 rounded-md border text-xs font-medium ${theme.pillIdle}`}
              >
                Keep Current Shelf
              </button>
              <button
                type="button"
                onClick={confirmMoveToFinished}
                className="h-8 px-3 rounded-md text-xs font-medium"
                style={{
                  backgroundColor: WORKSPACES[finishPrompt.workspace].accent,
                  color: finishPrompt.workspace === 'fanfic' ? '#FAFAFA' : '#09090B',
                }}
              >
                Move to Finished
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* DELETE CONFIRMATION MODAL                                            */}
      {/* ==================================================================== */}
      {deletePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setDeletePrompt(null)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className={`relative z-10 w-full max-w-sm rounded-xl border p-5 shadow-2xl ${theme.surface}`}
          >
            <h3 className="text-sm font-semibold">Delete Entry</h3>
            <p className={`mt-1.5 text-xs leading-relaxed ${theme.textMuted}`}>
              Remove{' '}
              <span className={`font-medium ${theme.textPrimary}`}>
                {deletePrompt.item.title}
              </span>{' '}
              from your {WORKSPACES[deletePrompt.workspace].label} tracker? This cannot be
              undone.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletePrompt(null)}
                className={`h-8 px-3 rounded-md border text-xs font-medium ${theme.pillIdle}`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="h-8 px-3 rounded-md text-xs font-medium bg-red-600 hover:bg-red-500 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* BOTTOM-RIGHT TOAST NOTIFICATIONS                                     */}
      {/* ==================================================================== */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-lg border shadow-lg text-xs font-medium transition-all ${
              isDark
                ? 'bg-[#18181B] border-[#27272A] text-[#FAFAFA]'
                : 'bg-white border-[#E4E4E7] text-[#09090B]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: ws.accent }}
              />
            )}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MetaTag({ label, isDark, tabular = false }) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] border ${
        tabular ? 'tabular-nums' : ''
      } ${
        isDark
          ? 'bg-[#18181B] border-[#27272A] text-[#A1A1AA]'
          : 'bg-[#F4F4F5] border-[#E4E4E7] text-[#52525B]'
      }`}
    >
      {label}
    </span>
  );
}

function GoogleMark() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}