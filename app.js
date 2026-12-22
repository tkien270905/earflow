(function () {
  'use strict';

  const Engine = window.EarFlowEngine;
  if (!Engine) {
    console.error('EarFlowEngine failed to load. Check script order in index.html.');
    return;
  }

  const APP_VERSION = '1.4.1';
  const WELCOME_SPEECH_TEXT = 'Chào mừng đến EarFlow, ứng dụng phiên dịch cho người Việt.';

  const AI_PROVIDERS = {
    openrouter: { label: 'OpenRouter (1 chạm)', shortLabel: 'OpenRouter', placeholder: 'sk-or-v1-...' },
    gemini: { label: 'Google Gemini', shortLabel: 'Gemini', placeholder: 'AIzaSy...' },
    groq: { label: 'Groq Cloud', shortLabel: 'Groq', placeholder: 'gsk_...' },
    openai: { label: 'OpenAI', shortLabel: 'OpenAI', placeholder: 'sk-...' },
    custom: { label: 'Custom API', shortLabel: 'Custom', placeholder: 'Bearer key hoặc API key...' }
  };

  const AI_STYLES = {
    natural: 'Giao tiếp tự nhiên',
    work: 'Họp & Công việc',
    academic: 'Bài giảng & Học thuật'
  };

  const DIRECTIONS = [
    { id: 'auto', label: 'EN ↔ VI', sub: 'auto', settingsDesc: 'EN ↔ VI · Tự động nhận dạng' },
    { id: 'en-vi', label: 'EN → VI', sub: 'chỉ nghe Anh', settingsDesc: 'EN → VI · Chỉ nghe tiếng Anh' },
    { id: 'vi-en', label: 'VI → EN', sub: 'chỉ nghe Việt', settingsDesc: 'VI → EN · Chỉ nghe tiếng Việt' }
  ];

  const STORAGE_KEYS = {
    aiConfig: 'earflow_ai_config',
    aiDismissed: 'earflow_ai_dismissed',
    aiSnoozed: 'earflow_ai_snoozed',
    userVocab: 'earflow_user_vocab',
    vocabFlags: 'earflow_vocab_flags',
    history: 'earflow_history',
    prefs: 'earflow_prefs',
    guideDismissed: 'earflow_guide_dismissed',
    pkceVerifier: 'earflow_pkce_verifier'
  };

  const DEFAULT_AI_STATE = {
    connected: false,
    provider: 'gemini',
    endpoint: '',
    rawKey: '',
    maskedKey: '',
    keyLength: 0,
    style: 'natural',
    autoFallback: true
  };

  const DEFAULT_PREFS = {
    direction: 'auto',
    ttsSpeed: 'auto',
    outputDevice: 'AirPods Pro',
    outputDetail: 'Bluetooth · Connected',
    outputDeviceId: '',
    inputMode: Engine.isSpeechRecognitionSupported() ? 'mic' : 'demo',
    activeMode: 'Conversation',
    saveHistory: true,
    welcomeVoice: true,
    voiceFocus: true,
    neuralVoice: true,
    voiceGender: 'female',
    maxSeparation: true,
    fast1sSegment: true
  };

  const FALLBACK_DEVICES = [
    {
      deviceId: 'fallback-airpods',
      label: 'AirPods Pro',
      detail: 'Bluetooth · Connected',
      tag: 'FALLBACK',
      isSpeaker: false
    },
    {
      deviceId: 'fallback-speaker',
      label: 'Phone speaker',
      detail: 'Built-in output (Tự bật Echo Guard)',
      tag: 'FALLBACK',
      isSpeaker: true
    },
    {
      deviceId: 'fallback-wired',
      label: 'Wired headphones',
      detail: '3.5mm / USB-C',
      tag: 'FALLBACK',
      isSpeaker: false
    }
  ];

  // Safe storage wrapper with in-memory RAM fallback for restricted file:// origins
  const memoryLocal = {};
  const memorySession = {};

  const storage = {
    getLocal(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return Object.prototype.hasOwnProperty.call(memoryLocal, key) ? memoryLocal[key] : null;
      }
    },
    setLocal(key, val) {
      memoryLocal[key] = val;
      try {
        window.localStorage.setItem(key, val);
      } catch {
        // Fallback persisted in memoryLocal
      }
    },
    removeLocal(key) {
      delete memoryLocal[key];
      try {
        window.localStorage.removeItem(key);
      } catch {
        // No-op when localStorage is unavailable
      }
    },
    getSession(key) {
      try {
        return window.sessionStorage.getItem(key);
      } catch {
        return Object.prototype.hasOwnProperty.call(memorySession, key) ? memorySession[key] : null;
      }
    },
    setSession(key, val) {
      memorySession[key] = val;
      try {
        window.sessionStorage.setItem(key, val);
      } catch {
        // Fallback persisted in memorySession
      }
    }
  };

  const $ = id => document.getElementById(id);

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTimeMMSS(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatLatency(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '—';
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function formatClockTime(isoString) {
    try {
      const d = new Date(isoString);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    } catch {
      return '--:--';
    }
  }

  function formatSessionDate(isoString) {
    try {
      const d = new Date(isoString);
      const now = new Date();
      const sameDay =
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate();
      if (sameDay) return 'Hôm nay';
      const yesterday = new Date(now);
      yesterday.setDate(now.getDate() - 1);
      const isYesterday =
        d.getFullYear() === yesterday.getFullYear() &&
        d.getMonth() === yesterday.getMonth() &&
        d.getDate() === yesterday.getDate();
      if (isYesterday) return 'Hôm qua';
      return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return 'Gần đây';
    }
  }

  function maskApiKey(rawKey) {
    const trimmed = String(rawKey || '').trim();
    if (trimmed.length >= 10) {
      return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
    }
    if (trimmed.length >= 4) {
      return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`;
    }
    return '••••';
  }

  function normalizeVocabEntry(raw, idx, isUser) {
    const en = String((raw && raw.en) || '').trim();
    const vi = String((raw && raw.vi) || '').trim();
    const slug = en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `word-${idx}`;
    const safeSource = String((raw && raw.source) || (isUser ? 'Personal' : 'EarFlow Pack')).trim();
    return {
      id: (raw && raw.id) || `${isUser ? 'user' : 'pack'}-${slug}-${idx}`,
      en,
      vi,
      ipa: String((raw && raw.ipa) || '').trim(),
      pos: String((raw && raw.pos) || '').trim(),
      cefr: String((raw && raw.cefr) || (isUser ? 'Personal' : 'B1')).trim(),
      category: String((raw && raw.category) || 'Work').trim(),
      exampleEn: String((raw && raw.exampleEn) || '').trim(),
      exampleVi: String((raw && raw.exampleVi) || '').trim(),
      source: safeSource,
      license: String((raw && raw.license) || (isUser ? 'User-owned' : 'CC BY-SA 4.0')).trim(),
      isUser: Boolean(isUser)
    };
  }

  function loadBaseVocabEntries() {
    const pack = window.EARFLOW_VOCAB_PACK;
    if (pack && Array.isArray(pack.entries) && pack.entries.length > 0) {
      return pack.entries
        .filter(item => item && item.en && item.vi)
        .map((item, idx) => normalizeVocabEntry(item, idx, false));
    }
    return Engine.FALLBACK_VOCAB_ENTRIES.map((item, idx) => normalizeVocabEntry(item, idx, false));
  }

  function loadUserVocab() {
    const raw = storage.getLocal(STORAGE_KEYS.userVocab);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(item => item && item.en && item.vi)
        .map((item, idx) => normalizeVocabEntry(item, idx, true));
    } catch {
      return [];
    }
  }

  function saveUserVocab() {
    invalidateMergedVocab();
    storage.setLocal(STORAGE_KEYS.userVocab, JSON.stringify(userVocabEntries));
  }

  function loadVocabFlags() {
    const raw = storage.getLocal(STORAGE_KEYS.vocabFlags);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveVocabFlags() {
    invalidateMergedVocab();
    storage.setLocal(STORAGE_KEYS.vocabFlags, JSON.stringify(vocabFlags));
  }

  function loadHistory() {
    const raw = storage.getLocal(STORAGE_KEYS.history);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory() {
    storage.setLocal(STORAGE_KEYS.history, JSON.stringify(historySessions.slice(0, 50)));
  }

  function loadPrefs() {
    const raw = storage.getLocal(STORAGE_KEYS.prefs);
    const merged = { ...DEFAULT_PREFS };
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (DIRECTIONS.some(d => d.id === parsed.direction)) merged.direction = parsed.direction;
          if (['0.9', '1.0', '1.15', '1.25', '1.4', 'auto'].includes(String(parsed.ttsSpeed))) {
            merged.ttsSpeed = String(parsed.ttsSpeed);
          }
          if (typeof parsed.outputDevice === 'string' && parsed.outputDevice.trim()) {
            merged.outputDevice = parsed.outputDevice.trim();
          }
          if (typeof parsed.outputDetail === 'string' && parsed.outputDetail.trim()) {
            merged.outputDetail = parsed.outputDetail.trim();
          }
          if (parsed.inputMode === 'mic' || parsed.inputMode === 'demo') {
            merged.inputMode = parsed.inputMode;
          }
          if (Engine.DEMO_SCENARIOS[parsed.activeMode]) {
            merged.activeMode = parsed.activeMode;
          }
          if (typeof parsed.saveHistory === 'boolean') {
            merged.saveHistory = parsed.saveHistory;
          }
          if (typeof parsed.welcomeVoice === 'boolean') {
            merged.welcomeVoice = parsed.welcomeVoice;
          }
          if (typeof parsed.voiceFocus === 'boolean') {
            merged.voiceFocus = parsed.voiceFocus;
          }
          if (typeof parsed.neuralVoice === 'boolean') {
            merged.neuralVoice = parsed.neuralVoice;
          }
          if (parsed.voiceGender === 'female' || parsed.voiceGender === 'male') {
            merged.voiceGender = parsed.voiceGender;
          }
          if (typeof parsed.maxSeparation === 'boolean') {
            merged.maxSeparation = parsed.maxSeparation;
          }
          if (typeof parsed.fast1sSegment === 'boolean') {
            merged.fast1sSegment = parsed.fast1sSegment;
          }
          if (typeof parsed.outputDeviceId === 'string') {
            merged.outputDeviceId = parsed.outputDeviceId;
          }
        }
      } catch {
        // Use defaults
      }
    }
    if (merged.inputMode === 'mic' && !Engine.isSpeechRecognitionSupported()) {
      merged.inputMode = 'demo';
    }
    return merged;
  }

  function savePrefs() {
    storage.setLocal(STORAGE_KEYS.prefs, JSON.stringify(prefs));
  }

  function loadAiState() {
    const raw = storage.getLocal(STORAGE_KEYS.aiConfig);
    if (!raw) return { ...DEFAULT_AI_STATE };
    try {
      const parsed = JSON.parse(raw);
      const provider = AI_PROVIDERS[parsed.provider] ? parsed.provider : 'gemini';
      const style = AI_STYLES[parsed.style] ? parsed.style : 'natural';
      const rawKey = typeof parsed.rawKey === 'string' ? parsed.rawKey : '';
      const maskedKey = typeof parsed.maskedKey === 'string' ? parsed.maskedKey : rawKey ? maskApiKey(rawKey) : '';
      return {
        connected: Boolean(parsed.connected && (rawKey || maskedKey)),
        provider,
        endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint : '',
        rawKey,
        maskedKey,
        keyLength: typeof parsed.keyLength === 'number' ? parsed.keyLength : rawKey.length,
        style,
        autoFallback: parsed.autoFallback !== false
      };
    } catch {
      return { ...DEFAULT_AI_STATE };
    }
  }

  function saveAiState(nextState) {
    aiState = { ...nextState };
    if (aiState.connected) {
      storage.setLocal(STORAGE_KEYS.aiConfig, JSON.stringify(aiState));
    } else {
      storage.removeLocal(STORAGE_KEYS.aiConfig);
    }
  }

  function isBannerDismissed() {
    return storage.getLocal(STORAGE_KEYS.aiDismissed) === '1';
  }

  function isBannerSnoozed() {
    return storage.getSession(STORAGE_KEYS.aiSnoozed) === '1';
  }

  // Application State
  const baseVocabEntries = loadBaseVocabEntries();
  let userVocabEntries = loadUserVocab();
  let vocabFlags = loadVocabFlags();
  let historySessions = loadHistory();
  let prefs = loadPrefs();
  let aiState = loadAiState();

  let modalProvider = aiState.provider;
  let modalStyle = aiState.style;

  let activeVocabFilter = 'all';
  let vocabSearchQuery = '';
  let expandedHistoryIds = new Set();

  // Live session state
  let running = false;
  let elapsedSeconds = 0;
  let clockTimer = null;
  let demoTimer = null;
  let demoIndex = 0;
  let toastTimer = null;
  let speechListener = null;
  let currentSession = null;
  let latencySamples = [];
  let sessionGlossaryMap = new Map();
  let liveFeedItems = [];
  let sessionCommittedHistory = [];
  let processSeq = 0;
  let latestDisplayedSeq = 0;
  let latestSpokenSeq = 0;
  let nextExpectedTtsSeq = 1;
  const pendingTtsBySeq = new Map();
  let ttsSeqGapTimer = null;
  let sessionToken = 0;
  let sessionStartedAtMs = 0;
  let lastFallbackToastAt = 0;
  let lastInterimDomAt = 0;
  let lastInterimDomText = '';
  let fragmentBufferText = '';
  let fragmentBufferLang = 'auto';
  let fragmentBufferConf = 0.94;
  let fragmentCoalesceTimer = null;
  let interimPreviewTimer = null;
  let interimPreviewSeq = 0;
  let lastPreviewSource = '';
  let cachedMergedVocab = null;
  let pendingInstallUrl = '';
  let updateSnoozedThisSession = false;
  let latestRemoteUpdate = null;
  let lastUpdateCheckAt = 0;
  let resetConfirmArmed = false;
  let resetConfirmTimer = null;
  let clearHistoryArmed = false;
  let clearHistoryTimer = null;

  let lastPhrase = {
    source: 'When you start a new project, the first thing you need is a clear direction.',
    translation: 'Khi bắt đầu một dự án mới, điều đầu tiên bạn cần là một định hướng rõ ràng.',
    sourceLang: 'en',
    targetLang: 'vi',
    tier: 'offline-glossary'
  };

  // Flashcard state
  let flashcardDeck = [];
  let flashcardIdx = 0;
  let flashcardFlipped = false;

  // Device permissions & real audio output state
  let discoveredAudioOutputs = [];
  let hasRealAudioDevices = false;
  let latestPermissions = null;
  let grantingPermissions = false;
  let permissionWatchersBound = false;

  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function getDirectionInfo(id = prefs.direction) {
    return DIRECTIONS.find(d => d.id === id) || DIRECTIONS[0];
  }

  function invalidateMergedVocab() {
    cachedMergedVocab = null;
  }

  function getMergedVocab() {
    if (cachedMergedVocab) return cachedMergedVocab;
    const combined = [...userVocabEntries, ...baseVocabEntries];
    cachedMergedVocab = combined.map(entry => {
      const f = vocabFlags[entry.id] || {};
      return {
        ...entry,
        saved: Boolean(f.saved),
        needsReview: Boolean(f.needsReview)
      };
    });
    return cachedMergedVocab;
  }

  function matchesCategoryFilter(entry, filter) {
    const cat = String(entry.category || '').toLowerCase();
    const pos = String(entry.pos || '').toLowerCase();
    if (filter === 'Work') return cat === 'work' || cat === 'business' || cat === 'office' || cat === 'tech';
    if (filter === 'Academic') return cat === 'academic' || cat === 'science' || cat === 'lecture' || cat === 'study';
    if (filter === 'Idioms') return cat === 'idioms' || cat === 'idiom' || pos === 'idiom';
    return cat === filter.toLowerCase();
  }

  function getFilteredVocab(filter = activeVocabFilter, query = vocabSearchQuery) {
    const all = getMergedVocab();
    const q = String(query || '').normalize('NFC').trim().toLowerCase();
    return all.filter(entry => {
      if (filter === 'saved' && !entry.saved) return false;
      if (filter === 'review' && !entry.needsReview) return false;
      if (filter !== 'all' && filter !== 'saved' && filter !== 'review') {
        if (!matchesCategoryFilter(entry, filter)) return false;
      }
      if (!q) return true;
      return (
        String(entry.en || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.vi || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.ipa || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.category || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.cefr || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.exampleEn || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.exampleVi || '').normalize('NFC').toLowerCase().includes(q) ||
        String(entry.source || '').normalize('NFC').toLowerCase().includes(q)
      );
    });
  }

  // ===== AI Banner & Modal Rendering =====
  function renderAiState() {
    const info = AI_PROVIDERS[aiState.provider] || AI_PROVIDERS.gemini;
    const styleLabel = AI_STYLES[aiState.style] || AI_STYLES.natural;
    const shouldHideBanner = aiState.connected || isBannerDismissed() || isBannerSnoozed();

    $('aiPromptBanner').classList.toggle('hidden', shouldHideBanner);

    const chip = $('aiStatusChip');
    chip.classList.toggle('connected', aiState.connected);
    $('aiChipIcon').textContent = aiState.connected ? '✦' : '◌';
    $('aiChipLabel').textContent = aiState.connected ? `AI · ${info.shortLabel}` : 'Offline · Free';

    $('serviceTitle').textContent = aiState.connected ? 'AI Enhanced ready' : 'Service ready';
    $('serviceSub').textContent = aiState.connected
      ? `${info.shortLabel} · ${styleLabel}`
      : 'Free · On-device (No API)';

    $('translatingEngineLabel').textContent = aiState.connected
      ? `AI · ${info.shortLabel} context`
      : 'On-device · Offline';

    $('aiSettingCard').classList.toggle('connected', aiState.connected);
    $('aiSettingDesc').textContent = aiState.connected
      ? `Đang bật · ${info.label} (${aiState.maskedKey}) · ${styleLabel}${aiState.autoFallback ? ' · Tự động dự phòng offline' : ''}`
      : 'Đang tắt · Dùng dịch miễn phí mặc định (không cần API Key)';
    $('openAiModalSettingsBtn').textContent = aiState.connected ? 'Quản lý' : 'Kết nối API';

    if (running) {
      $('translationTime').textContent = aiState.connected
        ? `Streaming · AI ${info.shortLabel}`
        : 'Streaming · Free on-device';
    }
  }

  function syncAiModalControls() {
    const info = AI_PROVIDERS[modalProvider] || AI_PROVIDERS.gemini;
    document.querySelectorAll('#aiProviders .ai-provider').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.provider === modalProvider);
    });
    document.querySelectorAll('#aiStyles .ai-style').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.style === modalStyle);
    });
    $('aiEndpointWrap').classList.toggle('hidden', modalProvider !== 'custom');
    $('aiKeyInput').placeholder = info.placeholder;

    const keepingSameProvider = aiState.connected && aiState.provider === modalProvider && Boolean(aiState.rawKey);
    $('aiSavedKeyHint').textContent = keepingSameProvider
      ? `Đang dùng key đã lưu cục bộ (${aiState.maskedKey}). Để trống ô trên nếu chỉ muốn đổi phong cách hoặc cài đặt dự phòng.`
      : 'Chưa lưu key cho nhà cung cấp này. Bạn có thể lấy Gemini hoặc Groq API Key miễn phí, hoặc đóng lại để dùng chế độ mặc định.';
  }

  function openAiModal(show) {
    if (show) {
      modalProvider = aiState.provider;
      modalStyle = aiState.style;
      $('aiEndpointInput').value = aiState.endpoint || '';
      $('aiKeyInput').value = '';
      $('aiKeyInput').type = 'password';
      $('toggleAiKeyBtn').textContent = 'Hiện';
      $('aiFallbackToggle').checked = aiState.autoFallback;
      $('disconnectAiBtn').classList.toggle('hidden', !aiState.connected);
      $('saveAiBtn').textContent = aiState.connected ? 'Cập nhật cấu hình AI' : 'Lưu & Kết nối AI';
      syncAiModalControls();
    }
    $('aiModal').classList.toggle('hidden', !show);
  }

  // ===== Live Controls, Route & Echo Guard Rendering =====
  function renderControlsState() {
    const micSupported = Engine.isSpeechRecognitionSupported();
    $('modeMicBtn').classList.toggle('active', prefs.inputMode === 'mic');
    $('modeDemoBtn').classList.toggle('active', prefs.inputMode === 'demo');
    $('modeMicBtn').title = micSupported
      ? 'Nghe trực tiếp từ micro bằng Web Speech API'
      : 'Trình duyệt chưa hỗ trợ Web Speech API';

    $('inputName').textContent = prefs.inputMode === 'mic' ? 'Live microphone' : 'Demo scenario';
    $('pipeListenSub').textContent = prefs.inputMode === 'mic' ? 'Web Speech Mic' : `Demo · ${prefs.activeMode}`;

    document.querySelectorAll('.modes .mode').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === prefs.activeMode);
    });

    const dir = getDirectionInfo(prefs.direction);
    $('directionLabel').textContent = dir.label;
    $('directionSub').textContent = dir.sub;
    $('settingsLangPairDesc').textContent = dir.settingsDesc;

    $('outputName').textContent = prefs.outputDevice;
    $('pipePlaySub').textContent = prefs.outputDevice;
    $('settingsAudioDeviceDesc').textContent = `${prefs.outputDevice} · ${prefs.outputDetail}`;

    const isSpeaker = Engine.isSpeakerOutput(prefs.outputDevice);
    $('echoBanner').classList.toggle('hidden', !isSpeaker);

    renderDeviceList();

    document.querySelectorAll('#speedPills .speed-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.speed === prefs.ttsSpeed);
    });

    const speedLabels = {
      '0.9': 'Tốc độ đọc 0.9x · Chậm rõ dễ nghe',
      '1.0': 'Tốc độ đọc 1.0x · Tiêu chuẩn',
      '1.15': 'Tốc độ đọc 1.15x · Nhanh gọn tự nhiên',
      '1.25': 'Tốc độ đọc 1.25x · Nhịp phiên dịch nhanh',
      '1.4': 'Tốc độ đọc 1.4x · Cực nhanh bắt kịp tốc độ nói',
      auto: 'Chế độ Auto (Nhanh) · Mặc định 1.18x và tự tăng tốc lên 1.2x–1.45x khi có nhiều câu liên tiếp'
    };
    $('settingsSpeedDesc').textContent = speedLabels[prefs.ttsSpeed] || speedLabels.auto;
    $('saveHistoryToggle').checked = prefs.saveHistory;
    $('welcomeVoiceToggle').checked = prefs.welcomeVoice !== false;
    $('neuralVoiceToggle').checked = prefs.neuralVoice !== false;
    $('voiceFocusToggle').checked = prefs.voiceFocus !== false;

    const focusOn = prefs.voiceFocus !== false;
    $('voiceFocusChip').classList.toggle('active', focusOn);
    $('voiceFocusLabel').textContent = focusOn ? 'Tập trung 1 giọng' : 'Nghe mọi giọng';

    const maxSepOn = prefs.maxSeparation !== false;
    $('maxSepChip').classList.toggle('active', maxSepOn);
    $('maxSepLabel').textContent = maxSepOn ? 'Tách Loa/Mic tối đa' : 'Tách Loa/Mic cơ bản';
    $('maxSeparationToggle').checked = maxSepOn;
    $('fast1sSegmentToggle').checked = prefs.fast1sSegment !== false;

    document.querySelectorAll('#voiceGenderPills .speed-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.voiceGender === (prefs.voiceGender || 'female'));
    });

    if (typeof Engine.setVoicePersona === 'function') {
      Engine.setVoicePersona(prefs.voiceGender || 'female');
    }
    if (typeof Engine.setNeuralVoiceEnabled === 'function') {
      Engine.setNeuralVoiceEnabled(prefs.neuralVoice !== false);
    }
    if (typeof Engine.setMaxSeparationEnabled === 'function') {
      Engine.setMaxSeparationEnabled(maxSepOn);
    }
    if (typeof Engine.setOutputRouting === 'function') {
      Engine.setOutputRouting({
        deviceId: prefs.outputDeviceId || '',
        isSpeaker: Engine.isSpeakerOutput(prefs.outputDevice)
      });
    }

    $('liveDisclaimer').textContent =
      prefs.inputMode === 'mic'
        ? '✦ Đang chọn Mic thật (Web Speech API). Âm thanh không được lưu trữ; toàn bộ bản dịch offline & kho từ vựng chạy ngay trên thiết bị.'
        : `✦ Đang ở chế độ Demo (${prefs.activeMode}) để trải nghiệm nhanh không cần nói. Chuyển sang Mic thật bất cứ lúc nào trên thanh điều khiển.`;
  }

  function renderDeviceList() {
    const container = $('deviceList');
    if (!container) return;

    const list =
      hasRealAudioDevices && discoveredAudioOutputs.length > 0
        ? discoveredAudioOutputs.map(dev => ({
            deviceId: dev.deviceId,
            label: dev.label,
            detail: dev.isSpeaker
              ? 'Loa ngoài (Tự bật Echo Guard)'
              : dev.isBluetooth
                ? 'Bluetooth · Thiết bị thật'
                : 'Đầu ra âm thanh trên thiết bị',
            tag: dev.tag || 'REAL DEVICE',
            isSpeaker: Boolean(dev.isSpeaker)
          }))
        : FALLBACK_DEVICES;

    container.innerHTML = list
      .map(dev => {
        const selected = dev.label === prefs.outputDevice;
        return `<button class="${selected ? 'selected' : ''}" type="button" data-device="${escapeHtml(dev.label)}" data-detail="${escapeHtml(dev.detail)}" data-device-id="${escapeHtml(dev.deviceId)}">
          <span>◒</span>
          <p>
            <b>${escapeHtml(dev.label)} <span class="device-tag">${escapeHtml(dev.tag)}</span></b>
            <small>${escapeHtml(dev.detail)}</small>
          </p>
          <em>${selected ? '✓' : ''}</em>
        </button>`;
      })
      .join('');
  }

  function renderPermissionsCard(perms) {
    const listEl = $('permList');
    const summaryEl = $('permSummaryText');
    const btnEl = $('grantAllPermsBtn');
    if (!listEl || !perms) return;

    const badgeMeta = {
      granted: { cls: 'perm-granted', text: 'Đã cấp' },
      prompt: { cls: 'perm-prompt', text: 'Chưa cấp' },
      denied: { cls: 'perm-denied', text: 'Bị chặn' },
      unsupported: { cls: 'perm-unsupported', text: 'Không hỗ trợ' }
    };

    const order = ['microphone', 'devices', 'wakeLock', 'storage', 'notifications'];
    const items = order.map(k => perms[k]).filter(Boolean);
    const grantedCount = items.filter(i => i.state === 'granted').length;
    const deniedCount = items.filter(i => i.state === 'denied').length;

    listEl.innerHTML = items
      .map(item => {
        const meta = badgeMeta[item.state] || badgeMeta.unsupported;
        return `<div class="perm-item" data-perm-key="${escapeHtml(item.key)}">
          <div>
            <strong>${escapeHtml(item.label)}</strong>
            <small>${escapeHtml(item.detail)}</small>
          </div>
          <span class="perm-badge ${meta.cls}">${escapeHtml(meta.text)}</span>
        </div>`;
      })
      .join('');

    if (summaryEl) {
      summaryEl.textContent =
        deniedCount > 0
          ? `Đã cấp ${grantedCount}/${items.length} quyền · Có ${deniedCount} quyền đang bị chặn trong cài đặt trình duyệt`
          : grantedCount === items.length
            ? `Đã cấp đầy đủ ${grantedCount}/${items.length} quyền thiết bị · EarFlow sẵn sàng tối đa`
            : `Đã cấp ${grantedCount}/${items.length} quyền · Bấm nút bên cạnh hoặc Activate translation (Mic thật) để tự động cấp tất cả`;
    }

    if (btnEl && !grantingPermissions) {
      btnEl.disabled = false;
      btnEl.textContent = grantedCount === items.length ? 'Kiểm tra lại quyền' : 'Cấp tất cả quyền';
    }
  }

  async function refreshPermissionsAndDevices() {
    try {
      const scan = await Engine.enumerateAudioDevices();
      discoveredAudioOutputs = scan.audioOutputs || [];
      hasRealAudioDevices = Boolean(scan.hasRealDevices);
      renderDeviceList();
    } catch {
      // Keep fallback devices
    }

    try {
      latestPermissions = await Engine.queryAllDevicePermissions();
      renderPermissionsCard(latestPermissions);
    } catch {
      // Non-fatal
    }
  }

  async function grantAllPermissionsInteractive({ showToast = true } = {}) {
    if (grantingPermissions) return null;
    grantingPermissions = true;
    const btnEl = $('grantAllPermsBtn');
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Đang cấp quyền...';
    }

    try {
      const result = await Engine.requestAllDevicePermissions({
        captureProfile: 'clean',
        forceEchoCancel: Engine.isSpeakerOutput(prefs.outputDevice)
      });
      discoveredAudioOutputs = result.audioOutputs || [];
      hasRealAudioDevices = Boolean(result.hasRealDevices);
      latestPermissions = result.permissions;
      renderDeviceList();
      renderPermissionsCard(latestPermissions);
      renderControlsState();
      if (showToast && result.summary) {
        toast(result.summary);
      }
      return result;
    } catch {
      if (showToast) {
        toast('Không thể hoàn tất xin quyền thiết bị. Bạn vẫn có thể dùng chế độ Demo.');
      }
      return null;
    } finally {
      grantingPermissions = false;
      if (latestPermissions) {
        renderPermissionsCard(latestPermissions);
      } else if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = 'Cấp tất cả quyền';
      }
    }
  }

  async function bootstrapDevicePermissions() {
    // Non-blocking startup permission & persistent storage check
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        const already =
          typeof navigator.storage.persisted === 'function' ? await navigator.storage.persisted() : false;
        if (!already) {
          await navigator.storage.persist();
        }
      }
    } catch {
      // Ignore silent storage persistence refusal
    }

    await refreshPermissionsAndDevices();

    if (!permissionWatchersBound) {
      permissionWatchersBound = true;
      Engine.attachPermissionListeners(() => {
        refreshPermissionsAndDevices();
      }).catch(() => {});

      if (navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
        navigator.mediaDevices.addEventListener('devicechange', async () => {
          const prevCount = discoveredAudioOutputs.length;
          await refreshPermissionsAndDevices();
          if (hasRealAudioDevices && discoveredAudioOutputs.length !== prevCount) {
            toast(`Đã cập nhật danh sách thiết bị âm thanh (${discoveredAudioOutputs.length} đầu ra)`);
          }
        });
      }
    }
  }

  function updatePipelineStep(stepId, state, msText, subText) {
    const el = $(stepId);
    if (!el) return;
    el.classList.remove('done', 'active-step');
    if (state === 'done') el.classList.add('done');
    if (state === 'active') el.classList.add('active-step');
    const msEl = el.querySelector('b');
    if (msEl && msText !== undefined) msEl.textContent = msText;
    const subEl = el.querySelector('small');
    if (subEl && subText !== undefined) subEl.textContent = subText;
  }

  function updateLatencySummary() {
    if (!latencySamples.length) {
      $('avgLatency').textContent = '—';
      $('latencyStatus').textContent = 'awaiting first phrase';
      return;
    }
    const avg = latencySamples.reduce((sum, v) => sum + v, 0) / latencySamples.length;
    $('avgLatency').textContent = avg < 1000 ? `${Math.round(avg)} ms` : `${(avg / 1000).toFixed(2)} sec`;
    $('latencyStatus').textContent =
      avg <= 800 ? 'ultra fast · on-device' : avg <= 2200 ? 'within target' : 'network dependent';
  }

  // ===== Quick Glossary & Live Feed Rendering =====
  function renderSessionGlossary(currentHits = []) {
    const container = $('sessionGlossaryList');
    if (!container) return;

    currentHits.forEach(hit => {
      if (hit && hit.en) {
        sessionGlossaryMap.set(hit.id || hit.en.toLowerCase(), hit);
      }
    });

    let items = [];
    if (currentHits.length > 0) {
      const currentIds = new Set(currentHits.map(h => h.id || h.en.toLowerCase()));
      const previous = Array.from(sessionGlossaryMap.values()).filter(
        h => !currentIds.has(h.id || h.en.toLowerCase())
      );
      items = [...currentHits, ...previous.reverse()].slice(0, 6);
    } else if (sessionGlossaryMap.size > 0) {
      items = Array.from(sessionGlossaryMap.values()).reverse().slice(0, 6);
    } else {
      // Seed initial glossary preview matching the standby sample sentence
      const initialHits = Engine.findGlossaryHits(lastPhrase.source, getMergedVocab());
      items = initialHits.length > 0 ? initialHits.slice(0, 4) : getMergedVocab().slice(0, 3);
    }

    if (!items.length) {
      container.innerHTML = '<div class="empty-state">Các thuật ngữ khớp từ câu nói sẽ hiện tại đây.</div>';
      return;
    }

    container.innerHTML = items
      .map(item => {
        const isSaved = Boolean(vocabFlags[item.id] && vocabFlags[item.id].saved);
        return `<button type="button" data-glossary-id="${escapeHtml(item.id)}" data-glossary-en="${escapeHtml(item.en)}" title="Bấm để nghe phát âm & lưu vào Vocabulary">
          <b>${escapeHtml(item.en)}</b>
          <span>${escapeHtml(item.vi)}</span>
          <em>${isSaved ? '★' : '＋'}</em>
        </button>`;
      })
      .join('');
  }

  function renderLiveFeed() {
    const container = $('liveFeedList');
    const countEl = $('liveFeedCount');
    if (countEl) {
      countEl.textContent = `${liveFeedItems.length} câu gần nhất`;
    }
    if (!container) return;

    if (!liveFeedItems.length) {
      container.innerHTML =
        '<div class="empty-state">Bấm <strong>Bắt đầu dịch liên tục</strong> để bắt đầu ghi nhận 5 câu dịch mới nhất tại đây.</div>';
      return;
    }

    container.innerHTML = liveFeedItems
      .map(
        item => `<div class="feed-item">
          <div class="feed-meta">
            <strong>${escapeHtml(item.sourceLang.toUpperCase())} → ${escapeHtml(item.targetLang.toUpperCase())}</strong>
            <span>${escapeHtml(item.engineLabel)} · ${escapeHtml(formatLatency(item.latencyMs))} · ${escapeHtml(item.timeLabel)}</span>
          </div>
          <p>${escapeHtml(item.translation)}</p>
          <small>${escapeHtml(item.source)}</small>
        </div>`
      )
      .join('');
  }

  // ===== Audio Playback with Full-Duplex & Smart Echo Guard =====
  function playWithEchoGuard(
    text,
    lang,
    { interrupt = false, notify = false, label = 'Playing', pauseMicOnSpeaker = false } = {}
  ) {
    if (!text) return;
    const isSpeaker = Engine.isSpeakerOutput(prefs.outputDevice);
    const shouldPauseMic = Boolean(pauseMicOnSpeaker && isSpeaker);
    const speakBtn = $('speakBtn');
    const playStart = Date.now();

    if (notify) {
      toast(label === 'source' ? 'Đang phát lại câu gốc' : 'Đang phát bản dịch');
    }

    Engine.speakText(
      text,
      lang,
      prefs.ttsSpeed,
      effectiveRate => {
        if (shouldPauseMic && speechListener && speechListener.isActive()) {
          speechListener.pauseForEcho();
          $('sourceClarity').textContent = '🛡 Echo Guard · Tạm ngắt mic';
        }
        if (speakBtn) speakBtn.classList.add('playing');
        const rateTxt = effectiveRate.toFixed(2).replace(/\.00$/, '');
        $('playingState').textContent =
          running && !shouldPauseMic
            ? `◖ Đang đọc (${rateTxt}x) · Mic vẫn nghe`
            : `◖ Playing (${rateTxt}x)`;
        updatePipelineStep('pipePlay', 'active', formatLatency(Date.now() - playStart), prefs.outputDevice);
      },
      () => {
        if (speakBtn) speakBtn.classList.remove('playing');
        $('playingState').textContent = running ? '◖ Listening continuously' : '◖ Standby';
        updatePipelineStep('pipePlay', 'done', formatLatency(Date.now() - playStart), prefs.outputDevice);
        if (shouldPauseMic && speechListener && speechListener.isActive()) {
          speechListener.resumeAfterEcho();
          $('sourceClarity').textContent = '🎙 Đang nghe lại...';
        }
      },
      { interrupt }
    );
  }

  function renderInlineStreamHistory(includeLatestInSource = false) {
    const srcEl = $('sourceHistoryInline');
    const trEl = $('translationHistoryInline');
    if (srcEl) {
      const srcPrev = includeLatestInSource
        ? sessionCommittedHistory.slice(-3)
        : sessionCommittedHistory.slice(0, -1).slice(-3);
      if (srcPrev.length > 0) {
        srcEl.innerHTML = srcPrev
          .map(item => `<div class="stream-prev-item">${escapeHtml(item.source)}</div>`)
          .join('');
        srcEl.classList.remove('hidden');
      } else {
        srcEl.innerHTML = '';
        srcEl.classList.add('hidden');
      }
    }
    if (trEl) {
      const trPrev = sessionCommittedHistory.slice(0, -1).slice(-3);
      if (trPrev.length > 0) {
        trEl.innerHTML = trPrev
          .map(item => `<div class="stream-prev-item">${escapeHtml(item.translation)}</div>`)
          .join('');
        trEl.classList.remove('hidden');
      } else {
        trEl.innerHTML = '';
        trEl.classList.add('hidden');
      }
    }
  }

  function clearOrderedTtsState() {
    if (ttsSeqGapTimer) {
      clearTimeout(ttsSeqGapTimer);
      ttsSeqGapTimer = null;
    }
    pendingTtsBySeq.clear();
  }

  function flushSpeakEntry(entry) {
    if (!entry || entry.skip || !entry.text) return;
    latestSpokenSeq = Math.max(latestSpokenSeq, entry.seq || 0);
    playWithEchoGuard(entry.text, entry.lang, {
      interrupt: false,
      notify: false,
      pauseMicOnSpeaker: false
    });
  }

  function drainOrderedTts(expectedSessToken) {
    if (!running || expectedSessToken !== sessionToken) return;

    // 1. Flush any contiguous sequence ready from nextExpectedTtsSeq
    while (pendingTtsBySeq.has(nextExpectedTtsSeq)) {
      const entry = pendingTtsBySeq.get(nextExpectedTtsSeq);
      pendingTtsBySeq.delete(nextExpectedTtsSeq);
      nextExpectedTtsSeq++;
      flushSpeakEntry(entry);
    }

    // 2. Flush any late straggler (seq < nextExpectedTtsSeq) so zero sentences are ever dropped
    const stragglers = [];
    pendingTtsBySeq.forEach((_, key) => {
      if (key < nextExpectedTtsSeq) stragglers.push(key);
    });
    if (stragglers.length > 0) {
      stragglers.sort((a, b) => a - b);
      for (let i = 0; i < stragglers.length; i++) {
        const k = stragglers[i];
        const entry = pendingTtsBySeq.get(k);
        pendingTtsBySeq.delete(k);
        flushSpeakEntry(entry);
      }
    }

    if (ttsSeqGapTimer) {
      clearTimeout(ttsSeqGapTimer);
      ttsSeqGapTimer = null;
    }

    // 3. If newer sentences finished faster while an earlier sentence is still in-flight, wait up to 850ms
    if (pendingTtsBySeq.size > 0) {
      ttsSeqGapTimer = setTimeout(() => {
        ttsSeqGapTimer = null;
        if (!running || expectedSessToken !== sessionToken || pendingTtsBySeq.size === 0) return;
        const keys = Array.from(pendingTtsBySeq.keys()).sort((a, b) => a - b);
        const minReady = keys[0];
        if (minReady > nextExpectedTtsSeq) {
          nextExpectedTtsSeq = minReady;
        }
        drainOrderedTts(expectedSessToken);
      }, 850);
    }
  }

  function enqueueOrderedTts(seq, mySessToken, { text, lang, skip = false }) {
    if (!running || mySessToken !== sessionToken) return;
    pendingTtsBySeq.set(seq, { seq, text, lang, skip: Boolean(skip) });
    drainOrderedTts(mySessToken);
  }

  // ===== Core Utterance Pipeline (Concurrent Zero-Drop Full-Duplex) =====
  async function processUtterance({ text, langHint = 'auto', confidence = 0.96, recogMs = 180, alternatives = [] }) {
    const clean = String(text || '').trim();
    if (!clean) return;

    const mySeq = ++processSeq;
    const mySessionToken = sessionToken;
    const forcedSource =
      prefs.direction === 'en-vi' ? 'en' : prefs.direction === 'vi-en' ? 'vi' : 'auto';
    const detectedSource = forcedSource === 'auto' ? Engine.detectLanguage(clean) : forcedSource;
    const targetLang = detectedSource === 'en' ? 'vi' : 'en';

    // Adapt auto ASR recognizer language hint when a clear multi-word sentence is detected
    if (prefs.direction === 'auto' && speechListener && typeof speechListener.setAutoLangHint === 'function') {
      const srcWords = clean.split(/\s+/).filter(Boolean);
      const hasViDiacritics =
        /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i.test(clean);
      if (detectedSource === 'vi' && srcWords.length >= 3 && hasViDiacritics) {
        speechListener.setAutoLangHint('vi');
      } else if (detectedSource === 'en' && srcWords.length >= 4 && !hasViDiacritics) {
        speechListener.setAutoLangHint('en');
      }
    }

    // Stage 1 & 2 UI updates
    renderInlineStreamHistory(true);
    $('sourceText').textContent = clean;
    $('sourceFlag').textContent = detectedSource.toUpperCase();
    $('sourceFlag').classList.toggle('vi', detectedSource === 'vi');
    $('targetFlag').textContent = targetLang.toUpperCase();
    $('targetFlag').classList.toggle('vi', targetLang === 'vi');
    $('sourceClarity').textContent = `${Math.round(confidence * 100)}% clear`;
    $('sourceLanguage').textContent = `${detectedSource === 'en' ? 'English' : 'Vietnamese'} · just now`;

    updatePipelineStep('pipeListen', 'done', '0.1s', prefs.inputMode === 'mic' ? 'Live mic' : `Demo · ${prefs.activeMode}`);
    updatePipelineStep('pipeRecog', 'done', formatLatency(recogMs), `${detectedSource.toUpperCase()} · ${Math.round(confidence * 100)}%`);
    updatePipelineStep('pipeTrans', 'active', '...', aiState.connected ? `AI · ${(AI_PROVIDERS[aiState.provider] || AI_PROVIDERS.gemini).shortLabel}` : 'On-device');
    $('pipelineStatusBadge').textContent = '● Translating';

    const recentContext = liveFeedItems
      .slice(0, 3)
      .reverse()
      .map(item => ({ source: item.source, translation: item.translation }));

    const result = await Engine.translateSegment({
      text: clean,
      sourceLang: forcedSource,
      targetLang,
      aiConfig: aiState,
      vocabList: getMergedVocab(),
      mode: prefs.activeMode,
      recentContext,
      asrAlternatives: Array.isArray(alternatives) ? alternatives : []
    });

    if (!running || mySessionToken !== sessionToken) return;

    const isNewestForHero = mySeq >= latestDisplayedSeq;
    if (isNewestForHero) {
      latestDisplayedSeq = mySeq;
    }

    const totalLatencyMs = Math.max(10, recogMs + (result.latencyMs || 0));
    latencySamples.push(totalLatencyMs);
    if (latencySamples.length > 30) latencySamples.shift();

    const nowIso = new Date().toISOString();
    const record = {
      seq: mySeq,
      source: clean,
      translation: result.translatedText,
      sourceLang: result.sourceLang,
      targetLang: result.targetLang,
      tier: result.tier,
      engineLabel: result.engineLabel,
      latencyMs: totalLatencyMs,
      timestamp: nowIso,
      timeLabel: formatClockTime(nowIso)
    };

    sessionCommittedHistory.push(record);
    sessionCommittedHistory.sort((a, b) => (a.seq || 0) - (b.seq || 0));
    if (sessionCommittedHistory.length > 30) {
      sessionCommittedHistory.splice(0, sessionCommittedHistory.length - 30);
    }

    if (isNewestForHero) {
      $('translationText').textContent = result.translatedText;
      const prevEl = $('interimPreviewText');
      if (prevEl) {
        prevEl.textContent = '';
        prevEl.classList.add('hidden');
      }
      $('sourceFlag').textContent = result.sourceLang.toUpperCase();
      $('sourceFlag').classList.toggle('vi', result.sourceLang === 'vi');
      $('targetFlag').textContent = result.targetLang.toUpperCase();
      $('targetFlag').classList.toggle('vi', result.targetLang === 'vi');

      $('translatingEngineLabel').textContent = result.engineLabel;
      updatePipelineStep('pipeTrans', 'done', formatLatency(result.latencyMs), result.engineLabel);
      updateLatencySummary();

      if (result.usedFallback) {
        $('pipelineStatusBadge').textContent = '● Fallback OK';
        $('translationTime').textContent = `Fallback · ${result.engineLabel}`;
        const nowTs = Date.now();
        if (nowTs - lastFallbackToastAt > 25000) {
          lastFallbackToastAt = nowTs;
          toast(`AI tạm chậm/bận (${result.fallbackReason}) → Tự chuyển mượt sang ${result.engineLabel}`);
        }
      } else if (result.error) {
        $('pipelineStatusBadge').textContent = '● AI Error';
        $('translationTime').textContent = result.fallbackReason || 'Lỗi AI';
        toast(`Lỗi AI: ${result.fallbackReason}`);
      } else {
        $('pipelineStatusBadge').textContent = '● Stable';
        $('translationTime').textContent = `${result.engineLabel} · ${formatLatency(result.latencyMs)}`;
      }

      lastPhrase = {
        source: clean,
        translation: result.translatedText,
        sourceLang: result.sourceLang,
        targetLang: result.targetLang,
        tier: result.tier
      };
    }

    renderInlineStreamHistory(false);

    if (currentSession) {
      currentSession.phrases.push(record);
      currentSession.phrases.sort((a, b) => (a.seq || 0) - (b.seq || 0));
    }

    liveFeedItems.push(record);
    liveFeedItems.sort((a, b) => (b.seq || 0) - (a.seq || 0));
    if (liveFeedItems.length > 5) liveFeedItems.length = 5;
    renderLiveFeed();
    renderSessionGlossary(result.glossaryHits);
    syncSpeechContextHints();

    enqueueOrderedTts(mySeq, mySessionToken, {
      text: result.translatedText,
      lang: result.targetLang,
      skip: Boolean(result.error || !result.translatedText)
    });
  }

  // ===== Live Session Lifecycle (Mic & Demo) =====
  function tickSessionClock() {
    elapsedSeconds++;
    $('sessionTime').textContent = formatTimeMMSS(elapsedSeconds);
  }

  function clearInterimPreview() {
    if (interimPreviewTimer) {
      clearTimeout(interimPreviewTimer);
      interimPreviewTimer = null;
    }
    interimPreviewSeq++;
    lastPreviewSource = '';
    const prevEl = $('interimPreviewText');
    if (prevEl) {
      prevEl.textContent = '';
      prevEl.classList.add('hidden');
    }
  }

  function clearFragmentBuffer() {
    clearInterimPreview();
    if (fragmentCoalesceTimer) {
      clearTimeout(fragmentCoalesceTimer);
      fragmentCoalesceTimer = null;
    }
    fragmentBufferText = '';
    fragmentBufferLang = 'auto';
    fragmentBufferConf = 0.94;
  }

  function syncSpeechContextHints() {
    if (!speechListener || typeof speechListener.setContextHints !== 'function') return;
    const words = [];
    liveFeedItems.slice(0, 4).forEach(item => {
      String(item.source || '')
        .split(/\s+/)
        .forEach(w => {
          if (w.length >= 3) words.push(w);
        });
    });
    sessionGlossaryMap.forEach(entry => {
      if (entry && entry.en) {
        entry.en.split(/\s+/).forEach(w => {
          if (w.length >= 3) words.push(w);
        });
      }
    });
    speechListener.setContextHints(words);
  }

  function flushFragmentBuffer() {
    if (fragmentCoalesceTimer) {
      clearTimeout(fragmentCoalesceTimer);
      fragmentCoalesceTimer = null;
    }
    const pending = fragmentBufferText.trim();
    const langHint = fragmentBufferLang;
    const confidence = fragmentBufferConf;
    fragmentBufferText = '';
    if (pending && running) {
      processUtterance({
        text: pending,
        langHint,
        confidence,
        recogMs: 220
      });
    }
  }

  function stopCaptureDrivers() {
    clearFragmentBuffer();
    clearOrderedTtsState();
    if (demoTimer) {
      clearTimeout(demoTimer);
      demoTimer = null;
    }
    if (speechListener) {
      speechListener.stop();
      speechListener = null;
    }
    if (typeof Engine.stopAcousticSeparation === 'function') {
      Engine.stopAcousticSeparation();
    }
  }

  function runDemoStep() {
    if (!running || prefs.inputMode !== 'demo') return;
    const scenarioList = Engine.DEMO_SCENARIOS[prefs.activeMode] || Engine.DEMO_SCENARIOS.Conversation;

    // Respect locked direction filter if user chose EN → VI or VI → EN
    const filteredList =
      prefs.direction === 'en-vi'
        ? scenarioList.filter(s => s.sourceLang === 'en')
        : prefs.direction === 'vi-en'
          ? scenarioList.filter(s => s.sourceLang === 'vi')
          : scenarioList;
    const pool = filteredList.length > 0 ? filteredList : scenarioList;
    const item = pool[demoIndex % pool.length];
    demoIndex++;

    processUtterance({
      text: item.source,
      langHint: item.sourceLang,
      confidence: 0.98,
      recogMs: 140
    });

    demoTimer = setTimeout(runDemoStep, 7500);
  }

  const STANDALONE_SHORT_RE =
    /^(?:hello|hi|hey|thanks|thank you|yes|no|ok|okay|sorry|bye|goodbye|xin chào|chào|chào bạn|cảm ơn|vâng|dạ|không|đúng rồi|tạm biệt)$/i;

  function startMicCapture() {
    speechListener = Engine.createSpeechListener({
      direction: prefs.direction,
      voiceFocus: prefs.voiceFocus !== false,
      liveSegmenter: prefs.fast1sSegment !== false,
      onInterim(interimText, langHint) {
        if (!running) return;
        const trimmedInterim = String(interimText || '').trim();
        if (!trimmedInterim) return;

        // Throttle DOM paints to <= ~13fps and skip duplicate interim text to eliminate mobile UI lag
        const nowMs = Date.now();
        if (trimmedInterim !== lastInterimDomText && nowMs - lastInterimDomAt >= 75) {
          lastInterimDomAt = nowMs;
          lastInterimDomText = trimmedInterim;
          renderInlineStreamHistory(true);
          $('sourceText').textContent = `${trimmedInterim}…`;
          $('sourceFlag').textContent = langHint.toUpperCase();
          $('sourceFlag').classList.toggle('vi', langHint === 'vi');
          $('sourceClarity').textContent = '🎙 Đang nhận dạng...';
          updatePipelineStep('pipeRecog', 'active', 'live', `${langHint.toUpperCase()} · interim`);
        }

        // Instant zero-network offline predictive draft into dedicated sub-line (never overwrites #translationText!)
        const wordCount = trimmedInterim.split(/\s+/).filter(Boolean).length;
        if (prefs.fast1sSegment !== false && wordCount >= 5 && trimmedInterim !== lastPreviewSource) {
          lastPreviewSource = trimmedInterim;
          if (interimPreviewTimer) clearTimeout(interimPreviewTimer);
          const myPrevSeq = ++interimPreviewSeq;
          const seqAtStart = processSeq;
          const mySessTok = sessionToken;
          interimPreviewTimer = setTimeout(async () => {
            interimPreviewTimer = null;
            if (!running || mySessTok !== sessionToken || myPrevSeq !== interimPreviewSeq || processSeq !== seqAtStart) {
              return;
            }
            const forcedSource =
              prefs.direction === 'en-vi' ? 'en' : prefs.direction === 'vi-en' ? 'vi' : 'auto';
            const detected = forcedSource === 'auto' ? Engine.detectLanguage(trimmedInterim) : forcedSource;
            const tgt = detected === 'en' ? 'vi' : 'en';
            const previewRes = await Engine.translateSegment({
              text: trimmedInterim,
              sourceLang: forcedSource,
              targetLang: tgt,
              aiConfig: { connected: false },
              vocabList: getMergedVocab(),
              mode: prefs.activeMode,
              localOnly: true
            });
            if (
              !running ||
              mySessTok !== sessionToken ||
              myPrevSeq !== interimPreviewSeq ||
              processSeq !== seqAtStart ||
              !previewRes ||
              !previewRes.translatedText
            ) {
              return;
            }
            const prevEl = $('interimPreviewText');
            if (prevEl) {
              prevEl.textContent = `⚡ ${previewRes.translatedText}…`;
              prevEl.classList.remove('hidden');
            }
          }, 380);
        }
      },
      onFinal(finalText, langHint, confidence, alternatives) {
        if (!running) return;
        clearInterimPreview();
        lastInterimDomText = '';
        const normalizedFinal = String(finalText || '').normalize('NFC').toLowerCase();
        if (
          Date.now() - sessionStartedAtMs < 6500 &&
          (normalizedFinal.includes('chào mừng đến earflow') ||
            normalizedFinal.includes('chao mung den earflow') ||
            normalizedFinal.includes('ứng dụng phiên dịch cho người việt'))
        ) {
          return;
        }
        // Full-Duplex 4-stage phonetic & cross-language anti-echo: filter TTS bleed without pausing mic
        if (
          typeof Engine.isLikelyTtsEcho === 'function' &&
          Engine.isLikelyTtsEcho(finalText, {
            confidence: confidence || 0.94,
            maxSeparation: prefs.maxSeparation !== false
          })
        ) {
          return;
        }

        const combinedText = fragmentBufferText ? `${fragmentBufferText} ${finalText}`.trim() : finalText;
        const words = combinedText.trim().split(/\s+/).filter(Boolean);
        // Only buffer single-word dangling fragments (<= 1 word); never delay or merge 2+ word fast phrases
        const isShortFragment =
          prefs.voiceFocus !== false &&
          words.length <= 1 &&
          !/[.?!…]$/.test(combinedText) &&
          !STANDALONE_SHORT_RE.test(combinedText.trim());

        if (isShortFragment) {
          fragmentBufferText = combinedText;
          fragmentBufferLang = langHint;
          fragmentBufferConf = confidence || 0.94;
          if (fragmentCoalesceTimer) clearTimeout(fragmentCoalesceTimer);
          fragmentCoalesceTimer = setTimeout(flushFragmentBuffer, 220);
          return;
        }

        clearFragmentBuffer();
        processUtterance({
          text: combinedText,
          langHint,
          confidence: confidence || 0.94,
          recogMs: 220,
          alternatives: Array.isArray(alternatives) ? alternatives : []
        });
      },
      onStatus(status, detail) {
        if (!running) return;
        if (status === 'listening') {
          $('sourceClarity').textContent = `🎙 Đang nghe (${detail})`;
          $('playingState').textContent = '◖ Listening continuously';
          updatePipelineStep('pipeListen', 'active', 'live', detail);
        } else if (status === 'paused-echo') {
          $('sourceClarity').textContent = '🛡 Echo Guard · Tạm ngắt mic';
        } else if (status === 'restarting') {
          $('sourceClarity').textContent = '↻ Tự nối lại mic...';
        }
      },
      onError(code, message) {
        toast(message);
        if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture' || code === 'unsupported') {
          // Graceful degrade to Demo mode prompt without crashing
          $('sourceClarity').textContent = '⚠ Mic chưa sẵn sàng';
          $('pipelineStatusBadge').textContent = '● Mic Blocked';
        }
      }
    });

    const ok = speechListener.start();
    if (!ok) {
      prefs.inputMode = 'demo';
      savePrefs();
      renderControlsState();
      runDemoStep();
    }
  }

  async function startSession() {
    if (running) {
      toast('Phiên dịch liên tục đang hoạt động');
      return;
    }

    running = true;
    const mySessionToken = ++sessionToken;
    latestDisplayedSeq = processSeq;
    latestSpokenSeq = processSeq;
    nextExpectedTtsSeq = processSeq + 1;
    clearOrderedTtsState();
    clearInterimPreview();
    lastInterimDomAt = 0;
    lastInterimDomText = '';
    sessionStartedAtMs = Date.now();
    elapsedSeconds = 0;
    demoIndex = 0;
    latencySamples = [];
    sessionGlossaryMap.clear();
    liveFeedItems = [];
    sessionCommittedHistory = [];
    renderInlineStreamHistory(false);
    renderLiveFeed();
    updateLatencySummary();

    if (typeof Engine.unlockAudioForSession === 'function') {
      Engine.unlockAudioForSession();
    }

    currentSession = {
      id: `sess-${Date.now()}`,
      startedAt: new Date().toISOString(),
      endedAt: null,
      durationSec: 0,
      mode: prefs.activeMode,
      inputMode: prefs.inputMode,
      direction: prefs.direction,
      outputDevice: prefs.outputDevice,
      phrases: []
    };

    $('sessionTime').textContent = '00:00';
    $('startLabel').textContent = 'Đang nghe & dịch liên tục';
    $('startIcon').textContent = '●';
    $('startBtn').disabled = true;
    $('stopBtn').classList.remove('hidden');
    $('heroStartHint').textContent = 'Đang nghe & dịch liên tục · Nói tiếng Anh hoặc tiếng Việt bất cứ lúc nào.';
    $('waveform').classList.add('active');
    $('playingState').textContent = '◖ Listening continuously';
    $('pipelineStatusBadge').textContent = '● Active';

    if (prefs.welcomeVoice !== false) {
      playWithEchoGuard(WELCOME_SPEECH_TEXT, 'vi', {
        interrupt: true,
        notify: false,
        label: 'welcome',
        pauseMicOnSpeaker: false
      });
    }

    const info = AI_PROVIDERS[aiState.provider] || AI_PROVIDERS.gemini;
    $('translationTime').textContent = aiState.connected
      ? `Streaming · AI ${info.shortLabel}`
      : 'Streaming · Free on-device';

    clearInterval(clockTimer);
    clockTimer = setInterval(tickSessionClock, 1000);

    if (prefs.inputMode === 'mic') {
      $('sourceClarity').textContent = '⚙ Đang tự động cấp quyền thiết bị...';
      await grantAllPermissionsInteractive({ showToast: false });
      if (!running || mySessionToken !== sessionToken) return;
      stopCaptureDrivers();
      startMicCapture();
      syncSpeechContextHints();
      if (prefs.maxSeparation !== false && typeof Engine.startAcousticSeparation === 'function') {
        Engine.startAcousticSeparation().catch(() => {});
      }
    } else {
      Engine.acquireWakeLock().then(() => refreshPermissionsAndDevices()).catch(() => {});
      runDemoStep();
    }

    if (!running || mySessionToken !== sessionToken) return;

    const dir = getDirectionInfo(prefs.direction);
    toast(
      aiState.connected
        ? `Bắt đầu · ${dir.label} · AI ${info.shortLabel} (${prefs.inputMode === 'mic' ? 'Mic thật' : 'Demo'})`
        : `Bắt đầu · ${dir.label} · Miễn phí trên máy (${prefs.inputMode === 'mic' ? 'Mic thật' : 'Demo'})`
    );
  }

  function endSession({ silent = false } = {}) {
    if (!running) return;
    running = false;
    sessionToken++;

    stopCaptureDrivers();
    Engine.stopSpeaking();
    Engine.releaseWakeLock().then(() => refreshPermissionsAndDevices()).catch(() => {});
    clearInterval(clockTimer);
    clockTimer = null;

    $('startLabel').textContent = 'Bắt đầu dịch liên tục';
    $('startIcon').textContent = '▶';
    $('startBtn').disabled = false;
    $('stopBtn').classList.add('hidden');
    $('heroStartHint').textContent = 'Bấm 1 chạm để bắt đầu nghe & dịch Anh ↔ Việt tự động (miễn phí, không cần API Key).';
    $('waveform').classList.remove('active');
    $('playingState').textContent = '◖ Standby';
    $('sourceClarity').textContent = 'Ready · Standby';
    $('pipelineStatusBadge').textContent = '● Ready';

    let savedCount = 0;
    if (currentSession) {
      currentSession.endedAt = new Date().toISOString();
      currentSession.durationSec = elapsedSeconds;
      savedCount = currentSession.phrases.length;
      if (prefs.saveHistory && savedCount > 0) {
        historySessions.unshift(currentSession);
        if (historySessions.length > 50) historySessions.length = 50;
        saveHistory();
        renderHistory();
      }
      currentSession = null;
    }

    if (!silent) {
      toast(
        prefs.saveHistory && savedCount > 0
          ? `Đã kết thúc phiên & lưu ${savedCount} câu vào History`
          : 'Đã kết thúc phiên dịch'
      );
    }
  }

  // ===== Vocabulary CRUD, Filters, Import/Export & Flashcards =====
  function addPersonalEntry({ en, vi, ipa = '', category = 'Personal', exampleEn = '', exampleVi = '' }) {
    const cleanEn = String(en || '').trim();
    const cleanVi = String(vi || '').trim();
    if (!cleanEn || !cleanVi) return { added: false, duplicate: false };

    const all = getMergedVocab();
    const existing = all.find(item => item.en.toLowerCase() === cleanEn.toLowerCase());
    if (existing) {
      vocabFlags[existing.id] = { ...(vocabFlags[existing.id] || {}), saved: true };
      saveVocabFlags();
      renderVocabulary();
      renderSessionGlossary();
      return { added: false, duplicate: true, entry: existing };
    }

    const entry = normalizeVocabEntry(
      {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        en: cleanEn,
        vi: cleanVi,
        ipa,
        pos: cleanEn.includes(' ') ? 'phrase' : 'word',
        cefr: 'Personal',
        category: category || 'Personal',
        exampleEn,
        exampleVi,
        source: 'Personal',
        license: 'User-owned'
      },
      userVocabEntries.length,
      true
    );

    userVocabEntries.unshift(entry);
    vocabFlags[entry.id] = { saved: true, needsReview: false };
    saveUserVocab();
    saveVocabFlags();
    renderVocabulary();
    renderSessionGlossary();
    return { added: true, duplicate: false, entry };
  }

  function updateVocabCounts() {
    const all = getMergedVocab();
    const counts = {
      all: all.length,
      saved: all.filter(w => w.saved).length,
      review: all.filter(w => w.needsReview).length,
      Work: all.filter(w => matchesCategoryFilter(w, 'Work')).length,
      Academic: all.filter(w => matchesCategoryFilter(w, 'Academic')).length,
      Idioms: all.filter(w => matchesCategoryFilter(w, 'Idioms')).length
    };

    const navCount = $('vocabNavCount');
    if (navCount) navCount.textContent = String(counts.all);

    document.querySelectorAll('#vocabFilters button').forEach(btn => {
      const f = btn.dataset.filter;
      btn.classList.toggle('active', f === activeVocabFilter);
      const b = btn.querySelector('b');
      if (b && Object.prototype.hasOwnProperty.call(counts, f)) {
        b.textContent = String(counts[f]);
      }
    });
  }

  function renderVocabulary() {
    updateVocabCounts();
    const table = $('vocabTable');
    if (!table) return;

    const list = getFilteredVocab();
    if (!list.length) {
      table.innerHTML =
        '<div class="vocab-row header"><div>English</div><div>Vietnamese</div><div>Source</div><div>Actions</div></div>' +
        '<div class="empty-state">Không tìm thấy từ vựng nào khớp với bộ lọc hiện tại. Bấm <strong>＋ Add word</strong> để thêm cụm từ cá nhân.</div>';
      return;
    }

    const rowsHtml = list
      .map(entry => {
        const ipaHtml = entry.ipa ? `<div class="vocab-ipa">${escapeHtml(entry.ipa)}</div>` : '';
        const exampleHtml = entry.exampleEn
          ? `<div class="vocab-example">“${escapeHtml(entry.exampleEn)}”</div>`
          : '';
        const deleteBtn = entry.isUser
          ? `<button type="button" class="icon-mini delete-word-btn" data-action="delete" data-id="${escapeHtml(entry.id)}" title="Xóa từ cá nhân">×</button>`
          : '';

        return `<div class="vocab-row" data-word-id="${escapeHtml(entry.id)}">
          <div class="vocab-main">
            <div class="vocab-en">${escapeHtml(entry.en)}</div>
            ${ipaHtml}
            ${exampleHtml}
          </div>
          <div>
            <div class="vocab-vi">${escapeHtml(entry.vi)}</div>
            <div class="vocab-badges">
              <span class="cefr-badge">${escapeHtml(entry.cefr)}</span>
              <span class="cat-badge">${escapeHtml(entry.category)}</span>
            </div>
          </div>
          <div class="source-tag">${escapeHtml(entry.source)}</div>
          <div class="vocab-row-actions">
            <button type="button" class="icon-mini speak-word-btn" data-action="speak" data-en="${escapeHtml(entry.en)}" title="Phát âm tiếng Anh">🔊</button>
            <button type="button" class="icon-mini star-btn ${entry.saved ? 'starred' : ''}" data-action="star" data-id="${escapeHtml(entry.id)}" title="Đánh dấu đã lưu">${entry.saved ? '★' : '☆'}</button>
            <button type="button" class="icon-mini review-btn ${entry.needsReview ? 'flagged' : ''}" data-action="review" data-id="${escapeHtml(entry.id)}" title="Đánh dấu cần ôn tập">⚑</button>
            ${deleteBtn}
          </div>
        </div>`;
      })
      .join('');

    table.innerHTML =
      '<div class="vocab-row header"><div>English</div><div>Vietnamese</div><div>Source</div><div>Actions</div></div>' +
      rowsHtml;
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportVocabularyJson() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const payload = {
      app: 'EarFlow',
      exportedAt: new Date().toISOString(),
      totalEntries: getMergedVocab().length,
      userEntries: userVocabEntries,
      flags: vocabFlags,
      entries: getMergedVocab()
    };
    triggerDownload(`earflow-vocabulary-${dateStamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast(`Đã xuất ${payload.totalEntries} từ vựng ra JSON`);
  }

  function csvCell(val) {
    let str = String(val == null ? '' : val);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportVocabularyCsv() {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const list = getMergedVocab();
    const header = ['en', 'vi', 'ipa', 'pos', 'cefr', 'category', 'exampleEn', 'exampleVi', 'source', 'saved', 'needsReview'];
    const lines = [header.join(',')];
    list.forEach(item => {
      lines.push(
        [
          item.en,
          item.vi,
          item.ipa,
          item.pos,
          item.cefr,
          item.category,
          item.exampleEn,
          item.exampleVi,
          item.source,
          item.saved ? '1' : '0',
          item.needsReview ? '1' : '0'
        ]
          .map(csvCell)
          .join(',')
      );
    });
    // Include UTF-8 BOM so Windows Excel renders Vietnamese diacritics cleanly
    triggerDownload(`earflow-vocabulary-${dateStamp}.csv`, `\uFEFF${lines.join('\r\n')}`, 'text/csv;charset=utf-8');
    toast(`Đã xuất ${list.length} từ vựng ra CSV`);
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    const cleaned = String(text || '').replace(/^\uFEFF/, '');

    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inQuotes) {
        if (ch === '"' && cleaned[i + 1] === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && cleaned[i + 1] === '\n') i++;
        row.push(cell.trim());
        if (row.some(v => v !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    row.push(cell.trim());
    if (row.some(v => v !== '')) rows.push(row);
    return rows;
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const cleanText = String(reader.result || '').replace(/^\uFEFF/, '');
        const lowerName = String(file.name || '').toLowerCase();
        const isCsvExt = lowerName.endsWith('.csv');
        const isJsonExt = lowerName.endsWith('.json');
        const trimmed = cleanText.trim();
        const isJson = isJsonExt || (!isCsvExt && (trimmed.startsWith('{') || trimmed.startsWith('[')));
        let importedRaw = [];

        if (isJson) {
          const parsed = JSON.parse(cleanText);
          if (Array.isArray(parsed)) {
            importedRaw = parsed;
          } else if (parsed && typeof parsed === 'object') {
            if (Array.isArray(parsed.userEntries) && parsed.userEntries.length > 0) {
              importedRaw = parsed.userEntries;
            } else if (Array.isArray(parsed.entries)) {
              importedRaw = parsed.entries;
            }
            if (parsed.flags && typeof parsed.flags === 'object') {
              Object.keys(parsed.flags).forEach(fid => {
                if (fid === '__proto__' || fid === 'constructor' || fid === 'prototype') return;
                const flagObj = parsed.flags[fid];
                if (flagObj && typeof flagObj === 'object') {
                  vocabFlags[fid] = { ...(vocabFlags[fid] || {}), ...flagObj };
                }
              });
            }
          }
        } else {
          const rows = parseCsv(cleanText);
          if (rows.length >= 2) {
            let headerRowIdx = 0;
            const scanLimit = Math.min(rows.length - 1, 5);
            for (let r = 0; r < scanLimit; r++) {
              const lowerCols = rows[r].map(h => h.toLowerCase());
              const hasEn = lowerCols.includes('en') || lowerCols.includes('english');
              const hasVi = lowerCols.includes('vi') || lowerCols.includes('vietnamese');
              if (hasEn && hasVi) {
                headerRowIdx = r;
                break;
              }
            }
            const headers = rows[headerRowIdx].map(h => h.toLowerCase());
            const idxOf = name => headers.indexOf(name.toLowerCase());
            const enIdx = idxOf('en') >= 0 ? idxOf('en') : idxOf('english') >= 0 ? idxOf('english') : 0;
            const viIdx = idxOf('vi') >= 0 ? idxOf('vi') : idxOf('vietnamese') >= 0 ? idxOf('vietnamese') : 1;
            const ipaIdx = idxOf('ipa');
            const catIdx = idxOf('category');
            const exIdx = idxOf('exampleen');
            const exViIdx = idxOf('examplevi');
            const savedIdx = idxOf('saved');
            const reviewIdx = idxOf('needsreview');

            for (let r = headerRowIdx + 1; r < rows.length; r++) {
              const cols = rows[r];
              if (!cols[enIdx] || !cols[viIdx]) continue;
              importedRaw.push({
                en: cols[enIdx],
                vi: cols[viIdx],
                ipa: ipaIdx >= 0 ? cols[ipaIdx] : '',
                category: catIdx >= 0 && cols[catIdx] ? cols[catIdx] : 'Personal',
                exampleEn: exIdx >= 0 ? cols[exIdx] : '',
                exampleVi: exViIdx >= 0 ? cols[exViIdx] : '',
                saved: savedIdx >= 0 ? cols[savedIdx] === '1' || cols[savedIdx] === 'true' : true,
                needsReview: reviewIdx >= 0 ? cols[reviewIdx] === '1' || cols[reviewIdx] === 'true' : false
              });
            }
          }
        }

        const existingLower = new Set(getMergedVocab().map(e => e.en.toLowerCase()));
        let added = 0;
        let skipped = 0;

        importedRaw.forEach(item => {
          const en = String((item && item.en) || '').trim();
          const vi = String((item && item.vi) || '').trim();
          if (!en || !vi) return;
          if (existingLower.has(en.toLowerCase())) {
            skipped++;
            return;
          }
          existingLower.add(en.toLowerCase());
          const entry = normalizeVocabEntry(
            {
              id: `user-imp-${Date.now()}-${added}`,
              en,
              vi,
              ipa: item.ipa || '',
              pos: item.pos || (en.includes(' ') ? 'phrase' : 'word'),
              cefr: item.cefr || 'Personal',
              category: item.category || 'Personal',
              exampleEn: item.exampleEn || '',
              exampleVi: item.exampleVi || '',
              source: 'Imported',
              license: 'User-owned'
            },
            userVocabEntries.length + added,
            true
          );
          userVocabEntries.unshift(entry);
          vocabFlags[entry.id] = {
            saved: item.saved !== false,
            needsReview: Boolean(item.needsReview)
          };
          added++;
        });

        saveUserVocab();
        saveVocabFlags();
        renderVocabulary();
        renderSessionGlossary();
        toast(`Đã nhập ${added} từ mới${skipped > 0 ? ` (bỏ qua ${skipped} từ đã có)` : ''}`);
      } catch {
        toast('Không thể đọc file nhập. Vui lòng dùng file JSON hoặc CSV hợp lệ.');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ===== Add Word Modal =====
  function openAddWordModal(show, prefill = {}) {
    if (show) {
      $('wordEnInput').value = prefill.en || '';
      $('wordViInput').value = prefill.vi || '';
      $('wordIpaInput').value = prefill.ipa || '';
      $('wordCategoryInput').value = prefill.category || 'Work';
      $('wordExampleInput').value = prefill.exampleEn || '';
    }
    $('addWordModal').classList.toggle('hidden', !show);
    if (show) {
      setTimeout(() => $('wordEnInput').focus(), 30);
    }
  }

  // ===== Flashcard Review Modal =====
  function renderFlashcard() {
    if (!flashcardDeck.length) {
      $('flashcardProgress').textContent = '0 / 0';
      $('flashcardMeta').textContent = 'Trống';
      $('flashcardTerm').textContent = 'Chưa có từ vựng nào để ôn tập';
      $('flashcardMeaning').classList.add('hidden');
      $('flashcardExample').classList.add('hidden');
      return;
    }

    const card = flashcardDeck[flashcardIdx % flashcardDeck.length];
    const currentFlags = vocabFlags[card.id] || {};
    $('flashcardProgress').textContent = `${(flashcardIdx % flashcardDeck.length) + 1} / ${flashcardDeck.length}`;
    $('flashcardMeta').textContent = [
      card.cefr,
      card.category,
      currentFlags.needsReview ? '⚑ Cần ôn lại' : currentFlags.saved ? '★ Đã lưu' : card.source
    ]
      .filter(Boolean)
      .join(' · ');

    $('flashcardTerm').innerHTML = `${escapeHtml(card.en)}${card.ipa ? ` <small style="font-size:14px;font-weight:400;color:var(--muted)">${escapeHtml(card.ipa)}</small>` : ''}`;
    $('flashcardMeaning').textContent = card.vi;
    $('flashcardExample').textContent = card.exampleEn
      ? `${card.exampleEn}${card.exampleVi ? ` — ${card.exampleVi}` : ''}`
      : 'Bấm 🔊 Phát âm để luyện nghe ngữ điệu từ này.';

    $('flashcardBox').classList.toggle('flipped', flashcardFlipped);
    $('flashcardMeaning').classList.toggle('hidden', !flashcardFlipped);
    $('flashcardExample').classList.toggle('hidden', !flashcardFlipped);
    $('flashcardFlipBtn').textContent = flashcardFlipped ? 'Ẩn nghĩa' : 'Lật thẻ';
  }

  function openFlashcardModal(show) {
    if (show) {
      const all = getMergedVocab();
      const reviewFirst = all.filter(w => w.needsReview);
      const savedOnly = all.filter(w => w.saved && !w.needsReview);
      if (reviewFirst.length > 0 || savedOnly.length > 0) {
        flashcardDeck = [...reviewFirst, ...savedOnly];
      } else {
        flashcardDeck = all.slice(0, 40);
        toast('Chưa có từ Saved/Review — đang mở ôn tập nhanh kho từ mặc định');
      }
      flashcardIdx = 0;
      flashcardFlipped = false;
      renderFlashcard();
    }
    $('flashcardModal').classList.toggle('hidden', !show);
  }

  function advanceFlashcard() {
    if (!flashcardDeck.length) return;
    flashcardIdx = (flashcardIdx + 1) % flashcardDeck.length;
    flashcardFlipped = false;
    renderFlashcard();
  }

  // ===== History Rendering =====
  function renderHistory() {
    const listEl = $('historyList');
    const summaryEl = $('historySummary');
    if (!listEl || !summaryEl) return;

    const totalPhrases = historySessions.reduce(
      (sum, s) => sum + (Array.isArray(s.phrases) ? s.phrases.length : 0),
      0
    );
    summaryEl.textContent = `${historySessions.length} phiên đã lưu · ${totalPhrases} câu dịch`;
    $('clearHistoryBtn').disabled = historySessions.length === 0;

    if (!historySessions.length) {
      listEl.innerHTML =
        '<p class="empty-state">Chưa có phiên dịch nào được lưu. Hãy chạy một phiên Live translate rồi bấm <strong>■ Kết thúc phiên</strong> để lưu lại lịch sử tại đây.</p>';
      return;
    }

    listEl.innerHTML = historySessions
      .map(session => {
        const isExpanded = expandedHistoryIds.has(session.id);
        const dirInfo = getDirectionInfo(session.direction);
        const durationLabel =
          session.durationSec >= 60
            ? `${Math.max(1, Math.round(session.durationSec / 60))} phút`
            : `${session.durationSec || 0} giây`;
        const phrases = Array.isArray(session.phrases) ? session.phrases : [];

        const phrasesHtml = phrases
          .map(
            (p, idx) => `<div class="history-phrase-row">
              <div>
                <strong>${escapeHtml(p.source)}</strong>
                <small style="display:block;color:var(--muted);margin-top:3px">${escapeHtml((p.sourceLang || 'en').toUpperCase())} → ${escapeHtml((p.targetLang || 'vi').toUpperCase())} · ${escapeHtml(p.engineLabel || 'On-device')}</small>
              </div>
              <div>${escapeHtml(p.translation)}</div>
              <button type="button" class="btn-secondary" data-history-save="1" data-session-id="${escapeHtml(session.id)}" data-phrase-idx="${idx}">+ Lưu từ</button>
            </div>`
          )
          .join('');

        return `<article class="history-item" data-session-id="${escapeHtml(session.id)}">
          <button type="button" class="history-item-head" data-toggle-session="${escapeHtml(session.id)}" aria-expanded="${isExpanded ? 'true' : 'false'}">
            <small>${escapeHtml(formatSessionDate(session.startedAt))}<br>${escapeHtml(formatClockTime(session.startedAt))} · ${escapeHtml(durationLabel)}</small>
            <p>
              <b>${escapeHtml(session.mode || 'Conversation')} · ${session.inputMode === 'mic' ? 'Mic thật' : 'Demo'}</b>
              <span>${escapeHtml(dirInfo.label)} · ${phrases.length} câu · ${escapeHtml(session.outputDevice || 'AirPods Pro')}</span>
            </p>
            <em>${isExpanded ? '▴' : '▾'}</em>
          </button>
          <div class="history-phrases ${isExpanded ? '' : 'hidden'}">
            ${phrasesHtml || '<div class="empty-state">Không có câu văn bản nào trong phiên này.</div>'}
          </div>
        </article>`;
      })
      .join('');
  }

  // ===== Navigation & Modals =====
  function routeModal(show) {
    $('routeModal').classList.toggle('hidden', !show);
  }

  function openGuideModal(show) {
    $('guideModal').classList.toggle('hidden', !show);
  }

  function openInstallGuideModal(show, config) {
    if (show && config) {
      $('installGuideBadge').textContent = config.badge || 'HƯỚNG DẪN CÀI ĐẶT';
      $('installGuideTitle').textContent = config.title || 'Cài EarFlow vào máy';
      $('installGuideIntro').innerHTML = `<strong>${escapeHtml(config.introTitle || 'Hướng dẫn cài đặt nhanh')}</strong><span>${escapeHtml(config.introBody || '')}</span>`;
      const steps = Array.isArray(config.steps) ? config.steps : [];
      $('installGuideSteps').innerHTML = steps
        .map(
          (st, idx) => `<div class="install-step">
            <span class="install-step-num">${idx + 1}</span>
            <div>
              <b>${escapeHtml(st.title)}</b>
              <p>${escapeHtml(st.detail)}</p>
            </div>
          </div>`
        )
        .join('');
      pendingInstallUrl = config.downloadUrl || '';
      $('retryInstallDownloadBtn').classList.toggle('hidden', !pendingInstallUrl);
    }
    $('installGuideModal').classList.toggle('hidden', !show);
  }

  function renderQuickGuide() {
    const dismissed = storage.getLocal(STORAGE_KEYS.guideDismissed) === '1';
    $('quickGuideCard').classList.toggle('hidden', dismissed);
  }

  // ===== OpenRouter OAuth PKCE (1-Click Auto-Link) =====
  function base64UrlEncode(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    if (typeof btoa === 'function') {
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }
    return '';
  }

  function getQueryParam(name) {
    const search = (typeof window !== 'undefined' && window.location && window.location.search) || '';
    if (!search || search.length < 2) return '';
    if (typeof URLSearchParams === 'function') {
      try {
        return new URLSearchParams(search).get(name) || '';
      } catch {
        // Fallback below
      }
    }
    const pairs = search.replace(/^\?/, '').split('&');
    for (let i = 0; i < pairs.length; i++) {
      const idx = pairs[i].indexOf('=');
      if (idx > 0 && decodeURIComponent(pairs[i].slice(0, idx)) === name) {
        return decodeURIComponent(pairs[i].slice(idx + 1).replace(/\+/g, ' '));
      }
    }
    return '';
  }

  async function startOpenRouterPkceFlow() {
    const proto = (window.location && window.location.protocol) || '';
    if (proto !== 'https:' && proto !== 'http:') {
      toast('Liên kết AI 1 chạm cần mở EarFlow trên web https://earflow-vn.vercel.app');
      return;
    }
    if (
      typeof crypto === 'undefined' ||
      !crypto ||
      typeof crypto.getRandomValues !== 'function' ||
      !crypto.subtle ||
      typeof crypto.subtle.digest !== 'function' ||
      typeof TextEncoder !== 'function'
    ) {
      toast('Trình duyệt này chưa hỗ trợ OAuth PKCE · Hãy dán API Key bên dưới.');
      return;
    }
    try {
      const randomBytes = new Uint8Array(48);
      crypto.getRandomValues(randomBytes);
      const codeVerifier = base64UrlEncode(randomBytes);
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
      const codeChallenge = base64UrlEncode(new Uint8Array(digest));
      storage.setLocal(STORAGE_KEYS.pkceVerifier, codeVerifier);
      const callbackUrl = `${window.location.origin}${window.location.pathname || '/'}`;
      const authUrl =
        `https://openrouter.ai/auth?callback_url=${encodeURIComponent(callbackUrl)}` +
        `&code_challenge=${encodeURIComponent(codeChallenge)}` +
        '&code_challenge_method=S256';
      toast('Đang chuyển sang trang cấp quyền AI 1 chạm...');
      window.location.href = authUrl;
    } catch {
      toast('Không thể khởi tạo liên kết AI 1 chạm. Bạn có thể dán API Key thủ công bên dưới.');
    }
  }

  async function completeOpenRouterPkceIfPresent() {
    const code = getQueryParam('code');
    if (!code) return;
    const verifier = storage.getLocal(STORAGE_KEYS.pkceVerifier);
    const cleanPath = (window.location && window.location.pathname) || '/';
    if (!verifier) {
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({}, '', cleanPath);
      }
      return;
    }
    try {
      const res = await fetch('https://openrouter.ai/api/v1/auth/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          code_verifier: verifier,
          code_challenge_method: 'S256'
        })
      });
      const data = await res.json();
      storage.removeLocal(STORAGE_KEYS.pkceVerifier);
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({}, '', cleanPath);
      }
      if (res.ok && data && typeof data.key === 'string' && data.key.trim().length >= 8) {
        const key = data.key.trim();
        saveAiState({
          connected: true,
          provider: 'openrouter',
          endpoint: '',
          rawKey: key,
          maskedKey: maskApiKey(key),
          keyLength: key.length,
          style: aiState.style || 'natural',
          autoFallback: true
        });
        renderAiState();
        toast('✓ Đã tự động liên kết AI OpenRouter thành công · Gợi ý kết nối AI đã tự tắt');
      } else {
        toast('Không nhận được mã xác thực từ OpenRouter. EarFlow vẫn dịch miễn phí bình thường.');
      }
    } catch {
      storage.removeLocal(STORAGE_KEYS.pkceVerifier);
      toast('Không thể hoàn tất liên kết AI 1 chạm do lỗi mạng.');
    }
  }

  // ===== Auto-Update Check & Instant Update =====
  function compareSemver(a, b) {
    const pa = String(a || '0.0.0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0.0.0').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }

  function renderUpdateState(remoteInfo, hasWaitingSw) {
    const remoteVer = remoteInfo && typeof remoteInfo.version === 'string' ? remoteInfo.version.trim() : '';
    const isNewer = Boolean(remoteVer && compareSemver(remoteVer, APP_VERSION) > 0);
    const hasUpdate = isNewer || Boolean(hasWaitingSw);
    const topBtn = $('topUpdateBtn');

    if (hasUpdate) {
      latestRemoteUpdate = {
        version: isNewer ? remoteVer : `${APP_VERSION}+`,
        notes:
          (remoteInfo && remoteInfo.notes) ||
          'Bấm Cập nhật ngay để tải giao diện và bộ dịch phiên bản mới nhất.'
      };
      $('appVersionText').textContent = isNewer
        ? `EarFlow v${APP_VERSION} → Đã có bản mới v${remoteVer}`
        : `EarFlow v${APP_VERSION} → Có bản cập nhật sẵn sàng`;

      if (topBtn) {
        topBtn.classList.add('has-update');
        topBtn.textContent = isNewer ? `⚡ Cập nhật v${remoteVer}` : '⚡ Cập nhật ngay';
        topBtn.title = latestRemoteUpdate.notes;
      }

      if (!updateSnoozedThisSession) {
        $('updateBannerTitle').textContent = isNewer
          ? `EarFlow đã có bản mới v${remoteVer} (hiện tại: v${APP_VERSION})`
          : 'EarFlow đã có bản cập nhật mới sẵn sàng!';
        $('updateBannerNotes').textContent = latestRemoteUpdate.notes;
        $('updateBanner').classList.remove('hidden');
      } else {
        $('updateBanner').classList.add('hidden');
      }
    } else {
      latestRemoteUpdate = null;
      $('appVersionText').textContent = `EarFlow v${APP_VERSION} · Đã ở bản mới nhất`;
      $('updateBanner').classList.add('hidden');
      if (topBtn) {
        topBtn.classList.remove('has-update');
        topBtn.textContent = `↻ v${APP_VERSION}`;
        topBtn.title = `EarFlow v${APP_VERSION} (bản mới nhất) · Bấm để kiểm tra cập nhật`;
      }
    }
  }

  function checkPostUpdateArrival() {
    const updatedVer = getQueryParam('updated');
    if (!updatedVer) return;
    const cleanPath = (window.location && window.location.pathname) || '/';
    if (window.history && typeof window.history.replaceState === 'function') {
      window.history.replaceState({}, '', cleanPath);
    }
    $('postUpdateTitle').textContent = `✓ Đã cập nhật thành công lên EarFlow v${APP_VERSION}!`;
    $('postUpdateNotes').textContent =
      'Đang chạy bản mới nhất: nghe trọn 100% câu khi nói nhanh không mất chữ, nhận dạng từ chuẩn hơn và mượt mà không đơ lag.';
    $('postUpdateBanner').classList.remove('hidden');
  }

  async function checkForAppUpdate({ manual = false } = {}) {
    const proto = (window.location && window.location.protocol) || '';
    if (proto !== 'http:' && proto !== 'https:') {
      $('appVersionText').textContent = `EarFlow v${APP_VERSION} · Bản chạy cục bộ`;
      $('updateBanner').classList.add('hidden');
      if (manual) toast(`Đang chạy EarFlow v${APP_VERSION} (bản cục bộ)`);
      return;
    }

    const now = Date.now();
    if (!manual && lastUpdateCheckAt && now - lastUpdateCheckAt < 15000) {
      return;
    }
    lastUpdateCheckAt = now;
    if (manual) {
      updateSnoozedThisSession = false;
      $('appVersionText').textContent = `EarFlow v${APP_VERSION} · Đang kiểm tra...`;
    }

    let hasWaitingSw = false;
    try {
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistration === 'function') {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (typeof reg.update === 'function') {
            await reg.update().catch(() => {});
          }
          if (reg.waiting) hasWaitingSw = true;
        }
      }
    } catch {
      // Ignore SW update check errors
    }

    let remoteInfo = null;
    try {
      const res = await fetch(`./version.json?t=${now}`, { cache: 'no-store' });
      if (res && res.ok) {
        const parsed = await res.json();
        if (parsed && typeof parsed.version === 'string' && /^\d+\.\d+\.\d+/.test(parsed.version.trim())) {
          remoteInfo = parsed;
        }
      }
    } catch {
      // Offline or blocked fetch — stay silent
    }

    renderUpdateState(remoteInfo, hasWaitingSw);

    if (manual) {
      if (latestRemoteUpdate) {
        toast(`Có bản mới v${latestRemoteUpdate.version}! Bấm "⚡ Cập nhật ngay" ở đầu màn hình.`);
      } else {
        toast(`Bạn đang dùng EarFlow phiên bản mới nhất (v${APP_VERSION}).`);
      }
    }
  }

  async function applyInstantUpdate() {
    const btn = $('applyUpdateBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Đang cập nhật...';
    }
    try {
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistration === 'function') {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && reg.waiting && typeof reg.waiting.postMessage === 'function') {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      }
    } catch {
      // Continue clearing caches
    }

    try {
      if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch {
      // Continue reload
    }

    const ver = (latestRemoteUpdate && latestRemoteUpdate.version) || APP_VERSION;
    if (window.location && window.location.origin && window.location.protocol && window.location.protocol.startsWith('http')) {
      const targetPath = window.location.pathname || '/';
      window.location.href = `${window.location.origin}${targetPath}?updated=${encodeURIComponent(ver)}&t=${Date.now()}`;
    } else if (window.location && typeof window.location.reload === 'function') {
      window.location.reload();
    }
  }

  function navigate(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    const target = $(page);
    if (target) target.classList.remove('hidden');
    document.querySelectorAll('.nav-item').forEach(n => {
      n.classList.toggle('active', n.dataset.page === page);
    });
    if (page === 'vocabulary') renderVocabulary();
    if (page === 'history') renderHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cycleDirection() {
    const idx = DIRECTIONS.findIndex(d => d.id === prefs.direction);
    const next = DIRECTIONS[(idx + 1) % DIRECTIONS.length];
    prefs.direction = next.id;
    savePrefs();
    renderControlsState();
    if (speechListener && speechListener.isActive()) {
      speechListener.setDirection(prefs.direction);
    }
    toast(`Chiều dịch: ${next.label} (${next.sub})`);
  }

  // ===== Event Wiring =====
  document.querySelectorAll('.nav-item').forEach(n =>
    n.addEventListener('click', e => {
      e.preventDefault();
      navigate(n.dataset.page);
    })
  );

  // Input mode switch (Real Mic vs Demo)
  $('modeMicBtn').addEventListener('click', () => {
    if (!Engine.isSpeechRecognitionSupported()) {
      toast('Trình duyệt này chưa hỗ trợ Web Speech API (Mic thật). Hãy dùng Chrome/Edge hoặc chế độ Demo.');
      return;
    }
    if (prefs.inputMode === 'mic') return;
    prefs.inputMode = 'mic';
    savePrefs();
    renderControlsState();
    if (running) {
      stopCaptureDrivers();
      startMicCapture();
      toast('Đã chuyển sang Mic thật ngay trong phiên');
    } else {
      toast('Nguồn nghe: Mic thật (Web Speech API)');
    }
  });

  $('modeDemoBtn').addEventListener('click', () => {
    if (prefs.inputMode === 'demo') return;
    prefs.inputMode = 'demo';
    savePrefs();
    renderControlsState();
    if (running) {
      stopCaptureDrivers();
      demoIndex = 0;
      runDemoStep();
      toast(`Đã chuyển sang kịch bản Demo (${prefs.activeMode})`);
    } else {
      toast(`Nguồn nghe: Demo (${prefs.activeMode})`);
    }
  });

  // Scenario modes
  document.querySelectorAll('.modes .mode').forEach(btn =>
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode || btn.textContent.trim();
      prefs.activeMode = nextMode;
      savePrefs();
      renderControlsState();
      if (running && prefs.inputMode === 'demo') {
        clearTimeout(demoTimer);
        demoIndex = 0;
        runDemoStep();
      }
      toast(`Chế độ ngữ cảnh: ${nextMode}`);
    })
  );

  $('directionBtn').addEventListener('click', cycleDirection);
  $('settingsLangPairBtn').addEventListener('click', cycleDirection);

  $('startBtn').addEventListener('click', startSession);
  $('stopBtn').addEventListener('click', () => endSession());

  $('speakBtn').addEventListener('click', () => {
    playWithEchoGuard(lastPhrase.translation, lastPhrase.targetLang, {
      interrupt: true,
      notify: true,
      label: 'translation',
      pauseMicOnSpeaker: true
    });
  });

  $('replaySource').addEventListener('click', () => {
    playWithEchoGuard(lastPhrase.source, lastPhrase.sourceLang, {
      interrupt: true,
      notify: true,
      label: 'source',
      pauseMicOnSpeaker: false
    });
  });

  $('askExternalAiBtn').addEventListener('click', () => {
    const prompt =
      `Hãy giải thích tự nhiên bằng tiếng Việt ý nghĩa, sắc thái và cách dùng trong đời thực của câu sau:\n` +
      `"${lastPhrase.source}"\n(Bản dịch hiện tại: "${lastPhrase.translation}")`;
    const url = `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
    toast('Đang mở câu này trong ChatGPT / App AI...');
    if (typeof window.open === 'function') {
      window.open(url, '_blank', 'noopener');
    } else if (window.location) {
      window.location.href = url;
    }
  });

  $('savePhrase').addEventListener('click', () => {
    const enText = lastPhrase.sourceLang === 'en' ? lastPhrase.source : lastPhrase.translation;
    const viText = lastPhrase.sourceLang === 'vi' ? lastPhrase.source : lastPhrase.translation;
    const res = addPersonalEntry({
      en: enText,
      vi: viText,
      category: prefs.activeMode === 'Lecture' ? 'Academic' : prefs.activeMode === 'Media' ? 'Media' : 'Work',
      exampleEn: enText,
      exampleVi: viText
    });
    if (res.added) {
      toast('Đã lưu câu hiện tại vào Vocabulary cá nhân');
    } else if (res.duplicate) {
      toast('Câu này đã có sẵn · Đã đánh dấu ★ Saved trong Vocabulary');
    }
  });

  $('viewVocab').addEventListener('click', () => navigate('vocabulary'));

  // Quick Glossary click delegation: pronounce + toggle Saved
  $('sessionGlossaryList').addEventListener('click', e => {
    const btn = e.target.closest('button[data-glossary-en]');
    if (!btn) return;
    const enTerm = btn.dataset.glossaryEn;
    const id = btn.dataset.glossaryId;
    Engine.speakText(enTerm, 'en', prefs.ttsSpeed, null, null, { interrupt: true });
    if (id) {
      const current = vocabFlags[id] || {};
      const nextSaved = !current.saved;
      vocabFlags[id] = { ...current, saved: nextSaved };
      saveVocabFlags();
      renderSessionGlossary();
      updateVocabCounts();
      toast(nextSaved ? `🔊 ${enTerm} · Đã đánh dấu ★ Saved` : `🔊 ${enTerm} · Đã bỏ dấu ★`);
    }
  });

  $('helpBtn').addEventListener('click', () => openGuideModal(true));
  $('openFullGuideBtn').addEventListener('click', () => openGuideModal(true));
  $('closeGuideModal').addEventListener('click', () => openGuideModal(false));
  $('doneGuideModalBtn').addEventListener('click', () => openGuideModal(false));
  $('guideModal').addEventListener('click', e => {
    if (e.target.id === 'guideModal') openGuideModal(false);
  });

  $('dismissGuideBtn').addEventListener('click', () => {
    storage.setLocal(STORAGE_KEYS.guideDismissed, '1');
    renderQuickGuide();
    toast('Đã ẩn hướng dẫn nhanh · Mở lại bất cứ lúc nào bằng nút ? ở góc trên');
  });

  $('closeInstallGuideModal').addEventListener('click', () => openInstallGuideModal(false));
  $('doneInstallGuideBtn').addEventListener('click', () => openInstallGuideModal(false));
  $('installGuideModal').addEventListener('click', e => {
    if (e.target.id === 'installGuideModal') openInstallGuideModal(false);
  });
  $('retryInstallDownloadBtn').addEventListener('click', () => {
    if (!pendingInstallUrl) return;
    toast('Đang tải lại tệp cài đặt EarFlow...');
    window.location.href = pendingInstallUrl;
  });

  $('applyUpdateBtn').addEventListener('click', applyInstantUpdate);
  $('topUpdateBtn').addEventListener('click', () => {
    if (latestRemoteUpdate) {
      applyInstantUpdate();
    } else {
      checkForAppUpdate({ manual: true });
    }
  });
  $('closePostUpdateBtn').addEventListener('click', () => {
    $('postUpdateBanner').classList.add('hidden');
  });
  $('laterUpdateBtn').addEventListener('click', () => {
    updateSnoozedThisSession = true;
    $('updateBanner').classList.add('hidden');
    toast('Đã tạm ẩn thông báo · Bấm nút cập nhật ở góc trên bất cứ lúc nào');
  });
  $('checkUpdateManualBtn').addEventListener('click', () => {
    checkForAppUpdate({ manual: true });
  });

  $('welcomeVoiceToggle').addEventListener('change', e => {
    prefs.welcomeVoice = Boolean(e.target.checked);
    savePrefs();
    toast(
      prefs.welcomeVoice
        ? 'Đã bật lời chào giọng nói tiếng Việt đầu phiên'
        : 'Đã tắt lời chào đầu phiên'
    );
  });

  function toggleVoiceFocus(nextState) {
    prefs.voiceFocus = Boolean(nextState);
    savePrefs();
    renderControlsState();
    if (speechListener && typeof speechListener.setVoiceFocus === 'function') {
      speechListener.setVoiceFocus(prefs.voiceFocus);
    }
    toast(
      prefs.voiceFocus
        ? '🎯 Đã bật Tập trung 1 giọng nói chính (lọc tạp âm & tiếng nói phụ)'
        : 'Đã tắt lọc giọng phụ (thu mọi âm thanh xung quanh)'
    );
  }

  $('voiceFocusChip').addEventListener('click', () => toggleVoiceFocus(!(prefs.voiceFocus !== false)));
  $('voiceFocusToggle').addEventListener('change', e => toggleVoiceFocus(Boolean(e.target.checked)));

  function toggleMaxSeparation(nextState) {
    prefs.maxSeparation = Boolean(nextState);
    savePrefs();
    renderControlsState();
    if (running && prefs.inputMode === 'mic') {
      if (prefs.maxSeparation && typeof Engine.startAcousticSeparation === 'function') {
        Engine.startAcousticSeparation().catch(() => {});
      } else if (!prefs.maxSeparation && typeof Engine.stopAcousticSeparation === 'function') {
        Engine.stopAcousticSeparation();
      }
    }
    toast(
      prefs.maxSeparation
        ? '🛡 Đã bật Tách biệt tối đa Loa & Mic (Khử vọng 4 tầng + Lọc tần số + Vừa nghe vừa dịch)'
        : 'Đã chuyển về tách âm Loa/Mic cơ bản'
    );
  }

  $('maxSepChip').addEventListener('click', () => toggleMaxSeparation(!(prefs.maxSeparation !== false)));
  $('maxSeparationToggle').addEventListener('change', e => toggleMaxSeparation(Boolean(e.target.checked)));

  $('fast1sSegmentToggle').addEventListener('change', e => {
    prefs.fast1sSegment = Boolean(e.target.checked);
    savePrefs();
    if (speechListener && typeof speechListener.setLiveSegmenter === 'function') {
      speechListener.setLiveSegmenter(prefs.fast1sSegment);
    }
    toast(
      prefs.fast1sSegment
        ? '⚡ Đã bật ngắt câu thông minh & dịch ngay sau ~1 giây nghỉ hơi'
        : 'Đã tắt ngắt nhanh 1 giây (chờ hết đoạn dài mới dịch)'
    );
  });

  $('neuralVoiceToggle').addEventListener('change', e => {
    prefs.neuralVoice = Boolean(e.target.checked);
    savePrefs();
    renderControlsState();
    toast(
      prefs.neuralVoice
        ? 'Đã bật giọng đọc Neural chân thật, nhấn nhá chấm phẩy'
        : 'Đã chuyển sang giọng đọc mặc định trên thiết bị'
    );
  });

  $('voiceGenderPills').addEventListener('click', e => {
    const btn = e.target.closest('.speed-pill[data-voice-gender]');
    if (!btn) return;
    prefs.voiceGender = btn.dataset.voiceGender === 'male' ? 'male' : 'female';
    savePrefs();
    renderControlsState();
    toast(
      prefs.voiceGender === 'male'
        ? 'Đã cố định 1 giọng đọc: Nam trầm rõ (Nam Minh / Andrew)'
        : 'Đã cố định 1 giọng đọc: Nữ tự nhiên (Hoài My / Ava)'
    );
  });

  // Audio route modal
  $('routeBtn').addEventListener('click', () => routeModal(true));
  $('settingsAudioDeviceBtn').addEventListener('click', () => routeModal(true));
  if ($('echoSwitchDeviceBtn')) {
    $('echoSwitchDeviceBtn').addEventListener('click', () => routeModal(true));
  }
  $('closeModal').addEventListener('click', () => routeModal(false));
  $('routeModal').addEventListener('click', e => {
    if (e.target.id === 'routeModal') routeModal(false);
  });

  $('deviceList').addEventListener('click', e => {
    const btn = e.target.closest('button[data-device]');
    if (!btn) return;
    prefs.outputDevice = btn.dataset.device || 'AirPods Pro';
    prefs.outputDetail = btn.dataset.detail || '';
    prefs.outputDeviceId = btn.dataset.deviceId || '';
    savePrefs();
    renderControlsState();
    routeModal(false);
    toast(
      Engine.isSpeakerOutput(prefs.outputDevice)
        ? `Đầu ra: ${prefs.outputDevice} · Tách Loa/Mic tối đa đã tự bật`
        : `Đầu ra âm thanh: ${prefs.outputDevice}`
    );
  });

  if ($('grantAllPermsBtn')) {
    $('grantAllPermsBtn').addEventListener('click', () => {
      grantAllPermissionsInteractive({ showToast: true });
    });
  }

  // AI Prompt Banner & Modal (PRESERVED + real rawKey support)
  $('openAiModalBannerBtn').addEventListener('click', () => openAiModal(true));
  $('openAiModalSettingsBtn').addEventListener('click', () => openAiModal(true));
  $('aiStatusChip').addEventListener('click', () => openAiModal(true));
  $('closeAiModal').addEventListener('click', () => openAiModal(false));
  $('aiModal').addEventListener('click', e => {
    if (e.target.id === 'aiModal') openAiModal(false);
  });

  $('snoozeAiBannerBtn').addEventListener('click', () => {
    storage.setSession(STORAGE_KEYS.aiSnoozed, '1');
    renderAiState();
    toast('Đã ẩn gợi ý trong phiên này · EarFlow vẫn dịch miễn phí bình thường');
  });

  $('dismissAiBannerBtn').addEventListener('click', () => {
    storage.setLocal(STORAGE_KEYS.aiDismissed, '1');
    renderAiState();
    toast('Đã ẩn gợi ý · Bạn vẫn có thể bật Chế độ nâng cao bất cứ lúc nào trong Settings');
  });

  document.querySelectorAll('#aiProviders .ai-provider').forEach(btn =>
    btn.addEventListener('click', () => {
      modalProvider = btn.dataset.provider;
      syncAiModalControls();
    })
  );

  document.querySelectorAll('#aiStyles .ai-style').forEach(btn =>
    btn.addEventListener('click', () => {
      modalStyle = btn.dataset.style;
      syncAiModalControls();
    })
  );

  $('oauthOpenRouterBtn').addEventListener('click', () => {
    startOpenRouterPkceFlow();
  });

  $('pasteAiKeyBtn').addEventListener('click', async () => {
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      try {
        const clip = String((await navigator.clipboard.readText()) || '').trim();
        if (clip) {
          $('aiKeyInput').value = clip;
          toast('Đã dán API Key từ bộ nhớ tạm');
          return;
        }
      } catch {
        // Clipboard permission denied
      }
    }
    $('aiKeyInput').focus();
    toast('Hãy nhấn giữ vào ô API Key rồi chọn Dán');
  });

  $('toggleAiKeyBtn').addEventListener('click', () => {
    const input = $('aiKeyInput');
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    $('toggleAiKeyBtn').textContent = showing ? 'Hiện' : 'Ẩn';
  });

  $('saveAiBtn').addEventListener('click', () => {
    const inputKey = $('aiKeyInput').value.trim();
    const endpoint = $('aiEndpointInput').value.trim();
    const autoFallback = $('aiFallbackToggle').checked;
    const keepingSameProvider = aiState.connected && aiState.provider === modalProvider && Boolean(aiState.rawKey);

    if (modalProvider === 'custom' && !/^https?:\/\/.+/.test(endpoint)) {
      toast('Vui lòng nhập Custom Endpoint URL hợp lệ (https://...)');
      $('aiEndpointInput').focus();
      return;
    }

    if (!inputKey && !keepingSameProvider) {
      toast('Vui lòng nhập API Key (tối thiểu 8 ký tự) hoặc đóng để dùng bản miễn phí');
      $('aiKeyInput').focus();
      return;
    }

    if (inputKey && inputKey.length < 8) {
      toast('API Key quá ngắn (cần tối thiểu 8 ký tự)');
      $('aiKeyInput').focus();
      return;
    }

    const finalRawKey = inputKey || aiState.rawKey;
    saveAiState({
      connected: true,
      provider: modalProvider,
      endpoint: modalProvider === 'custom' ? endpoint : '',
      rawKey: finalRawKey,
      maskedKey: maskApiKey(finalRawKey),
      keyLength: finalRawKey.length,
      style: modalStyle,
      autoFallback
    });

    openAiModal(false);
    renderAiState();

    const info = AI_PROVIDERS[aiState.provider] || AI_PROVIDERS.gemini;
    toast(`Đã kết nối AI (${info.label}) · Thông báo gợi ý đã tự tắt`);
  });

  $('disconnectAiBtn').addEventListener('click', () => {
    saveAiState({
      ...DEFAULT_AI_STATE,
      provider: aiState.provider,
      style: aiState.style,
      autoFallback: aiState.autoFallback
    });
    openAiModal(false);
    renderAiState();
    toast('Đã ngắt kết nối & xóa sạch API Key cục bộ · Chuyển về chế độ dịch miễn phí');
  });

  // Vocabulary toolbar & table delegation
  $('vocabSearch').addEventListener('input', e => {
    vocabSearchQuery = e.target.value;
    renderVocabulary();
  });

  $('vocabFilters').addEventListener('click', e => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    activeVocabFilter = btn.dataset.filter;
    renderVocabulary();
  });

  $('vocabTable').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    if (action === 'speak') {
      const enText = btn.dataset.en;
      Engine.speakText(enText, 'en', prefs.ttsSpeed, null, null, { interrupt: true });
      toast(`🔊 ${enText}`);
      return;
    }

    if (action === 'star' && id) {
      const prev = vocabFlags[id] || {};
      vocabFlags[id] = { ...prev, saved: !prev.saved };
      saveVocabFlags();
      renderVocabulary();
      renderSessionGlossary();
      return;
    }

    if (action === 'review' && id) {
      const prev = vocabFlags[id] || {};
      vocabFlags[id] = { ...prev, needsReview: !prev.needsReview };
      saveVocabFlags();
      renderVocabulary();
      return;
    }

    if (action === 'delete' && id) {
      userVocabEntries = userVocabEntries.filter(item => item.id !== id);
      delete vocabFlags[id];
      saveUserVocab();
      saveVocabFlags();
      renderVocabulary();
      renderSessionGlossary();
      toast('Đã xóa từ khỏi danh sách cá nhân');
    }
  });

  $('addWordBtn').addEventListener('click', () => openAddWordModal(true));
  $('closeAddWordModal').addEventListener('click', () => openAddWordModal(false));
  $('cancelAddWordBtn').addEventListener('click', () => openAddWordModal(false));
  $('addWordModal').addEventListener('click', e => {
    if (e.target.id === 'addWordModal') openAddWordModal(false);
  });

  $('saveWordBtn').addEventListener('click', () => {
    const en = $('wordEnInput').value.trim();
    const vi = $('wordViInput').value.trim();
    const ipa = $('wordIpaInput').value.trim();
    const category = $('wordCategoryInput').value;
    const exampleEn = $('wordExampleInput').value.trim();

    if (!en) {
      toast('Vui lòng nhập từ / cụm từ tiếng Anh');
      $('wordEnInput').focus();
      return;
    }
    if (!vi) {
      toast('Vui lòng nhập nghĩa tiếng Việt');
      $('wordViInput').focus();
      return;
    }

    const res = addPersonalEntry({ en, vi, ipa, category, exampleEn });
    openAddWordModal(false);
    toast(
      res.added
        ? `Đã thêm "${en}" vào Vocabulary & Quick Glossary`
        : `"${en}" đã có sẵn · Đã đánh dấu ★ Saved`
    );
  });

  $('exportJsonBtn').addEventListener('click', exportVocabularyJson);
  $('exportCsvBtn').addEventListener('click', exportVocabularyCsv);
  $('importVocabBtn').addEventListener('click', () => {
    $('importVocabInput').value = '';
    $('importVocabInput').click();
  });
  $('importVocabInput').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (file) handleImportFile(file);
  });

  // Flashcard modal events
  $('openFlashcardBtn').addEventListener('click', () => openFlashcardModal(true));
  $('closeFlashcardModal').addEventListener('click', () => openFlashcardModal(false));
  $('flashcardModal').addEventListener('click', e => {
    if (e.target.id === 'flashcardModal') openFlashcardModal(false);
  });

  const flipCard = () => {
    if (!flashcardDeck.length) return;
    flashcardFlipped = !flashcardFlipped;
    renderFlashcard();
  };

  $('flashcardBox').addEventListener('click', flipCard);
  $('flashcardBox').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      flipCard();
    }
  });
  $('flashcardFlipBtn').addEventListener('click', flipCard);

  $('flashcardSpeakBtn').addEventListener('click', () => {
    if (!flashcardDeck.length) return;
    const card = flashcardDeck[flashcardIdx % flashcardDeck.length];
    Engine.speakText(card.en, 'en', prefs.ttsSpeed, null, null, { interrupt: true });
  });

  $('flashcardKnownBtn').addEventListener('click', () => {
    if (!flashcardDeck.length) return;
    const card = flashcardDeck[flashcardIdx % flashcardDeck.length];
    vocabFlags[card.id] = { ...(vocabFlags[card.id] || {}), saved: true, needsReview: false };
    saveVocabFlags();
    renderVocabulary();
    toast(`✓ Đã thuộc "${card.en}"`);
    advanceFlashcard();
  });

  $('flashcardReviewBtn').addEventListener('click', () => {
    if (!flashcardDeck.length) return;
    const card = flashcardDeck[flashcardIdx % flashcardDeck.length];
    vocabFlags[card.id] = { ...(vocabFlags[card.id] || {}), needsReview: true };
    saveVocabFlags();
    renderVocabulary();
    toast(`⚑ Đã đánh dấu cần ôn lại "${card.en}"`);
    advanceFlashcard();
  });

  $('flashcardNextBtn').addEventListener('click', advanceFlashcard);

  // History list events
  $('historyList').addEventListener('click', e => {
    const saveBtn = e.target.closest('button[data-history-save]');
    if (saveBtn) {
      const sess = historySessions.find(s => s.id === saveBtn.dataset.sessionId);
      const phrase = sess && sess.phrases && sess.phrases[Number(saveBtn.dataset.phraseIdx)];
      if (phrase) {
        const enText = phrase.sourceLang === 'en' ? phrase.source : phrase.translation;
        const viText = phrase.sourceLang === 'vi' ? phrase.source : phrase.translation;
        const res = addPersonalEntry({
          en: enText,
          vi: viText,
          category: sess.mode === 'Lecture' ? 'Academic' : 'Work',
          exampleEn: enText,
          exampleVi: viText
        });
        toast(res.added ? 'Đã lưu câu từ History vào Vocabulary' : 'Đã có sẵn · Đã đánh dấu ★ Saved');
      }
      return;
    }

    const toggleBtn = e.target.closest('button[data-toggle-session]');
    if (toggleBtn) {
      const id = toggleBtn.dataset.toggleSession;
      if (expandedHistoryIds.has(id)) {
        expandedHistoryIds.delete(id);
      } else {
        expandedHistoryIds.add(id);
      }
      renderHistory();
    }
  });

  $('clearHistoryBtn').addEventListener('click', () => {
    if (!historySessions.length) return;
    if (!clearHistoryArmed) {
      clearHistoryArmed = true;
      $('clearHistoryBtn').textContent = 'Bấm lại để xác nhận xóa';
      clearTimeout(clearHistoryTimer);
      clearHistoryTimer = setTimeout(() => {
        clearHistoryArmed = false;
        $('clearHistoryBtn').textContent = 'Xóa toàn bộ lịch sử';
      }, 4000);
      return;
    }
    clearHistoryArmed = false;
    clearTimeout(clearHistoryTimer);
    $('clearHistoryBtn').textContent = 'Xóa toàn bộ lịch sử';
    historySessions = [];
    expandedHistoryIds.clear();
    saveHistory();
    renderHistory();
    toast('Đã xóa toàn bộ lịch sử phiên dịch trên thiết bị này');
  });

  // Settings events
  $('speedPills').addEventListener('click', e => {
    const btn = e.target.closest('.speed-pill[data-speed]');
    if (!btn) return;
    prefs.ttsSpeed = btn.dataset.speed;
    savePrefs();
    renderControlsState();
    toast(`Tốc độ đọc TTS: ${btn.textContent}`);
  });

  $('saveHistoryToggle').addEventListener('change', e => {
    prefs.saveHistory = Boolean(e.target.checked);
    savePrefs();
    toast(
      prefs.saveHistory
        ? 'Đã bật lưu tóm tắt văn bản lịch sử phiên trên máy'
        : 'Đã tắt lưu lịch sử phiên mới (không lưu audio hay văn bản)'
    );
  });

  $('resetLocalDataBtn').addEventListener('click', () => {
    if (!resetConfirmArmed) {
      resetConfirmArmed = true;
      $('resetLocalDataBtn').textContent = 'Bấm lại để xác nhận xóa';
      clearTimeout(resetConfirmTimer);
      resetConfirmTimer = setTimeout(() => {
        resetConfirmArmed = false;
        $('resetLocalDataBtn').textContent = 'Xóa lịch sử & từ cá nhân';
      }, 4000);
      return;
    }
    resetConfirmArmed = false;
    clearTimeout(resetConfirmTimer);
    $('resetLocalDataBtn').textContent = 'Xóa lịch sử & từ cá nhân';

    userVocabEntries = [];
    vocabFlags = {};
    invalidateMergedVocab();
    historySessions = [];
    expandedHistoryIds.clear();
    flashcardDeck = [];
    flashcardIdx = 0;
    flashcardFlipped = false;
    sessionGlossaryMap.clear();
    liveFeedItems = [];
    sessionCommittedHistory = [];
    renderInlineStreamHistory(false);
    storage.removeLocal(STORAGE_KEYS.userVocab);
    storage.removeLocal(STORAGE_KEYS.vocabFlags);
    storage.removeLocal(STORAGE_KEYS.history);

    openFlashcardModal(false);
    $('flashcardTerm').textContent = '';
    $('flashcardMeaning').textContent = '';
    $('flashcardExample').textContent = '';
    $('flashcardMeta').textContent = '';
    $('flashcardProgress').textContent = '0 / 0';

    renderVocabulary();
    renderHistory();
    renderSessionGlossary();
    renderLiveFeed();
    toast('Đã xóa sạch lịch sử & từ vựng cá nhân (giữ nguyên kho từ gốc)');
  });

  $('settingsContinuousBtn').addEventListener('click', () =>
    toast('Khi bật Mic thật, EarFlow tự khởi động lại luồng nghe sau mỗi câu cho tới khi bạn bấm Kết thúc phiên.')
  );
  $('audioProfileBtn').addEventListener('click', () =>
    toast('Echo Guard sẽ tự tạm dừng micro trong lúc loa ngoài (Phone speaker) đang phát bản dịch TTS.')
  );
  $('volumeBtn').addEventListener('click', () =>
    toast('Âm lượng tuân theo nút cứng của điện thoại/tai nghe. EarFlow không tự tăng âm lượng quá mức an toàn.')
  );

  // Global keyboard shortcuts
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('aiModal').classList.contains('hidden')) openAiModal(false);
      if (!$('routeModal').classList.contains('hidden')) routeModal(false);
      if (!$('addWordModal').classList.contains('hidden')) openAddWordModal(false);
      if (!$('flashcardModal').classList.contains('hidden')) openFlashcardModal(false);
      if (!$('installGuideModal').classList.contains('hidden')) openInstallGuideModal(false);
      if (!$('guideModal').classList.contains('hidden')) openGuideModal(false);
      return;
    }
    if (!$('flashcardModal').classList.contains('hidden')) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        advanceFlashcard();
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (running) {
        Engine.acquireWakeLock().then(() => refreshPermissionsAndDevices()).catch(() => {});
      }
      checkForAppUpdate({ manual: false });
    }
  });

  window.addEventListener('beforeunload', () => {
    if (running) endSession({ silent: true });
    Engine.releaseWakeLock().catch(() => {});
  });

  // One-tap mobile/app installer button (#installAppBtn)
  (function initOneTapInstall() {
    const installBtn = $('installAppBtn');
    if (!installBtn) return;

    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
    const isIos =
      /iPhone|iPad|iPod/i.test(ua) ||
      (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isStandalone =
      (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
      (typeof navigator !== 'undefined' && navigator.standalone === true) ||
      (window.location && String(window.location.search || '').includes('source=ios-app'));

    if (isStandalone) {
      installBtn.classList.add('hidden');
      return;
    }

    let deferredInstallPrompt = null;

    window.addEventListener('beforeinstallprompt', e => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      deferredInstallPrompt = e;
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      installBtn.classList.add('hidden');
      toast('Đã cài xong EarFlow vào máy!');
    });

    installBtn.addEventListener('click', async () => {
      const isInApp = /Zalo|FBAN|FBAV|Instagram|Line|MicroMessenger/i.test(ua);

      if (deferredInstallPrompt) {
        try {
          deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          deferredInstallPrompt = null;
          if (choice && choice.outcome === 'accepted') {
            installBtn.classList.add('hidden');
            toast('Đang cài đặt EarFlow lên màn hình chính...');
            return;
          }
        } catch {
          deferredInstallPrompt = null;
        }
      }

      if (isInApp) {
        openInstallGuideModal(true, {
          badge: 'MỞ TRÌNH DUYỆT ĐỂ CÀI',
          title: 'Bạn đang mở trong Zalo / Messenger',
          introTitle: 'Cần mở bằng Safari hoặc Chrome để cài được vào máy',
          introBody: 'Trình duyệt nhỏ bên trong Zalo/Messenger chặn tải hồ sơ cài đặt.',
          steps: [
            {
              title: 'Bấm biểu tượng ⋮ hoặc ⋯ ở góc trên phải',
              detail: 'Chọn "Mở bằng Safari" (trên iPhone) hoặc "Mở bằng Chrome" (trên Android).'
            },
            {
              title: 'Bấm lại nút 📲 Cài vào máy',
              detail: 'EarFlow sẽ tự tải gói cài đặt trực tiếp cho điện thoại của bạn.'
            }
          ],
          downloadUrl: ''
        });
        return;
      }

      if (isIos) {
        openInstallGuideModal(true, {
          badge: 'HƯỚNG DẪN CÀI TRÊN IPHONE / IPAD',
          title: '3 bước cài EarFlow ra màn hình chính',
          introTitle: 'Đang tải cấu hình cài đặt cho iPhone...',
          introBody: 'Khi hộp thoại Safari hiện lên, hãy bấm Cho phép rồi làm 3 bước cực nhanh dưới đây:',
          steps: [
            {
              title: 'Bấm "Cho phép" (Allow) trên Safari',
              detail: 'Chấp nhận tải cấu hình ứng dụng EarFlow (an toàn, không cần mật khẩu Apple ID).'
            },
            {
              title: 'Mở ứng dụng Cài đặt (Settings) của iPhone',
              detail: 'Chạm ngay dòng "Đã tải về hồ sơ" ở phía trên cùng (hoặc Cài đặt chung → Quản lý VPN & Thiết bị → EarFlow).'
            },
            {
              title: 'Bấm "Cài đặt" (Install) ở góc trên phải',
              detail: 'Nhập mật khẩu mở khóa máy → bấm Xong. Icon EarFlow sẽ hiện ngay trên màn hình chính!'
            }
          ],
          downloadUrl: '/downloads/earflow-ios.mobileconfig'
        });
        toast('Đang tải gói cài iPhone · Xem hướng dẫn 3 bước trên màn hình');
        setTimeout(() => {
          window.location.href = '/downloads/earflow-ios.mobileconfig';
        }, 260);
        return;
      }

      if (isAndroid) {
        openInstallGuideModal(true, {
          badge: 'HƯỚNG DẪN CÀI TRÊN ANDROID',
          title: 'Cài EarFlow vào điện thoại Android',
          introTitle: 'Đang tải gói cài đặt Android...',
          introBody: 'Bạn có thể cài trực tiếp qua Chrome hoặc từ tệp APK đang tải về:',
          steps: [
            {
              title: 'Cách nhanh nhất (1 chạm trên Chrome)',
              detail: 'Bấm dấu ⋮ ở góc trên phải Chrome → chọn "Cài đặt ứng dụng" (Install app) → Cài đặt.'
            },
            {
              title: 'Hoặc mở tệp earflow-android.apk vừa tải',
              detail: 'Nếu trình duyệt hỏi xác nhận, bấm "Vẫn tải xuống" rồi chạm vào tệp để cài.'
            },
            {
              title: 'Bật cho phép nguồn cài đặt (nếu máy hỏi)',
              detail: 'Xác nhận Cài đặt → mở biểu tượng EarFlow ngay trên màn hình chính.'
            }
          ],
          downloadUrl: '/downloads/earflow-android.apk'
        });
        toast('Đang tải gói cài Android · Xem hướng dẫn trên màn hình');
        setTimeout(() => {
          window.location.href = '/downloads/earflow-android.apk';
        }, 260);
        return;
      }

      openInstallGuideModal(true, {
        badge: 'CÀI ĐẶT TRÊN MÁY TÍNH / ĐIỆN THOẠI',
        title: 'Hướng dẫn cài đặt EarFlow',
        introTitle: 'Mở trên điện thoại để cài 1 chạm nhanh nhất',
        introBody: 'Bạn có thể cài ngay trên Chrome/Edge máy tính hoặc mở link tải trên iPhone/Android:',
        steps: [
          {
            title: 'Cài trên máy tính (Chrome / Edge)',
            detail: 'Bấm biểu tượng màn hình có mũi tên (Install EarFlow) ở cuối thanh địa chỉ trình duyệt.'
          },
          {
            title: 'Cài trên iPhone / Android',
            detail: 'Mở trang này bằng Safari (iPhone) hoặc Chrome (Android), rồi bấm 📲 Cài vào máy.'
          }
        ],
        downloadUrl: 'download.html'
      });
    });
  })();

  // Register PWA Service Worker & boot update check ONLY over http: or https: (safe on file://)
  if (
    typeof window !== 'undefined' &&
    window.location &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    window.addEventListener('load', () => {
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.register === 'function') {
        navigator.serviceWorker
          .register('sw.js')
          .then(reg => {
            if (reg && typeof reg.addEventListener === 'function') {
              reg.addEventListener('updatefound', () => {
                const installing = reg.installing;
                if (!installing || typeof installing.addEventListener !== 'function') return;
                installing.addEventListener('statechange', () => {
                  if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                    renderUpdateState(latestRemoteUpdate, true);
                  }
                });
              });
            }
            checkForAppUpdate({ manual: false });
          })
          .catch(() => {
            checkForAppUpdate({ manual: false });
          });
      } else {
        checkForAppUpdate({ manual: false });
      }
    });
    if ('serviceWorker' in navigator && typeof navigator.serviceWorker.addEventListener === 'function') {
      navigator.serviceWorker.addEventListener('message', e => {
        if (e && e.data && e.data.type === 'EARFLOW_SW_ACTIVATED') {
          checkForAppUpdate({ manual: false });
        }
      });
    }
    window.addEventListener('pageshow', () => checkForAppUpdate({ manual: false }));
    window.addEventListener('focus', () => checkForAppUpdate({ manual: false }));
    window.addEventListener('online', () => checkForAppUpdate({ manual: false }));
  }

  // Initial render & non-blocking permissions bootstrap
  checkPostUpdateArrival();
  renderQuickGuide();
  renderControlsState();
  renderAiState();
  renderVocabulary();
  renderHistory();
  renderSessionGlossary();
  renderLiveFeed();
  bootstrapDevicePermissions();
  completeOpenRouterPkceIfPresent();
})();
