/**
 * Unstuck — Learning Support Companion (V2 Guided Learning Flow)
 * Vanilla JavaScript (No frameworks, No external APIs, LocalStorage persistence)
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // CONSTANTS & TAXONOMY DATA
  // ---------------------------------------------------------------------------

  const STORAGE_KEY = 'unstuck_confusions_v3';
  const USER_NAME = 'Davin';

  const STRATEGIES_LIST = [
    'Ask a teacher or classmate.',
    'Ask AI.',
    'Review learning materials.',
    'Practice independently.',
    'Other.'
  ];

  // Q2 (Clarify Step 2): Detailed confusion sub-options
  const Q2_OPTIONS_MAP = {
    meaning: [
      "I don't understand some terms.",
      "I don't understand what this concept means.",
      "I don't understand what the material is saying."
    ],
    logic: [
      "I couldn't follow the explanation.",
      "I don't understand why this conclusion follows.",
      "I understand individual steps, but not the overall reasoning."
    ],
    connection: [
      "I can't connect this to what I already know.",
      "I can't distinguish it from similar concepts.",
      "I don't understand how different ideas relate."
    ],
    application: [
      "I understand the idea but don't know how to use it.",
      "I don't know how to start the task.",
      "I don't understand what the assignment requires."
    ],
    uncertain: [
      "I'm not sure exactly what I don't understand.",
      "I'm not sure whether my understanding is correct.",
      "I feel lost and don't know where to start."
    ]
  };

  // Q3 (Act Step 1): Detailed help preference sub-options
  const Q3_OPTIONS_MAP = {
    explain: [
      "Explain the concept in a different way.",
      "Explain an unfamiliar term.",
      "Walk through the explanation again."
    ],
    example: [
      "Give me a concrete example.",
      "Give me a real-world example.",
      "Show me a counterexample."
    ],
    connect: [
      "Compare two similar concepts.",
      "Explain how different concepts relate.",
      "Connect this topic to something I already know."
    ],
    guide: [
      "Walk me through the steps.",
      "Show me how to apply the concept.",
      "Help me figure out where to start."
    ],
    check: [
      "Check whether my understanding is correct.",
      "Give feedback on my reasoning.",
      "Confirm whether I'm approaching the task correctly."
    ]
  };

  // Epistemic emotions (Muis, Chevrier & Singh, 2018) for before/after logging
  const EMOTIONS = [
    { label: 'Curious',    emoji: '🤔', valence: 'positive' },
    { label: 'Joyful',     emoji: '😊', valence: 'positive' },
    { label: 'Surprised',  emoji: '😮', valence: 'neutral' },
    { label: 'Confused',   emoji: '😕', valence: 'negative' },
    { label: 'Frustrated', emoji: '😤', valence: 'negative' },
    { label: 'Anxious',    emoji: '😰', valence: 'negative' },
    { label: 'Bored',      emoji: '😐', valence: 'negative' }
  ];

  function getEmotionMeta(value) {
    if (!value) return null;
    const found = EMOTIONS.find(e => e.label === value);
    if (found) return found;
    return { label: value, emoji: '✎', valence: 'neutral' }; // custom
  }

  // Courses (each confusion is tagged to a course)
  const COURSE_COLORS = ['#d8d6fa', '#fbdde7', '#cbeede', '#fbeec6', '#fbdcd4', '#dbeafb', '#e8ddf7', '#d2eee8'];
  const DEFAULT_COURSES = [
    'MSTU4028 Technology and Culture',
    'MSTU4133 Cognition and Computers',
    'MSTU4504 Ethical Issues in Tech Design',
    'General'
  ];

  // Fixed colors for the known courses so each is distinct and stable
  const COURSE_COLOR_MAP = {
    'MSTU4028 Technology and Culture': '#dad8fb',        // soft lavender
    'MSTU4133 Cognition and Computers': '#fbeec2',       // soft yellow
    'MSTU4504 Ethical Issues in Tech Design': '#cbeede', // soft mint
    'General': '#fbdde7'                                 // soft pink
  };

  function courseColor(name) {
    if (!name) return '#cfcbe0';
    if (COURSE_COLOR_MAP[name]) return COURSE_COLOR_MAP[name];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return COURSE_COLORS[h % COURSE_COLORS.length];
  }

  function courseInitials(name) {
    if (!name) return '?';
    const codeMatch = name.match(/\b([A-Za-z]{2,4})\s?(\d{3,4})\b/);
    if (codeMatch) return codeMatch[2].slice(-2); // last 2 digits of the course number
    const words = name.trim().split(/\s+/);
    return (words[0][0] + (words[1] ? words[1][0] : '')).toUpperCase();
  }

  // Full course code for the badge, e.g. "MSTU4028" (no course name)
  function courseCode(name) {
    if (!name) return '';
    const m = name.match(/\b([A-Za-z]{2,4})\s?(\d{3,4})\b/);
    return m ? (m[1] + m[2]).toUpperCase() : name;
  }

  function getKnownCourses() {
    const set = new Set();
    confusions.forEach(c => { if (c.course) set.add(c.course); });
    DEFAULT_COURSES.forEach(c => set.add(c));
    return [...set];
  }

  // Date & Time formatting helpers
  function formatDateTime(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${dateStr} · ${timeStr}`;
  }

  function formatDateOnly(isoString) {
    if (!isoString) return '';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // Initial 2 Realistic Sample Cards
  function createInitialSampleCards() {
    const now = Date.now();
    const day = 86400000;
    const iso = d => new Date(now - d).toISOString();

    return [
      {
        id: 'sample-1',
        course: 'MSTU4133 Cognition and Computers',
        source: 'Slides / PPT',
        note: 'Slide 12 — Schema Theory',
        createdAt: iso(9 * day),
        updatedAt: iso(7 * day),
        lastActivityAt: iso(7 * day),
        lastActiveStage: 'reflect',
        clarify: {
          priorKnowledge: 'I understand that schemas are organized knowledge structures.',
          confusionDetails: ["I don't understand why this conclusion follows."],
          primaryConcern: null
        },
        act: {
          helpPreferences: ['Give me a concrete example.'],
          questionDraft: 'Could you give an example of how schemas help organize new concepts during learning?',
          plannedStrategies: ['Ask a teacher or classmate.', 'Review learning materials.'],
          planUpdatedAt: iso(8 * day),
          planHistory: [
            { strategies: ['Ask a teacher or classmate.', 'Review learning materials.'], timestamp: iso(8 * day) }
          ]
        },
        reflect: {
          actualStrategies: ['Ask a teacher or classmate.'],
          helpfulStrategies: ['Ask a teacher or classmate.'],
          noneHelped: false,
          timeSpent: 'Less than 30 minutes.',
          nextDecision: 'Continue practicing.',
          updatedAt: iso(7 * day)
        },
        understanding: {
          currentStatus: 'Partially Understood',
          updatedAt: iso(7 * day),
          understoodAt: null,
          history: [
            { status: 'Still Confused', timestamp: iso(8 * day) },
            { status: 'Partially Understood', timestamp: iso(7 * day) }
          ]
        },
        emotion: { before: 'Confused', beforeAt: iso(9 * day), after: 'Curious', afterAt: iso(7 * day) },
        stageAt: { capture: iso(9 * day), clarify: iso(8 * day), act: iso(8 * day), reflect: iso(7 * day) },
        stageEmotion: { clarify: 'Anxious', act: 'Curious', reflect: 'Curious' }
      },
      {
        id: 'sample-2',
        course: 'MSTU4133 Cognition and Computers',
        source: 'Reading',
        note: 'Bayesian priors vs likelihood',
        createdAt: iso(16 * day),
        updatedAt: iso(14 * day),
        lastActivityAt: iso(14 * day),
        lastActiveStage: 'reflect',
        clarify: {
          priorKnowledge: 'I know a prior is a belief before seeing data.',
          confusionDetails: ["I can't distinguish it from similar concepts."],
          primaryConcern: null
        },
        act: {
          helpPreferences: ['Compare two similar concepts.'],
          questionDraft: 'How exactly does the likelihood differ from the prior when updating a belief?',
          plannedStrategies: ['Review learning materials.', 'Practice independently.'],
          planUpdatedAt: iso(15 * day),
          planHistory: [
            { strategies: ['Review learning materials.', 'Practice independently.'], timestamp: iso(15 * day) }
          ]
        },
        reflect: {
          actualStrategies: ['Review learning materials.', 'Practice independently.'],
          helpfulStrategies: ['Practice independently.'],
          noneHelped: false,
          timeSpent: '30 minutes to 2 hours.',
          nextDecision: 'Nothing for now.',
          updatedAt: iso(14 * day)
        },
        understanding: {
          currentStatus: 'Understood',
          updatedAt: iso(14 * day),
          understoodAt: iso(14 * day),
          history: [
            { status: 'Still Confused', timestamp: iso(15 * day) },
            { status: 'Understood', timestamp: iso(14 * day) }
          ]
        },
        emotion: { before: 'Frustrated', beforeAt: iso(16 * day), after: 'Joyful', afterAt: iso(14 * day) },
        stageAt: { capture: iso(16 * day), clarify: iso(15 * day), act: iso(15 * day), reflect: iso(14 * day) },
        stageEmotion: { clarify: 'Confused', act: 'Curious', reflect: 'Joyful' }
      },
      {
        id: 'sample-3',
        course: 'MSTU4028 Technology and Culture',
        source: 'Class Discussion',
        note: 'Technological determinism vs social construction',
        createdAt: iso(5 * day),
        updatedAt: iso(2 * day),
        lastActivityAt: iso(2 * day),
        lastActiveStage: 'reflect',
        clarify: {
          priorKnowledge: 'I get that technology shapes society, but not the reverse direction.',
          confusionDetails: ["I don't understand how different ideas relate."],
          primaryConcern: null
        },
        act: {
          helpPreferences: ['Explain how different concepts relate.'],
          questionDraft: 'Is social construction the opposite of determinism, or can both be true at once?',
          plannedStrategies: ['Ask a teacher or classmate.', 'Review learning materials.'],
          planUpdatedAt: iso(4 * day),
          planHistory: [
            { strategies: ['Ask a teacher or classmate.', 'Review learning materials.'], timestamp: iso(4 * day) }
          ]
        },
        reflect: {
          actualStrategies: ['Ask a teacher or classmate.'],
          helpfulStrategies: ['Ask a teacher or classmate.'],
          noneHelped: false,
          timeSpent: 'Less than 30 minutes.',
          nextDecision: 'Nothing for now.',
          updatedAt: iso(2 * day)
        },
        understanding: {
          currentStatus: 'Understood',
          updatedAt: iso(2 * day),
          understoodAt: iso(2 * day),
          history: [
            { status: 'Partially Understood', timestamp: iso(4 * day) },
            { status: 'Understood', timestamp: iso(2 * day) }
          ]
        },
        emotion: { before: 'Anxious', beforeAt: iso(5 * day), after: 'Curious', afterAt: iso(2 * day) },
        stageAt: { capture: iso(5 * day), clarify: iso(4 * day), act: iso(4 * day), reflect: iso(2 * day) }
      },
      {
        id: 'sample-4',
        course: 'MSTU4504 Ethical Issues in Tech Design',
        source: 'Reading',
        note: 'Where persuasive design becomes a dark pattern',
        createdAt: iso(1 * day),
        updatedAt: iso(1 * day),
        lastActivityAt: iso(1 * day),
        lastActiveStage: 'clarify',
        clarify: {
          priorKnowledge: '',
          confusionDetails: ["I can't distinguish it from similar concepts.", "I'm not sure whether my understanding is correct."],
          primaryConcern: null
        },
        act: {
          helpPreferences: [],
          questionDraft: '',
          plannedStrategies: [],
          planUpdatedAt: null,
          planHistory: []
        },
        reflect: {
          actualStrategies: [],
          helpfulStrategies: [],
          noneHelped: false,
          timeSpent: '',
          nextDecision: '',
          updatedAt: null
        },
        understanding: {
          currentStatus: 'Still Confused',
          updatedAt: iso(1 * day),
          understoodAt: null,
          history: [
            { status: 'Still Confused', timestamp: iso(1 * day) }
          ]
        },
        emotion: { before: 'Frustrated', beforeAt: iso(1 * day), after: null, afterAt: null },
        stageAt: { capture: iso(1 * day), clarify: iso(1 * day) }
      }
    ];
  }

  // ---------------------------------------------------------------------------
  // STATE & DEBOUNCED AUTOSAVE MANAGER
  // ---------------------------------------------------------------------------

  let confusions = [];

  // Daily mood log (separate from per-confusion emotions)
  const MOOD_KEY = 'unstuck_mood_v1';
  let moodLog = {};
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function loadMood() {
    try { moodLog = JSON.parse(localStorage.getItem(MOOD_KEY)) || {}; }
    catch (e) { moodLog = {}; }
  }
  function saveMood() {
    try { localStorage.setItem(MOOD_KEY, JSON.stringify(moodLog)); } catch (e) {}
  }
  let currentActiveId = null;
  let currentViewName = 'home';
  let isNewCaptureSession = false;
  let pendingNewSource = '';
  let pendingEmotionBefore = '';
  let pendingCourse = '';
  let animateDashboardNext = false;

  let activeQ2Category = null;
  let activeQ3Category = null;
  let isQuestionSectionOpen = false;
  let isHintOpen = false;
  let isSampleOpen = false;
  let isRevisitInfoOpen = false;
  let isLearningHistoryOpen = false;
  let isUHistoryOpen = false;
  let cardPendingDeleteId = null;

  let pendingSaveTimer = null;
  let pendingSaveCallback = null;

  function scheduleTextSave(callback, delayMs) {
    if (pendingSaveTimer) {
      clearTimeout(pendingSaveTimer);
    }
    pendingSaveCallback = callback;
    pendingSaveTimer = setTimeout(() => {
      flushPendingSave();
    }, delayMs || 250);
  }

  function flushPendingSave() {
    if (pendingSaveTimer) {
      clearTimeout(pendingSaveTimer);
      pendingSaveTimer = null;
    }
    if (typeof pendingSaveCallback === 'function') {
      const cb = pendingSaveCallback;
      pendingSaveCallback = null;
      cb();
    }
  }

  function showSavedIndicator(stageKey) {
    const el = document.getElementById(`save-status-${stageKey}`);
    if (!el) return;
    el.textContent = '✓ Saved';
    el.classList.add('is-saved');
  }

  function clearSavedIndicators() {
    document.querySelectorAll('.autosave-indicator').forEach(el => {
      el.textContent = '';
      el.classList.remove('is-saved');
    });
  }

  // Ensure edits are flushed on browser close / tab switch
  window.addEventListener('beforeunload', flushPendingSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushPendingSave();
    }
  });

  // ---------------------------------------------------------------------------
  // STAGE COMPLETION & STATUS HELPERS (Derived strictly from saved activity)
  // ---------------------------------------------------------------------------

  function isCaptureComplete(card) {
    return Boolean(card && card.note && card.note.trim().length > 0);
  }

  function isClarifyComplete(card) {
    if (!card || !card.clarify) return false;
    return Boolean(
      (card.clarify.priorKnowledge && card.clarify.priorKnowledge.trim().length > 0) ||
      (Array.isArray(card.clarify.confusionDetails) && card.clarify.confusionDetails.length > 0)
    );
  }

  function isActComplete(card) {
    if (!card || !card.act) return false;
    return Boolean(
      (Array.isArray(card.act.helpPreferences) && card.act.helpPreferences.length > 0) ||
      (card.act.questionDraft && card.act.questionDraft.trim().length > 0) ||
      (Array.isArray(card.act.plannedStrategies) && card.act.plannedStrategies.length > 0)
    );
  }

  function isReflectComplete(card) {
    if (!card || !card.reflect) return false;
    return Boolean(
      (Array.isArray(card.reflect.actualStrategies) && card.reflect.actualStrategies.length > 0) ||
      (Array.isArray(card.reflect.helpfulStrategies) && card.reflect.helpfulStrategies.length > 0) ||
      Boolean(card.reflect.noneHelped) ||
      Boolean(card.reflect.timeSpent) ||
      Boolean(card.reflect.nextDecision)
    );
  }

  function getUnderstandingBadgeMeta(status) {
    if (status === 'Still Confused') {
      return { label: 'Still Confused', className: 'status-need-help' };
    }
    if (status === 'Partially Understood') {
      return { label: 'Partially Understood', className: 'status-partially-resolved' };
    }
    if (status === 'Understood') {
      return { label: 'Understood', className: 'status-resolved' };
    }
    return { label: 'Not Checked Yet', className: 'status-not-reviewed' };
  }

  function getStageDisplayName(stageKey) {
    const names = {
      capture: '01 Capture',
      clarify: '02 Clarify',
      act: '03 Act',
      reflect: '04 Reflect',
      understanding: 'Understanding Check',
      workspace: 'Workspace Overview'
    };
    return names[stageKey] || 'Workspace Overview';
  }

  function getContinueTarget(card) {
    if (!card) return 'workspace';
    if (!isClarifyComplete(card)) return 'clarify';
    if (!isActComplete(card)) return 'act';
    if (!isReflectComplete(card)) return 'reflect';
    if (!card.understanding || !card.understanding.currentStatus) return 'understanding';
    if (card.lastActiveStage && ['capture', 'clarify', 'act', 'reflect'].includes(card.lastActiveStage)) {
      return card.lastActiveStage;
    }
    return 'workspace';
  }

  // ---------------------------------------------------------------------------
  // STORAGE & BACKWARD-COMPATIBLE MIGRATION
  // ---------------------------------------------------------------------------

  function normalizeConfusion(c) {
    let changed = false;

    // Migrate note / quickNote
    if (typeof c.note !== 'string') {
      c.note = typeof c.quickNote === 'string' ? c.quickNote : '';
      changed = true;
    }
    if (!c.source) {
      c.source = 'General';
      changed = true;
    }
    if (!c.course) {
      c.course = 'General';
      changed = true;
    }
    if (!c.createdAt) {
      c.createdAt = new Date().toISOString();
      changed = true;
    }
    if (!c.updatedAt) {
      c.updatedAt = c.createdAt;
      changed = true;
    }
    if (!c.lastActivityAt) {
      c.lastActivityAt = c.updatedAt || c.createdAt;
      changed = true;
    }
    if (c.lastActiveStage === undefined) {
      c.lastActiveStage = null;
      changed = true;
    }

    // Migrate Clarify nested object
    if (!c.clarify || typeof c.clarify !== 'object') {
      c.clarify = {
        priorKnowledge: typeof c.q1Understanding === 'string' ? c.q1Understanding : '',
        confusionDetails: Array.isArray(c.q2StuckOptions) ? [...c.q2StuckOptions] : [],
        primaryConcern: c.q2PrimaryConcern || null
      };
      changed = true;
    } else {
      if (typeof c.clarify.priorKnowledge !== 'string') { c.clarify.priorKnowledge = ''; changed = true; }
      if (!Array.isArray(c.clarify.confusionDetails)) { c.clarify.confusionDetails = []; changed = true; }
      if (c.clarify.primaryConcern === undefined) { c.clarify.primaryConcern = null; changed = true; }
    }

    // Migrate Act nested object
    if (!c.act || typeof c.act !== 'object') {
      const legacyPlanned = [];
      if (typeof c.actDraftStrategy === 'string' && c.actDraftStrategy.trim()) {
        legacyPlanned.push(c.actDraftStrategy.trim());
      }
      c.act = {
        helpPreferences: Array.isArray(c.q3HelpPreferences) ? [...c.q3HelpPreferences] : [],
        questionDraft: typeof c.studentQuestion === 'string' ? c.studentQuestion : '',
        plannedStrategies: legacyPlanned,
        planUpdatedAt: legacyPlanned.length > 0 ? (c.updatedAt || c.createdAt) : null,
        planHistory: legacyPlanned.length > 0
          ? [{ strategies: [...legacyPlanned], timestamp: c.updatedAt || c.createdAt }]
          : []
      };
      changed = true;
    } else {
      if (!Array.isArray(c.act.helpPreferences)) { c.act.helpPreferences = []; changed = true; }
      if (typeof c.act.questionDraft !== 'string') { c.act.questionDraft = ''; changed = true; }
      if (!Array.isArray(c.act.plannedStrategies)) { c.act.plannedStrategies = []; changed = true; }
      if (c.act.planUpdatedAt === undefined) { c.act.planUpdatedAt = null; changed = true; }
      if (!Array.isArray(c.act.planHistory)) { c.act.planHistory = []; changed = true; }
    }

    // Migrate Reflect nested object (including from earlier V2 attempts if present)
    if (!c.reflect || typeof c.reflect !== 'object') {
      const actualSet = new Set();
      const helpfulSet = new Set();
      let latestReflTime = null;

      if (Array.isArray(c.attempts)) {
        c.attempts.forEach(att => {
          if (att && att.strategy) {
            actualSet.add(att.strategy);
            if (att.reflection && att.reflection.helped) {
              if (att.reflection.helped === 'Yes, I understand now.' || att.reflection.helped === 'Partially.') {
                helpfulSet.add(att.strategy);
              }
              latestReflTime = att.reflection.updatedAt || att.createdAt || latestReflTime;
            }
          }
        });
      }

      c.reflect = {
        actualStrategies: [...actualSet],
        helpfulStrategies: [...helpfulSet],
        noneHelped: false,
        timeSpent: '',
        nextDecision: '',
        updatedAt: latestReflTime
      };
      changed = true;
    } else {
      if (!Array.isArray(c.reflect.actualStrategies)) { c.reflect.actualStrategies = []; changed = true; }
      if (!Array.isArray(c.reflect.helpfulStrategies)) { c.reflect.helpfulStrategies = []; changed = true; }
      // Enforce subset rule
      const validHelpful = c.reflect.helpfulStrategies.filter(s => c.reflect.actualStrategies.includes(s));
      if (validHelpful.length !== c.reflect.helpfulStrategies.length) {
        c.reflect.helpfulStrategies = validHelpful;
        changed = true;
      }
      if (typeof c.reflect.noneHelped !== 'boolean') { c.reflect.noneHelped = false; changed = true; }
      if (typeof c.reflect.timeSpent !== 'string') { c.reflect.timeSpent = ''; changed = true; }
      if (typeof c.reflect.nextDecision !== 'string') { c.reflect.nextDecision = ''; changed = true; }
      if (c.reflect.updatedAt === undefined) { c.reflect.updatedAt = null; changed = true; }
    }

    // Migrate Understanding nested object conservatively (never invent historical dates)
    if (!c.understanding || typeof c.understanding !== 'object') {
      let mappedStatus = null;
      if (c.understandingStatus) {
        mappedStatus = c.understandingStatus;
      } else if (c.status === 'Need Help') {
        mappedStatus = 'Still Confused';
      } else if (c.status === 'Partially Resolved') {
        mappedStatus = 'Partially Understood';
      } else if (c.status === 'Resolved') {
        mappedStatus = 'Understood';
      }

      c.understanding = {
        currentStatus: mappedStatus,
        updatedAt: c.understandingUpdatedAt || c.statusUpdatedAt || null,
        understoodAt: c.understoodAt || null, // Never fabricate for legacy 'Resolved' records
        history: Array.isArray(c.understandingHistory) ? [...c.understandingHistory] : []
      };
      changed = true;
    } else {
      if (c.understanding.currentStatus === undefined) { c.understanding.currentStatus = null; changed = true; }
      if (c.understanding.updatedAt === undefined) { c.understanding.updatedAt = null; changed = true; }
      if (c.understanding.understoodAt === undefined) { c.understanding.understoodAt = null; changed = true; }
      if (!Array.isArray(c.understanding.history)) { c.understanding.history = []; changed = true; }
    }

    // Per-stage last-worked timestamps (for the per-confusion timeline)
    if (!c.stageAt || typeof c.stageAt !== 'object') {
      c.stageAt = {};
      changed = true;
    }

    // Per-stage emotions (clarify/act/reflect; capture & understanding reuse emotion.before/after)
    if (!c.stageEmotion || typeof c.stageEmotion !== 'object') {
      c.stageEmotion = {};
      changed = true;
    }

    // Migrate Emotion nested object (before/after epistemic emotion logging)
    if (!c.emotion || typeof c.emotion !== 'object') {
      c.emotion = { before: null, beforeAt: null, after: null, afterAt: null };
      changed = true;
    } else {
      if (c.emotion.before === undefined) { c.emotion.before = null; changed = true; }
      if (c.emotion.beforeAt === undefined) { c.emotion.beforeAt = null; changed = true; }
      if (c.emotion.after === undefined) { c.emotion.after = null; changed = true; }
      if (c.emotion.afterAt === undefined) { c.emotion.afterAt = null; changed = true; }
    }

    return changed;
  }

  function loadConfusions() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        confusions = Array.isArray(parsed) ? parsed : createInitialSampleCards();
      } else {
        confusions = createInitialSampleCards();
        saveConfusions();
      }
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
      confusions = createInitialSampleCards();
    }

    let modified = false;
    confusions.forEach(c => {
      if (normalizeConfusion(c)) modified = true;
    });
    if (modified) saveConfusions();
  }

  function saveConfusions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(confusions));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  function getActiveConfusion() {
    return confusions.find(c => c.id === currentActiveId) || null;
  }

  function touchCardActivity(card, stageName) {
    const nowIso = new Date().toISOString();
    card.updatedAt = nowIso;
    card.lastActivityAt = nowIso;
    if (stageName) {
      card.lastActiveStage = stageName;
      card.stageAt = card.stageAt || {};
      card.stageAt[stageName] = nowIso;
    }
    saveConfusions();
    if (stageName) {
      showSavedIndicator(stageName);
    }
  }

  // When a stage was last worked on (for the per-confusion timeline)
  function stageTime(card, key) {
    const s = card.stageAt || {};
    const fallback = card.updatedAt || card.createdAt || null;
    if (key === 'capture') return s.capture || card.createdAt || fallback;
    if (key === 'clarify') return s.clarify || (card.clarify && card.clarify.updatedAt) || fallback;
    if (key === 'act') return s.act || (card.act && card.act.planUpdatedAt) || fallback;
    if (key === 'reflect') return s.reflect || (card.reflect && card.reflect.updatedAt) || fallback;
    if (key === 'understanding') return (card.understanding && card.understanding.updatedAt) || fallback;
    return fallback;
  }

  // Per-stage emotion (capture/understanding reuse the before/after emotion; others use stageEmotion)
  function getStageEmotion(card, key) {
    if (key === 'capture') return card.emotion && card.emotion.before;
    if (key === 'understanding') return card.emotion && card.emotion.after;
    return card.stageEmotion && card.stageEmotion[key];
  }

  function setStageEmotion(card, key, value) {
    const nowIso = new Date().toISOString();
    card.emotion = card.emotion || { before: null, beforeAt: null, after: null, afterAt: null };
    if (key === 'capture') {
      card.emotion.before = value || null;
      card.emotion.beforeAt = value ? nowIso : null;
    } else if (key === 'understanding') {
      card.emotion.after = value || null;
      card.emotion.afterAt = value ? nowIso : null;
    } else {
      card.stageEmotion = card.stageEmotion || {};
      if (value) card.stageEmotion[key] = value;
      else delete card.stageEmotion[key];
    }
    card.updatedAt = nowIso;
    card.lastActivityAt = nowIso;
    saveConfusions();
  }

  // ---------------------------------------------------------------------------
  // VIEW NAVIGATION & SHARED WHY-THIS-MATTERS ACCORDION
  // ---------------------------------------------------------------------------

  const viewsMap = {
    home: document.getElementById('view-home'),
    mypage: document.getElementById('view-mypage'),
    workspace: document.getElementById('view-workspace'),
    capture: document.getElementById('view-capture'),
    clarify: document.getElementById('view-clarify'),
    act: document.getElementById('view-act'),
    reflect: document.getElementById('view-reflect'),
    understanding: document.getElementById('view-understanding'),
    revisit: document.getElementById('view-revisit')
  };

  // Sticky Save / Cancel bar shown while logging a confusion stage
  const STAGE_VIEWS = ['capture', 'clarify', 'act', 'reflect', 'understanding'];
  const stageActionbar = document.getElementById('stage-actionbar');
  const stageSaveBtn = document.getElementById('stage-save');
  const stageCancelBtn = document.getElementById('stage-cancel');
  let stageEditSnapshot = null;
  let stageEditCardId = null;

  if (stageSaveBtn) {
    stageSaveBtn.addEventListener('click', () => {
      flushPendingSave();
      const card = getActiveConfusion();
      showToast('Saved');
      showView(card ? 'workspace' : 'home');
    });
  }
  if (stageCancelBtn) {
    stageCancelBtn.addEventListener('click', () => {
      flushPendingSave(); // commits any pending text (may create a new card), which we then revert/discard
      if (stageEditSnapshot && stageEditCardId) {
        const idx = confusions.findIndex(c => c.id === stageEditCardId);
        if (idx !== -1) confusions[idx] = stageEditSnapshot;
        saveConfusions();
        const id = stageEditCardId;
        stageEditSnapshot = null;
        stageEditCardId = null;
        showView('workspace', id);
      } else {
        // Brand-new confusion with no prior state: discard it entirely
        const card = getActiveConfusion();
        if (card) {
          confusions = confusions.filter(c => c.id !== card.id);
          saveConfusions();
        }
        showView('home');
      }
    });
  }

  function collapseAllWhyThisMatters() {
    document.querySelectorAll('.js-why-toggle').forEach(btn => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      const chev = btn.querySelector('.why-matters-chevron');
      btn.setAttribute('aria-expanded', 'false');
      if (panel) panel.style.display = 'none';
      if (chev) chev.classList.remove('open');
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.js-why-toggle');
    if (!btn) return;
    const panelId = btn.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;
    const isExpanded = btn.getAttribute('aria-expanded') === 'true';
    const nextState = !isExpanded;
    btn.setAttribute('aria-expanded', nextState ? 'true' : 'false');
    panel.style.display = nextState ? 'block' : 'none';
    const chev = btn.querySelector('.why-matters-chevron');
    if (chev) chev.classList.toggle('open', nextState);
  });

  function showView(viewName, confusionId, options) {
    flushPendingSave();
    clearSavedIndicators();
    collapseAllWhyThisMatters();

    Object.values(viewsMap).forEach(v => {
      if (v) v.classList.remove('active');
    });

    if (confusionId === '__new__') {
      currentActiveId = null;
      isNewCaptureSession = true;
    } else if (confusionId !== undefined && confusionId !== null) {
      currentActiveId = confusionId;
      isNewCaptureSession = false;
    } else if (viewName !== 'capture') {
      isNewCaptureSession = false;
    }

    currentViewName = viewName;
    window.scrollTo({ top: 0, behavior: 'instant' });

    const navHome = document.getElementById('nav-home');
    const navMypage = document.getElementById('nav-mypage');
    if (navHome && navMypage) {
      navHome.classList.toggle('active', viewName === 'home');
      navMypage.classList.toggle('active', viewName === 'mypage');
    }

    // Save / Cancel bar + edit snapshot for logging stages
    if (STAGE_VIEWS.includes(viewName)) {
      const activeForBar = getActiveConfusion();
      stageEditCardId = activeForBar ? activeForBar.id : null;
      stageEditSnapshot = activeForBar ? JSON.parse(JSON.stringify(activeForBar)) : null;
      if (stageActionbar) stageActionbar.style.display = 'block';
    } else {
      stageEditSnapshot = null;
      stageEditCardId = null;
      if (stageActionbar) stageActionbar.style.display = 'none';
    }

    switch (viewName) {
      case 'workspace':
        viewsMap.workspace.classList.add('active');
        renderWorkspaceView();
        break;
      case 'capture':
        viewsMap.capture.classList.add('active');
        renderCaptureView(options);
        break;
      case 'clarify':
        viewsMap.clarify.classList.add('active');
        renderClarifyView();
        break;
      case 'act':
        viewsMap.act.classList.add('active');
        renderActView();
        break;
      case 'reflect':
        viewsMap.reflect.classList.add('active');
        renderReflectView();
        break;
      case 'understanding':
        viewsMap.understanding.classList.add('active');
        renderUnderstandingView();
        break;
      case 'revisit':
        viewsMap.revisit.classList.add('active');
        renderRevisitView();
        break;
      case 'mypage':
        currentActiveId = null;
        isNewCaptureSession = false;
        viewsMap.mypage.classList.add('active');
        renderMyPage();
        break;
      case 'home':
      default:
        currentActiveId = null;
        isNewCaptureSession = false;
        viewsMap.home.classList.add('active');
        animateDashboardNext = true;
        renderHomeCards();
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // VIEW 1: HOME — MY CONFUSIONS
  // ---------------------------------------------------------------------------

  const confusionsListEl = document.getElementById('confusions-list');
  const emptyStateEl = document.getElementById('empty-state');
  const dashboardEl = document.getElementById('home-dashboard');

  // ---------------------------------------------------------------------------
  // HOME DASHBOARD (This week / This month tracking + understanding overview)
  // ---------------------------------------------------------------------------

  function startOfWeekTs() {
    // Week starts on Monday, local time
    const now = new Date();
    const day = now.getDay(); // 0 = Sun ... 6 = Sat
    const daysSinceMonday = day === 0 ? 6 : day - 1;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceMonday).getTime();
  }

  function startOfMonthTs() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  }

  function toTs(isoString) {
    if (!isoString) return NaN;
    const t = new Date(isoString).getTime();
    return isNaN(t) ? NaN : t;
  }

  function renderDashboard() {
    if (!dashboardEl) return;

    if (confusions.length === 0) {
      dashboardEl.style.display = 'none';
      dashboardEl.innerHTML = '';
      return;
    }
    dashboardEl.style.display = 'flex';

    const doAnimate = animateDashboardNext;
    animateDashboardNext = false;

    const total = confusions.length;

    // Understanding distribution
    let understood = 0, partially = 0, confused = 0, notChecked = 0;
    confusions.forEach(c => {
      const s = c.understanding ? c.understanding.currentStatus : null;
      if (s === 'Understood') understood++;
      else if (s === 'Partially Understood') partially++;
      else if (s === 'Still Confused') confused++;
      else notChecked++;
    });

    // Time-based tracking
    const weekStart = startOfWeekTs();
    const monthStart = startOfMonthTs();
    let weekCaptured = 0, monthCaptured = 0;
    confusions.forEach(c => {
      const created = toTs(c.createdAt);
      if (!isNaN(created)) {
        if (created >= weekStart) weekCaptured++;
        if (created >= monthStart) monthCaptured++;
      }
    });

    const rate = total > 0 ? Math.round((understood / total) * 100) : 0;
    const seg = n => (total > 0 ? (n / total) * 100 : 0);

    // Weekly activity (last 8 weeks)
    const msWeek = 7 * 24 * 3600 * 1000;
    const curWeekStart = startOfWeekTs();
    const buckets = [];
    for (let i = 7; i >= 0; i--) buckets.push({ start: curWeekStart - i * msWeek, captured: 0 });
    confusions.forEach(c => {
      const cr = toTs(c.createdAt);
      if (isNaN(cr)) return;
      buckets.forEach(bk => { if (cr >= bk.start && cr < bk.start + msWeek) bk.captured++; });
    });
    const maxCap = Math.max(1, ...buckets.map(b => b.captured));
    const activityBars = buckets.map((bk, idx) => {
      const h = Math.round((bk.captured / maxCap) * 100);
      const lbl = new Date(bk.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const isNow = idx === buckets.length - 1;
      const startH = doAnimate ? 0 : h;
      const delay = doAnimate ? idx * 70 : 0;
      return `
        <div class="act-col">
          <div class="act-bar-track">
            <div class="act-bar${isNow ? ' act-bar-now' : ''}" style="height: ${startH}%; transition-delay: ${delay}ms;" data-h="${h}" title="${bk.captured} captured">
              ${bk.captured > 0 ? `<span class="act-bar-val">${bk.captured}</span>` : ''}
            </div>
          </div>
          <span class="act-lbl">${isNow ? 'Now' : escapeHtml(lbl)}</span>
        </div>`;
    }).join('');

    // By course
    const courses = {};
    confusions.forEach(c => {
      const k = c.course || 'General';
      if (!courses[k]) courses[k] = { total: 0, understood: 0 };
      courses[k].total++;
      if (c.understanding && c.understanding.currentStatus === 'Understood') courses[k].understood++;
    });
    const courseRows = Object.entries(courses)
      .sort((a, b) => b[1].total - a[1].total)
      .map(([name, st]) => {
        const pct = st.total > 0 ? Math.round((st.understood / st.total) * 100) : 0;
        const col = courseColor(name);
        return `
          <div class="course-prog">
            <div class="course-prog-top">
              <span class="course-prog-name"><span class="course-dot" style="--course-color:${col};"></span>${escapeHtml(name)}</span>
              <span class="course-prog-count">${st.understood}/${st.total} understood</span>
            </div>
            <div class="course-prog-track"><div class="course-prog-bar" style="width:${doAnimate ? 0 : pct}%; background:${col};" data-w="${pct}"></div></div>
          </div>`;
      }).join('');

    const barSegments = [
      { n: understood, cls: 'seg-understood' },
      { n: partially, cls: 'seg-partially' },
      { n: confused, cls: 'seg-confused' },
      { n: notChecked, cls: 'seg-notchecked' }
    ].filter(s => s.n > 0)
      .map(s => `<div class="dash-bar-seg ${s.cls}" style="width: ${seg(s.n).toFixed(1)}%;"></div>`)
      .join('');

    dashboardEl.innerHTML = `
      <div class="dash-top">
        <div class="dash-ring-card">
          <div class="dash-ring" style="--pct: ${doAnimate ? 0 : rate};" data-target="${rate}" role="img" aria-label="${rate} percent understood">
            <div class="dash-ring-hole">
              <span class="dash-ring-num">${rate}<small>%</small></span>
              <span class="dash-ring-label">understood</span>
            </div>
          </div>
          <div class="dash-ring-break" role="img" aria-label="Understanding breakdown">
            <div class="dash-bar">${barSegments}</div>
            <div class="dash-legend">
              <span class="dash-legend-item"><i class="dot seg-understood"></i>Understood ${understood}</span>
              <span class="dash-legend-item"><i class="dot seg-partially"></i>Partial ${partially}</span>
              <span class="dash-legend-item"><i class="dot seg-confused"></i>Confused ${confused}</span>
              <span class="dash-legend-item"><i class="dot seg-notchecked"></i>Unchecked ${notChecked}</span>
            </div>
          </div>
        </div>

        <div class="dash-kpis">
          <div class="kpi"><span class="kpi-num">${total}</span><span class="kpi-lbl">Total captured</span></div>
          <div class="kpi"><span class="kpi-num">${weekCaptured}</span><span class="kpi-lbl">This week</span></div>
          <div class="kpi"><span class="kpi-num">${monthCaptured}</span><span class="kpi-lbl">This month</span></div>
          <div class="kpi"><span class="kpi-num">${understood}</span><span class="kpi-lbl">Resolved</span></div>
        </div>
      </div>

      <div class="dash-cols">
        <div class="dash-card">
          <h3 class="dash-card-title">Activity</h3>
          <p class="dash-card-sub">Captured per week · last 8 weeks</p>
          <div class="act-chart">${activityBars}</div>
        </div>
        <div class="dash-card">
          <h3 class="dash-card-title">Progress by course</h3>
          <p class="dash-card-sub">Share understood in each course</p>
          <div class="course-prog-list">${courseRows}</div>
        </div>
      </div>
    `;

    if (doAnimate) {
      requestAnimationFrame(() => {
        const ring = dashboardEl.querySelector('.dash-ring');
        if (ring) ring.style.setProperty('--pct', ring.getAttribute('data-target') || rate);
        dashboardEl.querySelectorAll('.act-bar').forEach(bar => {
          const h = bar.getAttribute('data-h');
          if (h !== null) bar.style.height = h + '%';
        });
        dashboardEl.querySelectorAll('.course-prog-bar').forEach(bar => {
          const w = bar.getAttribute('data-w');
          if (w !== null) bar.style.width = w + '%';
        });
      });
    }
  }

  function renderProgressItem(label, done) {
    return `
      <span class="progress-stage-pill ${done ? 'done' : ''}">
        <span class="progress-stage-icon" aria-hidden="true">${done ? '✓' : ''}</span>
        <span>${escapeHtml(label)}</span>
      </span>
    `;
  }

  // ---------------------------------------------------------------------------
  // EMOTION PICKER (reusable: Capture [before] + Understanding [after])
  // ---------------------------------------------------------------------------

  function buildEmotionGrid(gridEl, selectedValue) {
    if (!gridEl) return;
    const sel = selectedValue || '';
    const isCustom = !!sel && !EMOTIONS.some(e => e.label === sel);
    const chips = EMOTIONS.map(e => `
      <button type="button" class="emotion-chip emotion-${e.valence}${e.label === sel ? ' selected' : ''}" data-emotion="${escapeHtml(e.label)}">
        <span class="emotion-emoji" aria-hidden="true">${e.emoji}</span>
        <span class="emotion-label">${escapeHtml(e.label)}</span>
      </button>
    `).join('');
    const customChip = `
      <button type="button" class="emotion-chip emotion-chip-add${isCustom ? ' selected' : ''}" data-emotion="__custom__">
        <span class="emotion-emoji" aria-hidden="true">${isCustom ? '✎' : '+'}</span>
        <span class="emotion-label">${isCustom ? escapeHtml(sel) : 'Other'}</span>
      </button>
    `;
    gridEl.innerHTML = chips + customChip;
  }

  // ---------------------------------------------------------------------------
  // MY PAGE (lifetime stats, emotion journey, activity trend, full history)
  // ---------------------------------------------------------------------------

  const mypageBody = document.getElementById('mypage-body');

  function emotionMini(em) {
    if (!em || (!em.before && !em.after)) return '';
    const parts = [];
    if (em.before) {
      const b = getEmotionMeta(em.before);
      parts.push(`<span class="emo-mini emo-${b.valence}">${b.emoji}</span>`);
    }
    if (em.before && em.after) parts.push('<span class="emo-mini-arrow">→</span>');
    if (em.after) {
      const a = getEmotionMeta(em.after);
      parts.push(`<span class="emo-mini emo-${a.valence}">${a.emoji}</span>`);
    }
    return `<span class="emo-mini-wrap" title="How you felt before → after">${parts.join('')}</span>`;
  }

  // Compact journey arc for a card: first logged feeling -> last logged feeling across all 5 stages
  function cardEmotionArc(card) {
    const order = ['capture', 'clarify', 'act', 'reflect', 'understanding'];
    const seq = order.map(k => getStageEmotion(card, k)).filter(Boolean);
    if (seq.length === 0) return '';
    const first = getEmotionMeta(seq[0]);
    const last = getEmotionMeta(seq[seq.length - 1]);
    if (seq.length === 1) {
      return `<span class="emo-mini-wrap" title="How you felt"><span class="emo-mini emo-${first.valence}">${first.emoji}</span></span>`;
    }
    return `<span class="emo-mini-wrap" title="First → latest feeling"><span class="emo-mini emo-${first.valence}">${first.emoji}</span><span class="emo-mini-arrow">→</span><span class="emo-mini emo-${last.valence}">${last.emoji}</span></span>`;
  }

  function renderMyPage() {
    if (!mypageBody) return;
    const total = confusions.length;

    if (total === 0) {
      mypageBody.innerHTML = `
        <div class="empty-state">
          <p class="empty-state-text">No confusions yet. Once you capture a few, your journey shows up here.</p>
        </div>`;
      return;
    }

    let understood = 0;
    confusions.forEach(c => { if (c.understanding && c.understanding.currentStatus === 'Understood') understood++; });
    const courseCount = new Set(confusions.map(c => c.course || 'General')).size;

    // Emotion journey
    const withBoth = confusions.filter(c => c.emotion && c.emotion.before && c.emotion.after);
    let improvedCount = 0;
    withBoth.forEach(c => {
      const b = getEmotionMeta(c.emotion.before);
      const a = getEmotionMeta(c.emotion.after);
      if (b.valence === 'negative' && a.valence !== 'negative') improvedCount++;
    });

    // Timeline, most recent first
    const sorted = [...confusions].sort((a, b) =>
      new Date(b.lastActivityAt || b.createdAt) - new Date(a.lastActivityAt || a.createdAt)
    );
    const historyRows = sorted.map(card => {
      const course = card.course || 'General';
      const col = courseColor(course);
      const statusMeta = getUnderstandingBadgeMeta(card.understanding ? card.understanding.currentStatus : null);
      const updated = card.lastActivityAt || card.updatedAt || card.createdAt;
      return `
        <button type="button" class="hist-row" data-id="${escapeHtml(card.id)}">
          <span class="course-code-badge" style="background:${col};">${escapeHtml(courseCode(course))}</span>
          <div class="hist-main">
            <div class="hist-note">${escapeHtml(card.note || '(no note)')}</div>
            <div class="hist-dates">Logged ${escapeHtml(formatDateOnly(card.createdAt))} · Updated ${escapeHtml(formatDateOnly(updated))}</div>
          </div>
          <span class="status-badge ${statusMeta.className}">${escapeHtml(statusMeta.label)}</span>
        </button>`;
    }).join('');

    const initial = (USER_NAME[0] || '?').toUpperCase();

    mypageBody.innerHTML = `
      <section class="profile-card">
        <div class="profile-avatar">${escapeHtml(initial)}</div>
        <h2 class="profile-name">${escapeHtml(USER_NAME)}</h2>
        <p class="profile-handle">@${escapeHtml(USER_NAME.toLowerCase())}</p>
        <div class="profile-stats">
          <div class="profile-stat"><span class="num">${total}</span><span class="lbl">Captured</span></div>
          <div class="profile-stat"><span class="num">${understood}</span><span class="lbl">Resolved</span></div>
          <div class="profile-stat"><span class="num">${courseCount}</span><span class="lbl">Courses</span></div>
        </div>
      </section>

      <section class="mp-panel">
        <h3 class="mp-panel-title">Emotion journey</h3>
        <p class="mp-panel-sub">${withBoth.length
          ? `${improvedCount} of ${withBoth.length} confusions moved from a hard feeling toward a better one.`
          : 'Log how you feel before and after to see your emotional shifts here.'}</p>
        ${withBoth.length ? `<div class="journey-list">${withBoth.map(c => {
          const b = getEmotionMeta(c.emotion.before);
          const a = getEmotionMeta(c.emotion.after);
          return `
            <div class="journey-row">
              <span class="journey-note">${escapeHtml(c.note || '(no note)')}</span>
              <span class="journey-shift">
                <span class="shift-chip shift-${b.valence}">${b.emoji} ${escapeHtml(b.label)}</span>
                <span class="shift-arrow" aria-hidden="true">→</span>
                <span class="shift-chip shift-${a.valence}">${a.emoji} ${escapeHtml(a.label)}</span>
              </span>
            </div>`;
        }).join('')}</div>` : ''}
      </section>

      <section class="mp-panel">
        <h3 class="mp-panel-title">History</h3>
        <p class="mp-panel-sub">All ${total} confusion${total === 1 ? '' : 's'}, newest first.</p>
        <div class="hist-list">${historyRows}</div>
      </section>
    `;

    mypageBody.querySelectorAll('.hist-row').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-id');
        if (id) showView('workspace', id);
      });
    });
  }

  // --- Home filters (course + status) ---
  // Multi-select filters: empty set = All
  const homeCourseFilter = new Set();
  const homeStatusFilter = new Set();
  const filterCoursesEl = document.getElementById('filter-courses');
  const filterStatusEl = document.getElementById('filter-status');
  const STATUS_FILTERS = [
    { key: 'Still Confused', label: 'Still confused' },
    { key: 'Partially Understood', label: 'Partial' },
    { key: 'Understood', label: 'Understood' },
    { key: '__unchecked__', label: 'Not checked' }
  ];

  function cardStatusKey(card) {
    const s = card.understanding ? card.understanding.currentStatus : null;
    return s || '__unchecked__';
  }

  function matchesFilters(card) {
    const courseOk = homeCourseFilter.size === 0 || homeCourseFilter.has(card.course || 'General');
    const statusOk = homeStatusFilter.size === 0 || homeStatusFilter.has(cardStatusKey(card));
    return courseOk && statusOk;
  }

  function renderFilters() {
    if (!filterCoursesEl || !filterStatusEl) return;
    const counts = {};
    confusions.forEach(c => { const k = c.course || 'General'; counts[k] = (counts[k] || 0) + 1; });
    const courseKeys = Object.keys(counts).sort();

    const allCourse = `<button type="button" class="filter-chip${homeCourseFilter.size === 0 ? ' active' : ''}" data-course="__all__">All <span class="filter-chip-count">${confusions.length}</span></button>`;
    const courseChips = courseKeys.map(k => {
      const dot = `<span class="course-dot" style="--course-color:${courseColor(k)};"></span>`;
      return `<button type="button" class="filter-chip${homeCourseFilter.has(k) ? ' active' : ''}" data-course="${escapeHtml(k)}">${dot}${escapeHtml(k)} <span class="filter-chip-count">${counts[k]}</span></button>`;
    }).join('');
    filterCoursesEl.innerHTML = allCourse + courseChips;

    const allStatus = `<button type="button" class="filter-chip${homeStatusFilter.size === 0 ? ' active' : ''}" data-status="__all__">All <span class="filter-chip-count">${confusions.length}</span></button>`;
    const statusChips = STATUS_FILTERS.map(sf => {
      const n = confusions.filter(c => cardStatusKey(c) === sf.key).length;
      return `<button type="button" class="filter-chip${homeStatusFilter.has(sf.key) ? ' active' : ''}" data-status="${escapeHtml(sf.key)}">${escapeHtml(sf.label)} <span class="filter-chip-count">${n}</span></button>`;
    }).join('');
    filterStatusEl.innerHTML = allStatus + statusChips;
  }

  function toggleFilter(set, key) {
    if (key === '__all__') { set.clear(); }
    else if (set.has(key)) { set.delete(key); }
    else { set.add(key); }
  }

  if (filterCoursesEl) {
    filterCoursesEl.addEventListener('click', (e) => {
      const b = e.target.closest('.filter-chip');
      if (!b) return;
      toggleFilter(homeCourseFilter, b.getAttribute('data-course'));
      renderHomeCards();
    });
  }
  if (filterStatusEl) {
    filterStatusEl.addEventListener('click', (e) => {
      const b = e.target.closest('.filter-chip');
      if (!b) return;
      toggleFilter(homeStatusFilter, b.getAttribute('data-status'));
      renderHomeCards();
    });
  }

  const HOME_PROMPTS = [
    'Ready to turn today’s confusion into a better question?',
    'Ready to get unstuck today?',
    'What made you curious in class today?',
    'Let’s make one more thing click today.',
    'Which confusion will you crack first?'
  ];
  const homeTitleEl = document.getElementById('home-title');
  const homeSubEl = document.getElementById('home-sub');

  function renderHomeHeader() {
    if (homeTitleEl) homeTitleEl.innerHTML = `Welcome back, ${escapeHtml(USER_NAME)} <span class="wave" aria-hidden="true">👋</span>`;
    if (homeSubEl) homeSubEl.textContent = HOME_PROMPTS[new Date().getDate() % HOME_PROMPTS.length];
  }

  const homeMoodEl = document.getElementById('home-mood');

  function renderMoodLog() {
    if (!homeMoodEl) return;
    const today = todayKey();
    const sel = moodLog[today] || '';

    const chips = EMOTIONS.map(e => `
      <button type="button" class="mood-chip emotion-${e.valence}${e.label === sel ? ' selected' : ''}" data-mood="${escapeHtml(e.label)}" title="${escapeHtml(e.label)}" aria-label="${escapeHtml(e.label)}">
        <span aria-hidden="true">${e.emoji}</span>
      </button>`).join('');

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const m = moodLog[k];
      const meta = m ? getEmotionMeta(m) : null;
      days.push(`
        <div class="mood-day${i === 0 ? ' today' : ''}">
          <span class="mood-day-emoji">${meta ? meta.emoji : '·'}</span>
          <span class="mood-day-lbl">${d.toLocaleDateString('en-US', { weekday: 'narrow' })}</span>
        </div>`);
    }

    homeMoodEl.innerHTML = `
      <div class="mood-head">
        <div>
          <h3 class="mood-title">How are you feeling today, ${escapeHtml(USER_NAME)}?</h3>
          <p class="mood-sub">${sel ? `Today you feel ${escapeHtml(sel.toLowerCase())}.` : 'Tap to log today’s mood.'}</p>
        </div>
        <div class="mood-week" aria-label="This week">${days.join('')}</div>
      </div>
      <div class="mood-chips">${chips}</div>
    `;
  }

  if (homeMoodEl) {
    homeMoodEl.addEventListener('click', (e) => {
      const chip = e.target.closest('.mood-chip');
      if (!chip) return;
      const mood = chip.getAttribute('data-mood');
      const today = todayKey();
      if (moodLog[today] === mood) delete moodLog[today]; // tap again to clear
      else moodLog[today] = mood;
      saveMood();
      renderMoodLog();
    });
  }

  function renderHomeCards() {
    renderHomeHeader();
    renderDashboard();
    renderFilters();
    confusionsListEl.innerHTML = '';

    if (confusions.length === 0) {
      emptyStateEl.style.display = 'block';
      confusionsListEl.style.display = 'none';
      return;
    }

    emptyStateEl.style.display = 'none';

    const filtered = confusions.filter(matchesFilters);
    if (filtered.length === 0) {
      confusionsListEl.style.display = 'block';
      confusionsListEl.innerHTML = '<div class="no-match">No confusions match this filter. Try a different course or status.</div>';
      return;
    }
    confusionsListEl.style.display = 'flex';

    filtered.forEach((card, idx) => {
      const cardEl = document.createElement('div');
      cardEl.className = 'confusion-card';
      cardEl.setAttribute('role', 'listitem');
      cardEl.tabIndex = 0;

      const course = card.course || 'General';
      const col = courseColor(course);
      const currentStatus = card.understanding ? card.understanding.currentStatus : null;
      const statusMeta = getUnderstandingBadgeMeta(currentStatus);
      const createdStr = formatDateOnly(card.createdAt);

      let questionPreviewHtml = '';
      if (card.act && card.act.questionDraft && card.act.questionDraft.trim()) {
        questionPreviewHtml = `<div class="card-q"><span aria-hidden="true">✎</span> ${escapeHtml(card.act.questionDraft)}</div>`;
      }

      cardEl.innerHTML = `
        <div class="card-top-row">
          <span class="course-code-badge" style="background:${col};">${escapeHtml(courseCode(course))}</span>
          <span class="status-badge ${statusMeta.className}">${escapeHtml(statusMeta.label)}</span>
        </div>
        <div class="card-note-text">${escapeHtml(card.note)}</div>
        ${questionPreviewHtml}
        <div class="card-foot">
          <div class="card-progress-row" aria-label="Learning stages progress">
            ${renderProgressItem('Capture', isCaptureComplete(card))}
            <span class="progress-arrow" aria-hidden="true">›</span>
            ${renderProgressItem('Clarify', isClarifyComplete(card))}
            <span class="progress-arrow" aria-hidden="true">›</span>
            ${renderProgressItem('Act', isActComplete(card))}
            <span class="progress-arrow" aria-hidden="true">›</span>
            ${renderProgressItem('Reflect', isReflectComplete(card))}
          </div>
          <div class="card-foot-right">
            ${cardEmotionArc(card)}
            <span class="card-date" title="Source and capture date">${escapeHtml(card.source || 'General')} · ${escapeHtml(createdStr)}</span>
          </div>
        </div>
      `;

      cardEl.addEventListener('click', () => showView('workspace', card.id));
      cardEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showView('workspace', card.id);
        }
      });

      confusionsListEl.appendChild(cardEl);
    });

    // Scroll-triggered reveal: cards fade up as they enter the viewport
    revealCardsInView();
  }

  function revealCardsInView() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('#confusions-list .confusion-card:not(.revealed)').forEach(c => {
      if (c.getBoundingClientRect().top < vh - 40) c.classList.add('revealed');
    });
  }

  let revealTick = false;
  window.addEventListener('scroll', () => {
    if (revealTick) return;
    revealTick = true;
    requestAnimationFrame(() => { revealCardsInView(); revealTick = false; });
  }, { passive: true });

  document.getElementById('btn-open-add').addEventListener('click', () => showView('capture', '__new__'));
  document.getElementById('btn-empty-add').addEventListener('click', () => showView('capture', '__new__'));
  document.getElementById('btn-back-from-mypage').addEventListener('click', () => showView('home'));
  document.getElementById('nav-home').addEventListener('click', () => showView('home'));
  document.getElementById('nav-mypage').addEventListener('click', () => showView('mypage'));
  document.getElementById('nav-brand').addEventListener('click', () => showView('home'));


  // ---------------------------------------------------------------------------
  // VIEW 2: INDIVIDUAL CONFUSION WORKSPACE CONTROLLER
  // ---------------------------------------------------------------------------

  const workspaceSourceBadge = document.getElementById('workspace-source-badge');
  const workspaceActivityDate = document.getElementById('workspace-activity-date');
  const workspaceTitle = document.getElementById('workspace-title');
  const workspaceUnderstandingBadge = document.getElementById('workspace-understanding-badge');
  const workspaceUnderstandingDate = document.getElementById('workspace-understanding-date');

  function renderWorkspaceView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    workspaceSourceBadge.textContent = card.source || 'General';
    workspaceTitle.textContent = card.note;
    workspaceActivityDate.textContent = card.lastActivityAt
      ? `Last activity: ${formatDateOnly(card.lastActivityAt)}`
      : '';

    const u = card.understanding || {};
    const statusMeta = getUnderstandingBadgeMeta(u.currentStatus);
    workspaceUnderstandingBadge.textContent = statusMeta.label;
    workspaceUnderstandingBadge.className = `status-badge ${statusMeta.className}`;

    if (u.currentStatus === 'Understood' && u.understoodAt) {
      workspaceUnderstandingDate.textContent = `Understood on ${formatDateOnly(u.understoodAt)}`;
    } else if (u.currentStatus && u.updatedAt) {
      workspaceUnderstandingDate.textContent = `Updated ${formatDateOnly(u.updatedAt)}`;
    } else {
      workspaceUnderstandingDate.textContent = '';
    }

    openMoodStage = null;
    renderWorkspaceTimeline(card);
    renderWorkspaceEmotion(card);
  }

  document.getElementById('btn-back-from-workspace').addEventListener('click', () => showView('home'));
  document.getElementById('btn-workspace-home').addEventListener('click', () => showView('home'));
  document.getElementById('btn-open-understanding').addEventListener('click', () => showView('understanding'));

  const workspaceTimelineEl = document.getElementById('workspace-timeline');
  let openMoodStage = null;

  function truncateText(s, n) {
    s = String(s || '').trim();
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  // Concise bullet summary of what was recorded at each journey step
  function stageSummary(card, key) {
    const out = [];
    if (key === 'capture') {
      if (card.source) out.push(`Captured from ${card.source}`);
    } else if (key === 'clarify') {
      const c = card.clarify || {};
      if (c.priorKnowledge) out.push(`Already understand: ${truncateText(c.priorKnowledge, 70)}`);
      (c.confusionDetails || []).forEach(d => d && out.push(truncateText(d, 70)));
      if (c.primaryConcern) out.push(truncateText(c.primaryConcern, 70));
    } else if (key === 'act') {
      const a = card.act || {};
      if (a.questionDraft) out.push(`Question: “${truncateText(a.questionDraft, 70)}”`);
      (a.helpPreferences || []).forEach(h => h && out.push(`Wants: ${truncateText(h, 60)}`));
      (a.plannedStrategies || []).forEach(s => s && out.push(`Plan: ${truncateText(s, 60)}`));
    } else if (key === 'reflect') {
      const r = card.reflect || {};
      if (r.timeSpent) out.push(`Time spent: ${truncateText(r.timeSpent, 60)}`);
      if (r.noneHelped) out.push('Nothing helped yet');
      (r.helpfulStrategies || []).forEach(s => s && out.push(`Helped: ${truncateText(s, 60)}`));
      if (r.nextDecision) out.push(`Next: ${truncateText(r.nextDecision, 60)}`);
    } else if (key === 'understanding') {
      const u = card.understanding || {};
      if (u.currentStatus) out.push(`Marked as ${u.currentStatus}`);
    }
    return out.slice(0, 4);
  }

  function renderWorkspaceTimeline(card) {
    if (!workspaceTimelineEl) return;
    const uStatus = card.understanding && card.understanding.currentStatus;
    const stages = [
      { key: 'capture', num: '01', label: 'Capture', sub: 'Record the confusion', done: isCaptureComplete(card) },
      { key: 'clarify', num: '02', label: 'Clarify', sub: 'Identify your gap', done: isClarifyComplete(card) },
      { key: 'act', num: '03', label: 'Act', sub: 'Prepare your question', done: isActComplete(card) },
      { key: 'reflect', num: '04', label: 'Reflect', sub: 'Evaluate and adjust', done: isReflectComplete(card) },
      { key: 'understanding', num: '05', label: 'Understanding check', sub: 'Where you stand now', done: !!uStatus }
    ];
    workspaceTimelineEl.innerHTML = stages.map(st => {
      const at = stageTime(card, st.key);
      const right = st.done
        ? `<span class="ws-tl-date">${escapeHtml(formatDateTime(at))}</span>`
        : `<span class="ws-tl-add">Add +</span>`;
      const emo = getStageEmotion(card, st.key);
      const emoMeta = emo ? getEmotionMeta(emo) : null;
      const moodBtn = `<button type="button" class="ws-tl-mood${emoMeta ? ' set' : ''}" data-moodstage="${st.key}" title="How you felt at this step">${emoMeta ? emoMeta.emoji : '<span class="ws-tl-mood-add">+</span>'}</button>`;
      const picker = openMoodStage === st.key
        ? `<div class="ws-mood-picker">${EMOTIONS.map(e => `<button type="button" class="ws-mood-opt${emo === e.label ? ' selected' : ''}" data-pick="${escapeHtml(e.label)}" title="${escapeHtml(e.label)}">${e.emoji}</button>`).join('')}${emo ? `<button type="button" class="ws-mood-opt ws-mood-clear" data-pick="">✕</button>` : ''}</div>`
        : '';
      const notes = stageSummary(card, st.key);
      const notesHtml = notes.length
        ? `<span class="ws-tl-notes">${notes.map(n => `<span class="ws-tl-note">${escapeHtml(n)}</span>`).join('')}</span>`
        : '';
      return `
        <div class="ws-tl-item${st.done ? ' done' : ''}" data-stage="${st.key}" role="button" tabindex="0">
          <span class="ws-tl-dot" aria-hidden="true">${st.done ? '✓' : ''}</span>
          <span class="ws-tl-body">
            <span class="ws-tl-top">
              <span class="ws-tl-title"><span class="ws-tl-num">${st.num}</span> ${escapeHtml(st.label)}</span>
              <span class="ws-tl-right">${moodBtn}${right}</span>
            </span>
            <span class="ws-tl-sub">${escapeHtml(st.sub)}</span>
            ${notesHtml}
            ${picker}
          </span>
        </div>`;
    }).join('');
  }

  if (workspaceTimelineEl) {
    workspaceTimelineEl.addEventListener('click', (e) => {
      const card = getActiveConfusion();
      if (!card) return;

      // pick an emotion for the open stage
      const pick = e.target.closest('.ws-mood-opt');
      if (pick) {
        const val = pick.getAttribute('data-pick');
        if (openMoodStage) setStageEmotion(card, openMoodStage, val);
        openMoodStage = null;
        renderWorkspaceTimeline(card);
        renderWorkspaceEmotion(card);
        return;
      }

      // toggle the mood picker for a stage
      const moodBtn = e.target.closest('.ws-tl-mood');
      if (moodBtn) {
        const stage = moodBtn.getAttribute('data-moodstage');
        openMoodStage = (openMoodStage === stage) ? null : stage;
        renderWorkspaceTimeline(card);
        return;
      }

      // otherwise navigate to the stage
      const item = e.target.closest('.ws-tl-item');
      if (item) showView(item.getAttribute('data-stage'));
    });
  }

  const workspaceEmotionEl = document.getElementById('workspace-emotion');

  function renderWorkspaceEmotion(card) {
    if (!workspaceEmotionEl) return;
    const order = [['capture', 'Capture'], ['clarify', 'Clarify'], ['act', 'Act'], ['reflect', 'Reflect'], ['understanding', 'Check']];
    const anySet = order.some(([k]) => getStageEmotion(card, k));
    const slots = order.map(([k, lbl]) => {
      const m = getStageEmotion(card, k);
      const meta = m ? getEmotionMeta(m) : null;
      return `<span class="ws-emo-slot${meta ? ' set' : ''}" title="${escapeHtml(lbl)}${m ? ': ' + escapeHtml(m) : ''}"><span class="ws-emo-face">${meta ? meta.emoji : '·'}</span><span class="ws-emo-lbl">${escapeHtml(lbl)}</span></span>`;
    }).join('');
    workspaceEmotionEl.innerHTML = `
      <span class="ws-emotion-caption">${anySet ? 'Feelings across your journey' : 'Log how you felt at each step (tap a step below)'}</span>
      <span class="ws-emo-slots">${slots}</span>`;
  }

  // ---------------------------------------------------------------------------
  // VIEW 3: STAGE 01 — CAPTURE CONTROLLER (Unified New & Edit + Autosave)
  // ---------------------------------------------------------------------------

  const captureCategoryPills = document.getElementById('capture-category-pills');
  const captureInputNote = document.getElementById('capture-input-note');
  const captureCapturedTime = document.getElementById('capture-captured-time');
  const btnBackTopCapture = document.getElementById('btn-back-top-capture');
  const btnCaptureBack = document.getElementById('btn-capture-back');
  const captureEmotionGrid = document.getElementById('capture-emotion-grid');
  const captureEmotionCustomRow = document.getElementById('capture-emotion-custom-row');
  const captureEmotionCustomInput = document.getElementById('capture-emotion-custom');
  const btnCaptureEmotionCustomSave = document.getElementById('btn-capture-emotion-custom-save');

  function getCaptureEmotionValue() {
    const card = getActiveConfusion();
    return card ? (card.emotion && card.emotion.before) : pendingEmotionBefore;
  }

  function setCaptureEmotion(value) {
    const card = getActiveConfusion();
    if (card) {
      card.emotion = card.emotion || { before: null, beforeAt: null, after: null, afterAt: null };
      card.emotion.before = value || null;
      if (value && !card.emotion.beforeAt) card.emotion.beforeAt = new Date().toISOString();
      touchCardActivity(card, 'capture');
      showSavedIndicator('capture');
    } else {
      pendingEmotionBefore = value || '';
    }
    buildEmotionGrid(captureEmotionGrid, value);
  }

  if (captureEmotionGrid) {
    captureEmotionGrid.addEventListener('click', (e) => {
      const chip = e.target.closest('.emotion-chip');
      if (!chip) return;
      const val = chip.getAttribute('data-emotion');
      if (val === '__custom__') {
        captureEmotionCustomRow.style.display = 'flex';
        captureEmotionCustomInput.focus();
        return;
      }
      captureEmotionCustomRow.style.display = 'none';
      setCaptureEmotion(val);
    });
  }

  function saveCaptureCustomEmotion() {
    const txt = captureEmotionCustomInput.value.trim();
    if (!txt) return;
    setCaptureEmotion(txt);
    captureEmotionCustomRow.style.display = 'none';
    captureEmotionCustomInput.value = '';
  }

  if (btnCaptureEmotionCustomSave) {
    btnCaptureEmotionCustomSave.addEventListener('click', saveCaptureCustomEmotion);
    captureEmotionCustomInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveCaptureCustomEmotion(); }
    });
  }

  // --- Course selection (Capture) ---
  const captureCourseGrid = document.getElementById('capture-course-grid');
  const captureCourseCustomRow = document.getElementById('capture-course-custom-row');
  const captureCourseCustomInput = document.getElementById('capture-course-custom');
  const btnCaptureCourseSave = document.getElementById('btn-capture-course-save');

  function getCaptureCourseValue() {
    const card = getActiveConfusion();
    return card ? card.course : pendingCourse;
  }

  function buildCourseGrid(selected) {
    if (!captureCourseGrid) return;
    const sel = selected || '';
    const courses = getKnownCourses();
    if (sel && !courses.includes(sel)) courses.push(sel); // show a just-added new course
    const chips = courses.map(name => `
      <button type="button" class="course-chip${name === sel ? ' selected' : ''}" data-course="${escapeHtml(name)}" style="--course-color: ${courseColor(name)};">
        <span class="course-dot" aria-hidden="true"></span>${escapeHtml(name)}
      </button>`).join('');
    const addChip = `<button type="button" class="course-chip course-chip-add" data-course="__new__"><span aria-hidden="true">+</span> New course</button>`;
    captureCourseGrid.innerHTML = chips + addChip;
  }

  function setCaptureCourse(name) {
    const card = getActiveConfusion();
    if (card) {
      card.course = name || 'General';
      touchCardActivity(card, 'capture');
      showSavedIndicator('capture');
    } else {
      pendingCourse = name || '';
    }
    buildCourseGrid(name);
  }

  if (captureCourseGrid) {
    captureCourseGrid.addEventListener('click', (e) => {
      const chip = e.target.closest('.course-chip');
      if (!chip) return;
      const val = chip.getAttribute('data-course');
      if (val === '__new__') {
        captureCourseCustomRow.style.display = 'flex';
        captureCourseCustomInput.focus();
        return;
      }
      captureCourseCustomRow.style.display = 'none';
      setCaptureCourse(val);
    });
    const saveCustomCourse = () => {
      const txt = captureCourseCustomInput.value.trim();
      if (!txt) return;
      setCaptureCourse(txt);
      captureCourseCustomRow.style.display = 'none';
      captureCourseCustomInput.value = '';
    };
    btnCaptureCourseSave.addEventListener('click', saveCustomCourse);
    captureCourseCustomInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveCustomCourse(); }
    });
  }

  function updateCaptureBackLabels() {
    if (!currentActiveId && isNewCaptureSession) {
      btnBackTopCapture.textContent = '← Back to My Confusions';
      btnCaptureBack.textContent = 'Back to My Confusions';
    } else {
      btnBackTopCapture.textContent = '← Back to Overview';
      btnCaptureBack.textContent = 'Back to Overview';
    }
  }

  function renderCaptureView() {
    const card = getActiveConfusion();
    pendingNewSource = '';
    if (!card) { pendingEmotionBefore = ''; pendingCourse = ''; }

    if (card) {
      const selectedCat = card.source === 'General' ? '' : (card.source || '');
      captureCategoryPills.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.getAttribute('data-category') === selectedCat);
      });
      captureInputNote.value = card.note || '';
      if (card.createdAt) {
        captureCapturedTime.style.display = 'block';
        captureCapturedTime.textContent = `Captured: ${formatDateTime(card.createdAt)}`;
      } else {
        captureCapturedTime.style.display = 'none';
      }
    } else {
      // Brand new confusion
      captureCategoryPills.querySelectorAll('.category-btn').forEach(btn => btn.classList.remove('selected'));
      captureInputNote.value = '';
      captureCapturedTime.style.display = 'none';
      captureInputNote.focus();
    }

    if (captureEmotionCustomRow) captureEmotionCustomRow.style.display = 'none';
    buildEmotionGrid(captureEmotionGrid, getCaptureEmotionValue());
    if (captureCourseCustomRow) captureCourseCustomRow.style.display = 'none';
    buildCourseGrid(getCaptureCourseValue());

    updateCaptureBackLabels();
  }

  function createNewConfusionFromCapture(noteText) {
    const nowIso = new Date().toISOString();
    const newId = 'c_' + Date.now();
    const newCard = {
      id: newId,
      course: pendingCourse || 'General',
      source: pendingNewSource || 'General',
      note: noteText,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastActivityAt: nowIso,
      lastActiveStage: 'capture',
      clarify: {
        priorKnowledge: '',
        confusionDetails: [],
        primaryConcern: null
      },
      act: {
        helpPreferences: [],
        questionDraft: '',
        plannedStrategies: [],
        planUpdatedAt: null,
        planHistory: []
      },
      reflect: {
        actualStrategies: [],
        helpfulStrategies: [],
        noneHelped: false,
        timeSpent: '',
        nextDecision: '',
        updatedAt: null
      },
      understanding: {
        currentStatus: null,
        updatedAt: null,
        understoodAt: null,
        history: []
      },
      emotion: {
        before: pendingEmotionBefore || null,
        beforeAt: pendingEmotionBefore ? nowIso : null,
        after: null,
        afterAt: null
      }
    };

    confusions.unshift(newCard);
    currentActiveId = newId;
    isNewCaptureSession = false;
    pendingEmotionBefore = '';
    pendingCourse = '';
    saveConfusions();
    showSavedIndicator('capture');
    updateCaptureBackLabels();
    captureCapturedTime.style.display = 'block';
    captureCapturedTime.textContent = `Captured: ${formatDateTime(nowIso)}`;
  }

  captureCategoryPills.addEventListener('click', (e) => {
    const btn = e.target.closest('.category-btn');
    if (!btn) return;
    const cat = btn.getAttribute('data-category');
    const card = getActiveConfusion();

    if (card) {
      const nextSource = card.source === cat ? 'General' : cat;
      card.source = nextSource;
      captureCategoryPills.querySelectorAll('.category-btn').forEach(b => {
        b.classList.toggle('selected', b.getAttribute('data-category') === (nextSource === 'General' ? '' : nextSource));
      });
      touchCardActivity(card, 'capture');
    } else {
      pendingNewSource = pendingNewSource === cat ? '' : cat;
      captureCategoryPills.querySelectorAll('.category-btn').forEach(b => {
        b.classList.toggle('selected', b.getAttribute('data-category') === pendingNewSource);
      });
    }
  });

  function persistCaptureNoteNow() {
    const trimmed = captureInputNote.value.trim();
    if (!trimmed) return;
    const card = getActiveConfusion();
    if (card) {
      if (card.note !== trimmed) {
        card.note = trimmed;
        touchCardActivity(card, 'capture');
      }
    } else {
      createNewConfusionFromCapture(trimmed);
    }
  }

  captureInputNote.addEventListener('input', () => {
    scheduleTextSave(persistCaptureNoteNow, 250);
  });

  function handleCaptureBack() {
    flushPendingSave();
    const card = getActiveConfusion();
    if (card) {
      showView('workspace');
    } else {
      showView('home');
    }
  }

  btnBackTopCapture.addEventListener('click', handleCaptureBack);
  btnCaptureBack.addEventListener('click', handleCaptureBack);

  document.getElementById('btn-capture-next').addEventListener('click', () => {
    flushPendingSave();
    const trimmed = captureInputNote.value.trim();
    if (!trimmed) {
      captureInputNote.focus();
      showToast('Please enter a short confusion note first.');
      return;
    }
    if (!getActiveConfusion()) {
      createNewConfusionFromCapture(trimmed);
    }
    showView('clarify');
  });

  // ---------------------------------------------------------------------------
  // VIEW 4: STAGE 02 — CLARIFY CONTROLLER (2 Guided Steps)
  // ---------------------------------------------------------------------------

  const clarifySourceBadgeEl = document.getElementById('clarify-source-badge');
  const clarifyOriginalNoteEl = document.getElementById('clarify-original-note');
  const clarifyDatetimeBadgeEl = document.getElementById('clarify-datetime-badge');

  const q1TextareaEl = document.getElementById('q1-textarea');
  const q2KeywordsContainer = document.getElementById('q2-keywords');
  const q2SubOptionsBox = document.getElementById('q2-sub-options-box');
  const q2SelectedTagsContainer = document.getElementById('q2-selected-tags');
  const q2PrimaryConcernBox = document.getElementById('q2-primary-concern-box');
  const q2PrimaryConcernOptions = document.getElementById('q2-primary-concern-options');

  function renderClarifyView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    activeQ2Category = null;
    clarifySourceBadgeEl.textContent = card.source || 'General';
    clarifyOriginalNoteEl.textContent = card.note;
    clarifyDatetimeBadgeEl.textContent = card.createdAt ? `Captured: ${formatDateTime(card.createdAt)}` : '';

    q1TextareaEl.value = (card.clarify && card.clarify.priorKnowledge) || '';

    renderQ2Keywords();
    renderQ2SubOptions();
    renderQ2SelectedTags();
    renderQ2PrimaryConcern();
  }

  q1TextareaEl.addEventListener('input', () => {
    scheduleTextSave(() => {
      const card = getActiveConfusion();
      if (!card) return;
      card.clarify.priorKnowledge = q1TextareaEl.value;
      touchCardActivity(card, 'clarify');
    }, 250);
  });

  function renderQ2Keywords() {
    q2KeywordsContainer.querySelectorAll('.keyword-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-q2-cat') === activeQ2Category);
    });
  }

  q2KeywordsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.keyword-btn');
    if (!btn) return;
    const cat = btn.getAttribute('data-q2-cat');
    activeQ2Category = activeQ2Category === cat ? null : cat;
    renderQ2Keywords();
    renderQ2SubOptions();
  });

  function renderQ2SubOptions() {
    if (!activeQ2Category || !Q2_OPTIONS_MAP[activeQ2Category]) {
      q2SubOptionsBox.style.display = 'none';
      q2SubOptionsBox.innerHTML = '';
      return;
    }

    q2SubOptionsBox.style.display = 'flex';
    q2SubOptionsBox.innerHTML = '';

    const card = getActiveConfusion();
    const selectedList = card ? (card.clarify.confusionDetails || []) : [];

    Q2_OPTIONS_MAP[activeQ2Category].forEach(optText => {
      const isSelected = selectedList.includes(optText);
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'sub-option-btn' + (isSelected ? ' selected' : '');
      optBtn.textContent = optText;
      optBtn.addEventListener('click', () => handleQ2OptionToggle(optText));
      q2SubOptionsBox.appendChild(optBtn);
    });
  }

  function handleQ2OptionToggle(optText) {
    const card = getActiveConfusion();
    if (!card) return;

    let list = Array.isArray(card.clarify.confusionDetails) ? [...card.clarify.confusionDetails] : [];
    if (list.includes(optText)) {
      list = list.filter(item => item !== optText);
    } else {
      if (list.length >= 2) {
        showToast('You can select up to 2 options. Tap a selected one to replace it.');
        return;
      }
      list.push(optText);
    }

    let primary = card.clarify.primaryConcern;
    if (!list.includes(primary)) primary = null;

    card.clarify.confusionDetails = list;
    card.clarify.primaryConcern = primary;
    touchCardActivity(card, 'clarify');

    renderQ2SubOptions();
    renderQ2SelectedTags();
    renderQ2PrimaryConcern();
  }

  function renderQ2SelectedTags() {
    const card = getActiveConfusion();
    const list = card ? (card.clarify.confusionDetails || []) : [];
    q2SelectedTagsContainer.innerHTML = '';

    list.forEach(optText => {
      const tag = document.createElement('span');
      tag.className = 'selected-tag';
      tag.innerHTML = `
        <span>${escapeHtml(optText)}</span>
        <button type="button" class="remove-tag-btn" aria-label="Remove tag">&times;</button>
      `;
      tag.querySelector('.remove-tag-btn').addEventListener('click', () => handleQ2OptionToggle(optText));
      q2SelectedTagsContainer.appendChild(tag);
    });
  }

  function renderQ2PrimaryConcern() {
    const card = getActiveConfusion();
    const list = card ? (card.clarify.confusionDetails || []) : [];

    if (list.length === 2) {
      q2PrimaryConcernBox.style.display = 'block';
      q2PrimaryConcernOptions.innerHTML = '';
      list.forEach((optText) => {
        const isChecked = card.clarify.primaryConcern === optText;
        const label = document.createElement('label');
        label.className = 'radio-row';
        label.innerHTML = `
          <input type="radio" name="q2_primary_radio" value="${escapeHtml(optText)}" ${isChecked ? 'checked' : ''} />
          <span>${escapeHtml(optText)}</span>
        `;
        label.querySelector('input').addEventListener('change', () => {
          card.clarify.primaryConcern = optText;
          touchCardActivity(card, 'clarify');
        });
        q2PrimaryConcernOptions.appendChild(label);
      });
    } else {
      q2PrimaryConcernBox.style.display = 'none';
      q2PrimaryConcernOptions.innerHTML = '';
    }
  }

  document.getElementById('btn-back-top-clarify').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-clarify-back').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-clarify-next').addEventListener('click', () => showView('act'));

  // ---------------------------------------------------------------------------
  // VIEW 5: STAGE 03 — ACT CONTROLLER (Help Pref + Prepare Question + Plan)
  // ---------------------------------------------------------------------------

  const actSourceBadge = document.getElementById('act-source-badge');
  const actOriginalNote = document.getElementById('act-original-note');

  const q3KeywordsContainer = document.getElementById('q3-keywords');
  const q3SubOptionsBox = document.getElementById('q3-sub-options-box');
  const q3SelectedTagsContainer = document.getElementById('q3-selected-tags');

  const btnToggleQuestionSection = document.getElementById('btn-toggle-question-section');
  const questionSectionChevron = document.getElementById('question-section-chevron');
  const questionSectionBody = document.getElementById('question-section-body');
  const questionSavedIndicator = document.getElementById('question-saved-indicator');
  const studentQuestionTextarea = document.getElementById('student-question-textarea');

  const btnToggleHint = document.getElementById('btn-toggle-hint');
  const hintContainer = document.getElementById('hint-container');
  const hintSectionsList = document.getElementById('hint-sections-list');

  const btnToggleSample = document.getElementById('btn-toggle-sample');
  const sampleQuestionContainer = document.getElementById('sample-question-container');
  const sampleQuestionText = document.getElementById('sample-question-text');
  const btnCopySample = document.getElementById('btn-copy-sample');

  const actPlannedOptions = document.getElementById('act-planned-options');
  const actPlanUpdatedNote = document.getElementById('act-plan-updated-note');
  const recommendationsContent = document.getElementById('recommendations-content');

  function renderActView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    activeQ3Category = null;
    isQuestionSectionOpen = false;
    isHintOpen = false;
    isSampleOpen = false;

    actSourceBadge.textContent = card.source || 'General';
    actOriginalNote.textContent = card.note;

    renderQ3Keywords();
    renderQ3SubOptions();
    renderQ3SelectedTags();

    updateQuestionSectionCollapse();
    studentQuestionTextarea.value = (card.act && card.act.questionDraft) || '';
    updateQuestionSavedBadge();
    hintContainer.style.display = 'none';
    sampleQuestionContainer.style.display = 'none';

    renderPlannedStrategies(card);
    renderSubtleRecommendations(card);
  }

  // --- Act Step 1: Help Preferences ---
  function renderQ3Keywords() {
    q3KeywordsContainer.querySelectorAll('.keyword-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-q3-cat') === activeQ3Category);
    });
  }

  q3KeywordsContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.keyword-btn');
    if (!btn) return;
    const cat = btn.getAttribute('data-q3-cat');
    activeQ3Category = activeQ3Category === cat ? null : cat;
    renderQ3Keywords();
    renderQ3SubOptions();
  });

  function renderQ3SubOptions() {
    if (!activeQ3Category || !Q3_OPTIONS_MAP[activeQ3Category]) {
      q3SubOptionsBox.style.display = 'none';
      q3SubOptionsBox.innerHTML = '';
      return;
    }

    q3SubOptionsBox.style.display = 'flex';
    q3SubOptionsBox.innerHTML = '';

    const card = getActiveConfusion();
    const currentList = card ? (card.act.helpPreferences || []) : [];

    Q3_OPTIONS_MAP[activeQ3Category].forEach(optText => {
      const isSelected = currentList.includes(optText);
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'sub-option-btn' + (isSelected ? ' selected' : '');
      optBtn.textContent = optText;
      optBtn.addEventListener('click', () => handleQ3OptionToggle(optText));
      q3SubOptionsBox.appendChild(optBtn);
    });
  }

  function handleQ3OptionToggle(optText) {
    const card = getActiveConfusion();
    if (!card) return;

    let list = Array.isArray(card.act.helpPreferences) ? [...card.act.helpPreferences] : [];
    if (list.includes(optText)) {
      list = list.filter(item => item !== optText);
    } else {
      if (list.length >= 2) {
        showToast('You can select up to 2 help preferences. Tap a selected one to replace it.');
        return;
      }
      list.push(optText);
    }

    card.act.helpPreferences = list;
    touchCardActivity(card, 'act');

    renderQ3SubOptions();
    renderQ3SelectedTags();
    renderSubtleRecommendations(card);
    if (isHintOpen) renderHints();
  }

  function renderQ3SelectedTags() {
    const card = getActiveConfusion();
    const list = card ? (card.act.helpPreferences || []) : [];
    q3SelectedTagsContainer.innerHTML = '';

    list.forEach(optText => {
      const tag = document.createElement('span');
      tag.className = 'selected-tag';
      tag.innerHTML = `
        <span>${escapeHtml(optText)}</span>
        <button type="button" class="remove-tag-btn" aria-label="Remove tag">&times;</button>
      `;
      tag.querySelector('.remove-tag-btn').addEventListener('click', () => handleQ3OptionToggle(optText));
      q3SelectedTagsContainer.appendChild(tag);
    });
  }

  // --- Act Step 2: Prepare Your Question (Collapsed by default, autosaving) ---
  function updateQuestionSectionCollapse() {
    const actionBadge = document.querySelector('.collapsible-arrow-badge');
    if (isQuestionSectionOpen) {
      questionSectionBody.style.display = 'block';
      questionSectionChevron.classList.add('open');
      btnToggleQuestionSection.setAttribute('aria-expanded', 'true');
      if (actionBadge) actionBadge.textContent = 'Close ▴';
    } else {
      questionSectionBody.style.display = 'none';
      questionSectionChevron.classList.remove('open');
      btnToggleQuestionSection.setAttribute('aria-expanded', 'false');
      if (actionBadge) actionBadge.textContent = 'Open ▾';
    }
  }

  function updateQuestionSavedBadge() {
    const card = getActiveConfusion();
    const hasQuestion = card && card.act && card.act.questionDraft && card.act.questionDraft.trim().length > 0;
    questionSavedIndicator.style.display = hasQuestion ? 'inline-block' : 'none';
  }

  btnToggleQuestionSection.addEventListener('click', () => {
    isQuestionSectionOpen = !isQuestionSectionOpen;
    updateQuestionSectionCollapse();
  });

  studentQuestionTextarea.addEventListener('input', () => {
    scheduleTextSave(() => {
      const card = getActiveConfusion();
      if (!card) return;
      card.act.questionDraft = studentQuestionTextarea.value;
      touchCardActivity(card, 'act');
      updateQuestionSavedBadge();
    }, 250);
  });

  btnToggleHint.addEventListener('click', () => {
    isHintOpen = !isHintOpen;
    if (isHintOpen) {
      hintContainer.style.display = 'block';
      renderHints();
    } else {
      hintContainer.style.display = 'none';
    }
  });

  function renderHints() {
    const card = getActiveConfusion();
    if (!card) return;

    hintSectionsList.innerHTML = '';
    let hasAnyResponse = false;

    if (card.clarify && card.clarify.priorKnowledge && card.clarify.priorKnowledge.trim()) {
      hasAnyResponse = true;
      const block = document.createElement('div');
      block.className = 'hint-block';
      block.innerHTML = `
        <span class="hint-block-label">&bull; What I know</span>
        <p class="hint-block-content">${escapeHtml(card.clarify.priorKnowledge.trim())}</p>
      `;
      hintSectionsList.appendChild(block);
    }

    if (card.clarify && card.clarify.confusionDetails && card.clarify.confusionDetails.length > 0) {
      hasAnyResponse = true;
      const block = document.createElement('div');
      block.className = 'hint-block';
      const itemsHtml = card.clarify.confusionDetails.map(opt => `<div>${escapeHtml(opt)}</div>`).join('');
      block.innerHTML = `
        <span class="hint-block-label">&bull; Where I'm stuck</span>
        <div class="hint-block-content">${itemsHtml}</div>
      `;
      hintSectionsList.appendChild(block);
    }

    if (card.act && card.act.helpPreferences && card.act.helpPreferences.length > 0) {
      hasAnyResponse = true;
      const block = document.createElement('div');
      block.className = 'hint-block';
      const itemsHtml = card.act.helpPreferences.map(opt => `<div>${escapeHtml(opt)}</div>`).join('');
      block.innerHTML = `
        <span class="hint-block-label">&bull; What I need</span>
        <div class="hint-block-content">${itemsHtml}</div>
      `;
      hintSectionsList.appendChild(block);
    }

    if (!hasAnyResponse) {
      const emptyNote = document.createElement('div');
      emptyNote.className = 'hint-block';
      emptyNote.innerHTML = `
        <p class="hint-block-content" style="color: var(--text-muted); font-style: italic;">
          No notes added yet. Anything you share in Clarify or Step 1 above will appear here to help you build your question.
        </p>
      `;
      hintSectionsList.appendChild(emptyNote);
    }
  }

  btnToggleSample.addEventListener('click', () => {
    isSampleOpen = !isSampleOpen;
    if (isSampleOpen) {
      sampleQuestionContainer.style.display = 'block';
      renderSampleQuestion();
    } else {
      sampleQuestionContainer.style.display = 'none';
    }
  });

  function renderSampleQuestion() {
    const card = getActiveConfusion();
    if (!card) return;
    sampleQuestionText.textContent = buildRuleBasedSampleQuestion(card);
  }

  function buildRuleBasedSampleQuestion(card) {
    const topic = card.note.trim();
    const prior = (card.clarify && card.clarify.priorKnowledge) ? card.clarify.priorKnowledge.trim() : '';

    let stuck = '';
    if (card.clarify && card.clarify.primaryConcern) {
      stuck = card.clarify.primaryConcern;
    } else if (card.clarify && card.clarify.confusionDetails && card.clarify.confusionDetails.length > 0) {
      stuck = card.clarify.confusionDetails[0];
    }

    const helpList = (card.act && Array.isArray(card.act.helpPreferences)) ? card.act.helpPreferences : [];

    const helpRequestMap = {
      "Explain the concept in a different way.": "Could you explain this concept in a different way?",
      "Explain an unfamiliar term.": "Could you help clarify what this unfamiliar term means?",
      "Walk through the explanation again.": "Could you walk through that explanation one more time?",
      "Give me a concrete example.": "Could you give a concrete example to help illustrate this?",
      "Give me a real-world example.": "Could you share a real-world example of how this applies?",
      "Show me a counterexample.": "Could you show a counterexample to clarify the boundaries?",
      "Compare two similar concepts.": "Could you clarify how this differs from similar concepts we covered?",
      "Explain how different concepts relate.": "Could you explain how these concepts connect to each other?",
      "Connect this topic to something I already know.": "Could you help connect this to what we learned previously?",
      "Walk me through the steps.": "Could you walk through the intermediate steps to make sure I followed?",
      "Show me how to apply the concept.": "Could you show how to approach applying this in practice?",
      "Help me figure out where to start.": "Could you help point me toward where to start?",
      "Check whether my understanding is correct.": "Could you check whether I am interpreting this correctly?",
      "Give feedback on my reasoning.": "Could you give quick feedback on whether my reasoning makes sense?",
      "Confirm whether I'm approaching the task correctly.": "Could you confirm whether my approach is on the right track?"
    };

    const helpActionShortMap = {
      "Explain the concept in a different way.": "explain it in a different way",
      "Explain an unfamiliar term.": "clarify what this term means",
      "Walk through the explanation again.": "walk through the explanation again",
      "Give me a concrete example.": "give a concrete example",
      "Give me a real-world example.": "provide a real-world example",
      "Show me a counterexample.": "show a counterexample",
      "Compare two similar concepts.": "compare this with similar concepts",
      "Explain how different concepts relate.": "explain how these concepts connect",
      "Connect this topic to something I already know.": "connect this to our earlier material",
      "Walk me through the steps.": "walk through the steps together",
      "Show me how to apply the concept.": "show how to apply this in practice",
      "Help me figure out where to start.": "point me toward where to start",
      "Check whether my understanding is correct.": "check whether my interpretation is correct",
      "Give feedback on my reasoning.": "give feedback on my reasoning",
      "Confirm whether I'm approaching the task correctly.": "confirm if my approach is on track"
    };

    let closingAsk = "Could you help me clarify this?";
    if (helpList.length === 1) {
      closingAsk = helpRequestMap[helpList[0]] || "Could you help me clarify this?";
    } else if (helpList.length >= 2) {
      const a1 = helpActionShortMap[helpList[0]] || helpList[0].toLowerCase().replace(/\.$/, '');
      const a2 = helpActionShortMap[helpList[1]] || helpList[1].toLowerCase().replace(/\.$/, '');
      closingAsk = `Could you ${a1}, and also ${a2}?`;
    }

    const stuckPhraseMap = {
      "I don't understand some terms.": `I'm having trouble understanding some of the terms used in "${topic}"`,
      "I don't understand what this concept means.": `I'm not quite clear on what the concept behind "${topic}" means`,
      "I don't understand what the material is saying.": `I'm struggling to unpack what the material is conveying about "${topic}"`,
      "I couldn't follow the explanation.": `I couldn't quite follow the explanation for "${topic}"`,
      "I don't understand why this conclusion follows.": `I don't completely see why this conclusion follows for "${topic}"`,
      "I understand individual steps, but not the overall reasoning.": `I can follow the individual steps for "${topic}", but I'm missing the overall reasoning`,
      "I can't connect this to what I already know.": `I'm having trouble connecting "${topic}" to what we covered previously`,
      "I can't distinguish it from similar concepts.": `I'm having trouble distinguishing "${topic}" from related concepts`,
      "I don't understand how different ideas relate.": `I don't quite see how the different ideas connect in "${topic}"`,
      "I understand the idea but don't know how to use it.": `I understand the idea behind "${topic}", but I'm unsure how to put it into practice`,
      "I don't know how to start the task.": `I'm stuck on how to get started with the task for "${topic}"`,
      "I don't understand what the assignment requires.": `I'm unclear on what is expected for "${topic}"`,
      "I'm not sure exactly what I don't understand.": `I'm feeling stuck on "${topic}", but I'm not sure where the breakdown happened`,
      "I'm not sure whether my understanding is correct.": `I think I might understand "${topic}", but I want to make sure I'm not misinterpreting it`,
      "I feel lost and don't know where to start.": `I'm feeling a bit lost on "${topic}" and don't know where to start`
    };

    const stuckLead = stuckPhraseMap[stuck] || `I'm having trouble with "${topic}"`;

    if (prior && stuck) {
      const priorClean = prior.replace(/^I understand that\s*/i, '');
      return `I understand that ${priorClean}, but ${stuckLead.charAt(0).toLowerCase() + stuckLead.slice(1)}. ${closingAsk}`;
    }

    if (prior && !stuck) {
      const priorClean = prior.replace(/^I understand that\s*/i, '');
      return `I understand that ${priorClean}, but I'm feeling a bit stuck on "${topic}". ${closingAsk}`;
    }

    if (stuck) {
      if (stuck === "I'm not sure exactly what I don't understand." || stuck === "I feel lost and don't know where to start.") {
        return `I'm having trouble with "${topic}", but I'm not sure exactly where I'm getting stuck. Could you help me work through it?`;
      }
      return `${stuckLead}. ${closingAsk}`;
    }

    if (helpList.length > 0) {
      return `I'm having trouble with "${topic}". ${closingAsk}`;
    }

    return `I'm having trouble understanding "${topic}". Could you help me clarify it?`;
  }

  btnCopySample.addEventListener('click', () => {
    const text = sampleQuestionText.textContent;
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      showToast('Sample question copied to clipboard!');
    }).catch(() => {
      showToast('Failed to copy. Please select and copy manually.');
    });
  });

  // --- Act Step 3: Planned Strategies (Checkboxes, separate from actual usage) ---
  function renderPlannedStrategies(card) {
    const planned = (card.act && Array.isArray(card.act.plannedStrategies)) ? card.act.plannedStrategies : [];
    actPlannedOptions.querySelectorAll('.checkbox-card-row').forEach(label => {
      const input = label.querySelector('input[type="checkbox"]');
      const isChecked = planned.includes(input.value);
      input.checked = isChecked;
      label.classList.toggle('checked', isChecked);
    });

    if (card.act && card.act.planUpdatedAt) {
      actPlanUpdatedNote.style.display = 'block';
      actPlanUpdatedNote.textContent = `Plan updated: ${formatDateTime(card.act.planUpdatedAt)}`;
    } else {
      actPlanUpdatedNote.style.display = 'none';
    }
  }

  actPlannedOptions.addEventListener('change', (e) => {
    const input = e.target;
    if (!input || input.type !== 'checkbox') return;
    const card = getActiveConfusion();
    if (!card) return;

    const checked = [];
    actPlannedOptions.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      if (cb.checked) checked.push(cb.value);
    });

    const nowIso = new Date().toISOString();
    card.act.plannedStrategies = checked;
    card.act.planUpdatedAt = nowIso;

    // Keep lightweight chronological plan history without flooding rapid clicks within 60s
    const hist = Array.isArray(card.act.planHistory) ? card.act.planHistory : [];
    const lastPlan = hist.length > 0 ? hist[hist.length - 1] : null;
    if (lastPlan && (Date.now() - new Date(lastPlan.timestamp).getTime() < 60000)) {
      lastPlan.strategies = [...checked];
      lastPlan.timestamp = nowIso;
    } else if (checked.length > 0) {
      hist.push({ strategies: [...checked], timestamp: nowIso });
    }
    card.act.planHistory = hist;

    touchCardActivity(card, 'act');
    renderPlannedStrategies(card);
  });

  // --- Subtle Reference Suggestions inside Act Step 3 ---
  function renderSubtleRecommendations(card) {
    if (!card) return;

    let primaryCat = null;
    const stuckList = (card.clarify && card.clarify.confusionDetails) || [];
    for (const [catKey, options] of Object.entries(Q2_OPTIONS_MAP)) {
      if (stuckList.some(s => options.includes(s))) {
        primaryCat = catKey;
        break;
      }
    }

    const recMap = {
      meaning: "Ask the instructor or a classmate for a simpler, everyday analogy, or review the course glossary definitions.",
      logic: "Ask for a step-by-step walkthrough or work through another concrete example slowly together.",
      connection: "Try comparing the two concepts side by side, or sketch a quick 2-box concept diagram showing how they link.",
      application: "Ask to see one completed worked example, or walk through just the very first step during office hours.",
      uncertain: "Ask someone to help identify the very first sentence or slide where you started to feel lost."
    };

    const helpList = (card.act && Array.isArray(card.act.helpPreferences)) ? card.act.helpPreferences : [];
    let html = '';

    if (helpList.length > 0) {
      html += `<div class="subtle-ref-item"><strong>Your requested help:</strong> ${helpList.map(h => escapeHtml(h)).join(' · ')}</div>`;
    }

    const suggestion = (primaryCat && recMap[primaryCat])
      ? recMap[primaryCat]
      : "Ask someone to help you pinpoint where the explanation first stopped making sense.";

    html += `<div class="subtle-ref-item">${escapeHtml(suggestion)}</div>`;
    recommendationsContent.innerHTML = html;
  }

  document.getElementById('btn-back-top-act').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-act-back').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-act-next').addEventListener('click', () => showView('reflect'));

  // ---------------------------------------------------------------------------
  // VIEW 6: STAGE 04 — REFLECT CONTROLLER (3 Guided Steps)
  // ---------------------------------------------------------------------------

  const reflectSourceBadge = document.getElementById('reflect-source-badge');
  const reflectOriginalNote = document.getElementById('reflect-original-note');
  const reflectMatrixEl = document.getElementById('reflect-strategy-matrix');
  const reflectNoneHelpedCheckbox = document.getElementById('reflect-none-helped-checkbox');
  const reflectTimeOptions = document.getElementById('reflect-time-options');
  const reflectDecisionOptions = document.getElementById('reflect-decision-options');
  const reflectContextualLinkBox = document.getElementById('reflect-contextual-link-box');
  const btnReflectContextualJump = document.getElementById('btn-reflect-contextual-jump');

  function renderReflectView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    reflectSourceBadge.textContent = card.source || 'General';
    reflectOriginalNote.textContent = card.note;

    renderReflectMatrix(card);
    renderReflectTimeAndDecision(card);
  }

  function renderReflectMatrix(card) {
    const refl = card.reflect || {};
    const actual = Array.isArray(refl.actualStrategies) ? refl.actualStrategies : [];
    const helpful = Array.isArray(refl.helpfulStrategies) ? refl.helpfulStrategies : [];
    const noneHelped = Boolean(refl.noneHelped);

    reflectMatrixEl.innerHTML = '';

    STRATEGIES_LIST.forEach(strategy => {
      const isUsed = actual.includes(strategy);
      const isHelpful = isUsed && helpful.includes(strategy);

      const row = document.createElement('div');
      row.className = 'reflect-matrix-row' + (isUsed ? ' is-used' : '');

      const usedLabel = document.createElement('label');
      usedLabel.className = 'reflect-used-label';
      usedLabel.innerHTML = `
        <input type="checkbox" ${isUsed ? 'checked' : ''} />
        <span>${escapeHtml(strategy)}</span>
      `;

      usedLabel.querySelector('input').addEventListener('change', (e) => {
        const checked = e.target.checked;
        let nextActual = [...(card.reflect.actualStrategies || [])];
        let nextHelpful = [...(card.reflect.helpfulStrategies || [])];

        if (checked) {
          if (!nextActual.includes(strategy)) nextActual.push(strategy);
        } else {
          nextActual = nextActual.filter(s => s !== strategy);
          // Prevent contradictory data: unchecking Actually Used removes Helped Me
          nextHelpful = nextHelpful.filter(s => s !== strategy);
        }

        card.reflect.actualStrategies = nextActual;
        card.reflect.helpfulStrategies = nextHelpful;
        card.reflect.updatedAt = new Date().toISOString();
        touchCardActivity(card, 'reflect');
        renderReflectMatrix(card);
      });

      const helpedBtn = document.createElement('button');
      helpedBtn.type = 'button';
      helpedBtn.className = 'reflect-helped-btn' + (isHelpful ? ' selected' : '');
      helpedBtn.disabled = !isUsed;
      helpedBtn.setAttribute('aria-pressed', isHelpful ? 'true' : 'false');
      helpedBtn.textContent = isHelpful ? '✓ Helped me' : 'Helped me';

      helpedBtn.addEventListener('click', () => {
        if (!isUsed) return;
        let nextHelpful = [...(card.reflect.helpfulStrategies || [])];
        if (nextHelpful.includes(strategy)) {
          nextHelpful = nextHelpful.filter(s => s !== strategy);
        } else {
          nextHelpful.push(strategy);
          card.reflect.noneHelped = false;
        }
        card.reflect.helpfulStrategies = nextHelpful;
        card.reflect.updatedAt = new Date().toISOString();
        touchCardActivity(card, 'reflect');
        renderReflectMatrix(card);
      });

      row.appendChild(usedLabel);
      row.appendChild(helpedBtn);
      reflectMatrixEl.appendChild(row);
    });

    reflectNoneHelpedCheckbox.checked = noneHelped;
    const noneLabel = reflectNoneHelpedCheckbox.closest('.checkbox-card-row');
    if (noneLabel) noneLabel.classList.toggle('checked', noneHelped);
  }

  reflectNoneHelpedCheckbox.addEventListener('change', () => {
    const card = getActiveConfusion();
    if (!card) return;
    const isNone = reflectNoneHelpedCheckbox.checked;
    card.reflect.noneHelped = isNone;
    if (isNone) {
      card.reflect.helpfulStrategies = [];
    }
    card.reflect.updatedAt = new Date().toISOString();
    touchCardActivity(card, 'reflect');
    renderReflectMatrix(card);
  });

  function renderReflectTimeAndDecision(card) {
    const refl = card.reflect || {};

    reflectTimeOptions.querySelectorAll('.sub-option-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.getAttribute('data-time') === refl.timeSpent);
    });

    reflectDecisionOptions.querySelectorAll('.sub-option-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.getAttribute('data-decision') === refl.nextDecision);
    });

    if (refl.nextDecision === 'Try another strategy.') {
      reflectContextualLinkBox.style.display = 'block';
      btnReflectContextualJump.textContent = 'Go to Act to choose another strategy →';
      btnReflectContextualJump.onclick = () => showView('act');
    } else if (refl.nextDecision === 'Rethink my question.') {
      reflectContextualLinkBox.style.display = 'block';
      btnReflectContextualJump.textContent = 'Go to Clarify to revisit your gap →';
      btnReflectContextualJump.onclick = () => showView('clarify');
    } else {
      reflectContextualLinkBox.style.display = 'none';
      btnReflectContextualJump.onclick = null;
    }
  }

  reflectTimeOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.sub-option-btn');
    if (!btn) return;
    const card = getActiveConfusion();
    if (!card) return;
    const val = btn.getAttribute('data-time');
    card.reflect.timeSpent = card.reflect.timeSpent === val ? '' : val;
    card.reflect.updatedAt = new Date().toISOString();
    touchCardActivity(card, 'reflect');
    renderReflectTimeAndDecision(card);
  });

  reflectDecisionOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.sub-option-btn');
    if (!btn) return;
    const card = getActiveConfusion();
    if (!card) return;
    const val = btn.getAttribute('data-decision');
    card.reflect.nextDecision = card.reflect.nextDecision === val ? '' : val;
    card.reflect.updatedAt = new Date().toISOString();
    touchCardActivity(card, 'reflect');
    renderReflectTimeAndDecision(card);
  });

  document.getElementById('btn-back-top-reflect').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-reflect-back').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-reflect-next').addEventListener('click', () => showView('understanding'));

  // ---------------------------------------------------------------------------
  // VIEW 7: UNDERSTANDING CHECK CONTROLLER
  // ---------------------------------------------------------------------------

  const understandingSourceBadge = document.getElementById('understanding-source-badge');
  const understandingOriginalNote = document.getElementById('understanding-original-note');
  const understandingOptions = document.getElementById('understanding-options');
  const understandingUnderstoodPanel = document.getElementById('understanding-understood-panel');
  const understandingMoveForwardPanel = document.getElementById('understanding-move-forward-panel');
  const understandingRecordedDateText = document.getElementById('understanding-recorded-date-text');
  const understandingHistoryCard = document.getElementById('understanding-history-card');
  const btnToggleUHistory = document.getElementById('btn-toggle-u-history');
  const uHistoryChevron = document.getElementById('u-history-chevron');
  const uHistoryList = document.getElementById('u-history-list');

  function renderUnderstandingView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    isUHistoryOpen = false;
    uHistoryList.style.display = 'none';
    uHistoryChevron.classList.remove('open');
    btnToggleUHistory.setAttribute('aria-expanded', 'false');

    understandingSourceBadge.textContent = card.source || 'General';
    understandingOriginalNote.textContent = card.note;
    renderUnderstandingPanels(card);
    renderUnderstandingEmotion(card);
  }

  function renderUnderstandingPanels(card) {
    const u = card.understanding || {};
    const current = u.currentStatus;

    understandingOptions.querySelectorAll('.sub-option-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.getAttribute('data-understanding') === current);
    });

    if (current === 'Understood') {
      understandingUnderstoodPanel.style.display = 'block';
      understandingMoveForwardPanel.style.display = 'none';
      understandingRecordedDateText.textContent = u.understoodAt
        ? `Understood on ${formatDateTime(u.understoodAt)}`
        : 'Marked as Understood.';
    } else if (current === 'Partially Understood' || current === 'Still Confused') {
      understandingUnderstoodPanel.style.display = 'none';
      understandingMoveForwardPanel.style.display = 'block';
    } else {
      understandingUnderstoodPanel.style.display = 'none';
      understandingMoveForwardPanel.style.display = 'none';
    }

    const hist = Array.isArray(u.history) ? u.history : [];
    if (hist.length > 0) {
      understandingHistoryCard.style.display = 'block';
      uHistoryList.innerHTML = [...hist].reverse().map(item => `
        <div class="history-entry">
          <div class="history-entry-top">
            <span class="history-entry-title">${escapeHtml(item.status)}</span>
            <span class="card-date-time">${escapeHtml(formatDateTime(item.timestamp))}</span>
          </div>
        </div>
      `).join('');
    } else {
      understandingHistoryCard.style.display = 'none';
    }
  }

  understandingOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.sub-option-btn');
    if (!btn) return;
    const card = getActiveConfusion();
    if (!card) return;

    const statusValue = btn.getAttribute('data-understanding');
    const nowIso = new Date().toISOString();
    const hist = Array.isArray(card.understanding.history) ? [...card.understanding.history] : [];
    const lastEntry = hist.length > 0 ? hist[hist.length - 1] : null;

    // Avoid spamming duplicate history if user accidentally clicks rapidly within 10s,
    // unless status actually changed from a different saved assessment or >60s elapsed
    if (lastEntry && (Date.now() - new Date(lastEntry.timestamp).getTime() < 10000) && lastEntry.status !== statusValue) {
      lastEntry.status = statusValue;
      lastEntry.timestamp = nowIso;
    } else if (!lastEntry || lastEntry.status !== statusValue || (Date.now() - new Date(lastEntry.timestamp).getTime() >= 60000)) {
      hist.push({ status: statusValue, timestamp: nowIso });
    }

    card.understanding.currentStatus = statusValue;
    card.understanding.updatedAt = nowIso;
    card.understanding.history = hist;

    if (statusValue === 'Understood') {
      card.understanding.understoodAt = nowIso;
    }

    // Do not overwrite lastActiveStage (Capture/Clarify/Act/Reflect) with understanding
    touchCardActivity(card, null);
    showSavedIndicator('understanding');
    renderUnderstandingPanels(card);
  });

  // --- Emotion after (Understanding Check) ---
  const understandingEmotionGrid = document.getElementById('understanding-emotion-grid');
  const understandingEmotionCustomRow = document.getElementById('understanding-emotion-custom-row');
  const understandingEmotionCustomInput = document.getElementById('understanding-emotion-custom');
  const btnUnderstandingEmotionCustomSave = document.getElementById('btn-understanding-emotion-custom-save');
  const understandingEmotionShift = document.getElementById('understanding-emotion-shift');

  function renderUnderstandingEmotion(card) {
    if (!understandingEmotionGrid) return;
    const em = card.emotion || {};
    buildEmotionGrid(understandingEmotionGrid, em.after);
    understandingEmotionCustomRow.style.display = 'none';

    if (em.before && em.after) {
      const b = getEmotionMeta(em.before);
      const a = getEmotionMeta(em.after);
      const improved = b.valence === 'negative' && (a.valence === 'positive' || a.valence === 'neutral');
      const note = improved ? 'That moved in a good direction.' : '';
      understandingEmotionShift.style.display = 'flex';
      understandingEmotionShift.innerHTML = `
        <span class="shift-chip shift-${b.valence}">${b.emoji} ${escapeHtml(b.label)}</span>
        <span class="shift-arrow" aria-hidden="true">→</span>
        <span class="shift-chip shift-${a.valence}">${a.emoji} ${escapeHtml(a.label)}</span>
        ${note ? `<span class="shift-note">${note}</span>` : ''}
      `;
    } else {
      understandingEmotionShift.style.display = 'none';
      understandingEmotionShift.innerHTML = '';
    }
  }

  function setUnderstandingEmotion(value) {
    const card = getActiveConfusion();
    if (!card) return;
    card.emotion = card.emotion || { before: null, beforeAt: null, after: null, afterAt: null };
    card.emotion.after = value || null;
    card.emotion.afterAt = value ? new Date().toISOString() : null;
    touchCardActivity(card, null);
    showSavedIndicator('understanding');
    renderUnderstandingEmotion(card);
  }

  if (understandingEmotionGrid) {
    understandingEmotionGrid.addEventListener('click', (e) => {
      const chip = e.target.closest('.emotion-chip');
      if (!chip) return;
      const val = chip.getAttribute('data-emotion');
      if (val === '__custom__') {
        understandingEmotionCustomRow.style.display = 'flex';
        understandingEmotionCustomInput.focus();
        return;
      }
      understandingEmotionCustomRow.style.display = 'none';
      setUnderstandingEmotion(val);
    });

    const saveCustom = () => {
      const txt = understandingEmotionCustomInput.value.trim();
      if (!txt) return;
      setUnderstandingEmotion(txt);
      understandingEmotionCustomRow.style.display = 'none';
      understandingEmotionCustomInput.value = '';
    };
    btnUnderstandingEmotionCustomSave.addEventListener('click', saveCustom);
    understandingEmotionCustomInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); saveCustom(); }
    });
  }

  btnToggleUHistory.addEventListener('click', () => {
    isUHistoryOpen = !isUHistoryOpen;
    uHistoryList.style.display = isUHistoryOpen ? 'flex' : 'none';
    uHistoryChevron.classList.toggle('open', isUHistoryOpen);
    btnToggleUHistory.setAttribute('aria-expanded', isUHistoryOpen ? 'true' : 'false');
  });

  document.getElementById('btn-move-try-another').addEventListener('click', () => showView('act'));
  document.getElementById('btn-move-rethink-question').addEventListener('click', () => showView('clarify'));
  document.getElementById('btn-back-top-understanding').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-understanding-overview').addEventListener('click', () => showView('workspace'));

  // ---------------------------------------------------------------------------
  // VIEW 8: QUICK REVISIT CONTROLLER
  // ---------------------------------------------------------------------------

  const btnToggleRevisitInfo = document.getElementById('btn-toggle-revisit-info');
  const revisitInfoBox = document.getElementById('revisit-info-box');
  const revisitSnapshotList = document.getElementById('revisit-snapshot-list');
  const btnToggleLearningHistory = document.getElementById('btn-toggle-learning-history');
  const learningHistoryChevron = document.getElementById('learning-history-chevron');
  const learningHistoryList = document.getElementById('learning-history-list');

  function getLastMeaningfulStageLabel(card) {
    if (card.lastActiveStage) return getStageDisplayName(card.lastActiveStage);
    if (isReflectComplete(card)) return '04 Reflect';
    if (isActComplete(card)) return '03 Act';
    if (isClarifyComplete(card)) return '02 Clarify';
    if (isCaptureComplete(card)) return '01 Capture';
    return 'Not started';
  }

  function renderRevisitView() {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }

    isRevisitInfoOpen = false;
    isLearningHistoryOpen = false;
    revisitInfoBox.style.display = 'none';
    btnToggleRevisitInfo.setAttribute('aria-expanded', 'false');
    learningHistoryList.style.display = 'none';
    learningHistoryChevron.classList.remove('open');
    btnToggleLearningHistory.setAttribute('aria-expanded', 'false');

    const act = card.act || {};
    const refl = card.reflect || {};
    const u = card.understanding || {};
    const statusMeta = getUnderstandingBadgeMeta(u.currentStatus);

    const rows = [
      {
        term: 'Original confusion',
        val: `${card.note} (${card.source || 'General'})`,
        muted: false
      },
      {
        term: 'Last meaningful stage',
        val: getLastMeaningfulStageLabel(card),
        muted: false
      }
    ];

    // Help preference or planned strategies, if available
    const planParts = [];
    if (Array.isArray(act.helpPreferences) && act.helpPreferences.length > 0) {
      planParts.push(`Help wanted: ${act.helpPreferences.join(' · ')}`);
    }
    if (Array.isArray(act.plannedStrategies) && act.plannedStrategies.length > 0) {
      planParts.push(`Planned: ${act.plannedStrategies.join(' · ')}`);
    }
    if (planParts.length > 0) {
      rows.push({
        term: 'Help preference & planned strategies',
        val: planParts.join(' | '),
        muted: false
      });
    }

    // Actual strategies used, if available
    if (Array.isArray(refl.actualStrategies) && refl.actualStrategies.length > 0) {
      rows.push({
        term: 'Actual strategies used',
        val: refl.actualStrategies.join(' · '),
        muted: false
      });
    }

    // Strategies marked helpful
    if (refl.noneHelped) {
      rows.push({
        term: 'Strategies marked helpful',
        val: 'None of these helped yet.',
        muted: false
      });
    } else if (Array.isArray(refl.helpfulStrategies) && refl.helpfulStrategies.length > 0) {
      rows.push({
        term: 'Strategies marked helpful',
        val: refl.helpfulStrategies.join(' · '),
        muted: false
      });
    }

    // Latest reflection decision
    if (refl.nextDecision || refl.timeSpent) {
      const decParts = [];
      if (refl.nextDecision) decParts.push(`Next: ${refl.nextDecision}`);
      if (refl.timeSpent) decParts.push(`Time spent: ${refl.timeSpent}`);
      rows.push({
        term: 'Latest reflection decision',
        val: decParts.join(' · '),
        muted: false
      });
    }

    rows.push({
      term: 'Current understanding status',
      val: statusMeta.label,
      muted: !u.currentStatus
    });

    if (card.lastActivityAt) {
      rows.push({
        term: 'Last activity date',
        val: formatDateTime(card.lastActivityAt),
        muted: false
      });
    }

    if (u.understoodAt) {
      rows.push({
        term: 'Understanding date',
        val: `Understood on ${formatDateTime(u.understoodAt)}`,
        muted: false
      });
    }

    revisitSnapshotList.innerHTML = rows.map(r => `
      <div class="snapshot-row">
        <dt class="snapshot-term">${escapeHtml(r.term)}</dt>
        <dd class="snapshot-val ${r.muted ? 'muted' : ''}">${escapeHtml(r.val)}</dd>
      </div>
    `).join('');

    renderLearningHistoryList(card);
  }

  function renderLearningHistoryList(card) {
    const events = [];

    if (card.createdAt) {
      events.push({
        timestamp: card.createdAt,
        type: 'Capture',
        title: card.note,
        note: `Source: ${card.source || 'General'}`
      });
    }

    // Strategy planning updates
    const planHist = (card.act && Array.isArray(card.act.planHistory)) ? card.act.planHistory : [];
    if (planHist.length > 0) {
      planHist.forEach(p => {
        if (Array.isArray(p.strategies) && p.strategies.length > 0) {
          events.push({
            timestamp: p.timestamp,
            type: 'Strategy Plan',
            title: p.strategies.join(' · '),
            note: 'Planned strategies updated'
          });
        }
      });
    } else if (card.act && card.act.planUpdatedAt && card.act.plannedStrategies && card.act.plannedStrategies.length > 0) {
      events.push({
        timestamp: card.act.planUpdatedAt,
        type: 'Strategy Plan',
        title: card.act.plannedStrategies.join(' · '),
        note: 'Planned strategies updated'
      });
    }

    // Reflection record
    const refl = card.reflect || {};
    if (refl.updatedAt && isReflectComplete(card)) {
      const titleParts = [];
      if (refl.actualStrategies && refl.actualStrategies.length > 0) {
        titleParts.push(`Used: ${refl.actualStrategies.join(', ')}`);
      }
      if (refl.helpfulStrategies && refl.helpfulStrategies.length > 0) {
        titleParts.push(`Helped: ${refl.helpfulStrategies.join(', ')}`);
      } else if (refl.noneHelped) {
        titleParts.push('None helped');
      }
      const noteParts = [];
      if (refl.timeSpent) noteParts.push(`Time: ${refl.timeSpent}`);
      if (refl.nextDecision) noteParts.push(`Next: ${refl.nextDecision}`);

      events.push({
        timestamp: refl.updatedAt,
        type: 'Reflection',
        title: titleParts.join(' · ') || 'Reflection updated',
        note: noteParts.join(' · ')
      });
    }

    // Understanding status changes
    const uHist = (card.understanding && Array.isArray(card.understanding.history)) ? card.understanding.history : [];
    uHist.forEach(h => {
      events.push({
        timestamp: h.timestamp,
        type: 'Understanding Check',
        title: h.status,
        note: ''
      });
    });

    events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    if (events.length === 0) {
      learningHistoryList.innerHTML = `<div class="history-entry"><div class="history-entry-note">No learning history recorded yet.</div></div>`;
      return;
    }

    learningHistoryList.innerHTML = events.map(ev => `
      <div class="history-entry">
        <div class="history-entry-top">
          <span class="history-entry-type">${escapeHtml(ev.type)}</span>
          <span class="card-date-time">${escapeHtml(formatDateTime(ev.timestamp))}</span>
        </div>
        <div class="history-entry-title">${escapeHtml(ev.title)}</div>
        ${ev.note ? `<div class="history-entry-note">${escapeHtml(ev.note)}</div>` : ''}
      </div>
    `).join('');
  }

  btnToggleRevisitInfo.addEventListener('click', () => {
    isRevisitInfoOpen = !isRevisitInfoOpen;
    revisitInfoBox.style.display = isRevisitInfoOpen ? 'block' : 'none';
    btnToggleRevisitInfo.setAttribute('aria-expanded', isRevisitInfoOpen ? 'true' : 'false');
  });

  btnToggleLearningHistory.addEventListener('click', () => {
    isLearningHistoryOpen = !isLearningHistoryOpen;
    learningHistoryList.style.display = isLearningHistoryOpen ? 'flex' : 'none';
    learningHistoryChevron.classList.toggle('open', isLearningHistoryOpen);
    btnToggleLearningHistory.setAttribute('aria-expanded', isLearningHistoryOpen ? 'true' : 'false');
  });

  document.getElementById('btn-revisit-continue').addEventListener('click', () => {
    const card = getActiveConfusion();
    if (!card) {
      showView('home');
      return;
    }
    const target = (card.lastActiveStage && ['capture', 'clarify', 'act', 'reflect'].includes(card.lastActiveStage))
      ? card.lastActiveStage
      : 'workspace';
    showView(target);
  });

  document.getElementById('btn-revisit-overview').addEventListener('click', () => showView('workspace'));
  document.getElementById('btn-back-from-revisit').addEventListener('click', () => showView('workspace'));

  // ---------------------------------------------------------------------------
  // DELETE MODAL CONTROLLER
  // ---------------------------------------------------------------------------

  const modalDeleteEl = document.getElementById('modal-delete');
  const btnDeleteConfusionEl = document.getElementById('btn-delete-confusion');
  const btnCancelDeleteEl = document.getElementById('btn-cancel-delete');
  const btnConfirmDeleteEl = document.getElementById('btn-confirm-delete');

  btnDeleteConfusionEl.addEventListener('click', () => {
    cardPendingDeleteId = currentActiveId;
    modalDeleteEl.classList.add('active');
  });

  btnCancelDeleteEl.addEventListener('click', () => {
    cardPendingDeleteId = null;
    modalDeleteEl.classList.remove('active');
  });

  btnConfirmDeleteEl.addEventListener('click', () => {
    if (!cardPendingDeleteId) return;
    confusions = confusions.filter(c => c.id !== cardPendingDeleteId);
    saveConfusions();
    cardPendingDeleteId = null;
    modalDeleteEl.classList.remove('active');
    showView('home');
    showToast('Confusion card deleted');
  });

  modalDeleteEl.addEventListener('click', (e) => {
    if (e.target === modalDeleteEl) {
      modalDeleteEl.classList.remove('active');
      cardPendingDeleteId = null;
    }
  });

  // ---------------------------------------------------------------------------
  // TOAST & UTILITIES
  // ---------------------------------------------------------------------------

  const toastEl = document.getElementById('app-toast');
  let toastTimer = null;

  function showToast(message) {
    if (toastTimer) clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.classList.add('show');
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------------------------------------------------------------------------
  // INITIALIZATION
  // ---------------------------------------------------------------------------

  function init() {
    loadConfusions();
    loadMood();
    showView('home');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
