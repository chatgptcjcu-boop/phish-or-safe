(() => {
  'use strict';

  const STORAGE_KEY = 'phish_or_safe_highscore_v1';
  const TOTAL_TIME = 60.0;
  const MAX_LIVES = 3;
  const FEEDBACK_DURATION = 1.05;

  // 題庫：涵蓋安全信件與各類釣魚手法（分級難度 1~3）
  const CASE_BANK = [
    // --- Level 1: 基礎網域與話術 ---
    {
      level: 1,
      isPhish: true,
      senderName: '台灣銀行安全中心',
      senderAddr: 'security@bot-tw-verify.xyz',
      subject: '【緊急】您的網銀帳戶將於 2 小時內凍結',
      body: '系統偵測到您的帳戶有異常跨區登入，請立即點擊下方連結重新驗證身分與密碼，否則將永久停權。',
      url: 'https://bot-tw-verify.xyz/login-check',
      reason: '官方銀行不會使用 .xyz 免費網域，也不會以「2 小時內凍結」威脅索取密碼。'
    },
    {
      level: 1,
      isPhish: false,
      senderName: 'GitHub',
      senderAddr: 'noreply@github.com',
      subject: '[GitHub] A new SSH key was added to your account',
      body: '您好，您的帳號剛新增了一組名為 "Work-Laptop" 的 SSH 金鑰。若為您本人操作，無須進行任何動作。',
      url: 'https://github.com/settings/keys',
      reason: '寄件者與連結皆為官方網域 github.com，且未強迫點擊可疑表單。'
    },
    {
      level: 1,
      isPhish: true,
      senderName: '中華郵政包裹通知',
      senderAddr: 'delivery@post-tw-claim.top',
      subject: '您的包裹因地址不詳無法投遞（待補繳運費）',
      body: '您有一件國際包裹滯留海關，請於今日內點擊連結支付 NT$45 重新派送費，逾期將退回寄件人。',
      url: 'http://post-tw-claim.top/pay-fee',
      reason: '使用可疑的 .top 網域與非加密 http:// 連線，是經典的假包裹補費詐騙。'
    },
    {
      level: 1,
      isPhish: false,
      senderName: 'Steam Support',
      senderAddr: 'noreply@steampowered.com',
      subject: '感謝您在 Steam 上的購買！',
      body: '您的數位收據已建立，交易編號 #8492014。您可隨時開啟 Steam 客戶端或前往官方網站檢視購買紀錄。',
      url: 'https://store.steampowered.com/account/history/',
      reason: '寄件網域 steampowered.com 與官方網址完全相符，屬於正常交易通知。'
    },
    {
      level: 1,
      isPhish: true,
      senderName: 'Apple 獎賞中心',
      senderAddr: 'winner@apple-gift-event.club',
      subject: '恭喜！您抽中全新 iPhone 16 Pro 體驗資格',
      body: '您的 Email 已被隨機抽中為本月幸運會員！請於 15 分鐘內填寫信用卡資訊以支付物流處理費。',
      url: 'https://apple-gift-event.club/claim-now',
      reason: '假冒 Apple 官方名義並使用 .club 網域，以限時中獎話術誘騙信用卡資料。'
    },
    {
      level: 1,
      isPhish: false,
      senderName: 'Slack',
      senderAddr: 'feedback@slack.com',
      subject: '本週工作區摘要通知',
      body: '您在「工程研發團隊」工作區共有 4 則未讀提及訊息，可開啟桌面應用程式或官方網頁查看。',
      url: 'https://app.slack.com/client',
      reason: '寄件網域與連結均為正規 slack.com，且無誘導輸入敏感資訊。'
    },

    // --- Level 2: 拼字陷阱 (Typosquatting) ---
    {
      level: 2,
      isPhish: true,
      senderName: 'PayPal Service',
      senderAddr: 'service@paypa1.com',
      subject: '您的帳戶有一筆 NT$12,800 待授權交易',
      body: '若您未授權此筆款項，請立即透過下方安全中心連結取消交易並更新您的付款憑證。',
      url: 'https://www.paypa1.com/security/cancel',
      reason: '拼字陷阱！網域中的「l」被替換成了數字「1」（paypa1.com）。'
    },
    {
      level: 2,
      isPhish: true,
      senderName: 'Google 帳號安全團隊',
      senderAddr: 'no-reply@g00gle-security.com',
      subject: '重大安全性快訊：未知裝置嘗試登入',
      body: '我們攔截了一次來自陌生裝置的登入請求，請立即確認您的帳號活動紀錄以確保安全。',
      url: 'https://g00gle-security.com/verify-device',
      reason: '拼字陷阱！使用數字「00」偽裝 Google（g00gle-security.com）。'
    },
    {
      level: 2,
      isPhish: false,
      senderName: 'Google',
      senderAddr: 'no-reply@accounts.google.com',
      subject: '安全性快訊：已在新裝置上登入',
      body: '您的 Google 帳戶剛才在新的 Chrome 裝置上登入。如果這是您本人所為，您不需採取任何行動。',
      url: 'https://myaccount.google.com/notifications',
      reason: '寄件網域為真正的 accounts.google.com，連結亦指向官方 myaccount.google.com。'
    },
    {
      level: 2,
      isPhish: true,
      senderName: 'Netflix 帳務部',
      senderAddr: 'billing@netfIix-support.com',
      subject: '您的最新一期自動扣款失敗',
      body: '由於發卡銀行拒絕授權，您的會員資格已暫停。請立即更新付款方式以免觀影中斷。',
      url: 'https://netfIix-support.com/billing',
      reason: '視覺混淆陷阱！網域中使用大寫「I」偽裝小寫「l」（netfIix-support.com）。'
    },
    {
      level: 2,
      isPhish: true,
      senderName: 'Amazon Orders',
      senderAddr: 'order-update@arnazon-care.com',
      subject: '訂單 #114-99201 異常通知',
      body: '您的訂單付款資訊需要重新確認，請點擊連結登入並核對帳單地址。',
      url: 'https://arnazon-care.com/orders',
      reason: '拼字陷阱！使用「r + n」組合成「rn」來冒充「m」（arnazon-care.com）。'
    },
    {
      level: 2,
      isPhish: false,
      senderName: 'PChome 24h購物',
      senderAddr: 'service@pchome.com.tw',
      subject: '電子發票開立通知（發票號碼：AB-12345678）',
      body: '感謝您的訂購，本次消費電子發票已開立並上傳至財政部整合服務平台，您可至顧客中心查詢。',
      url: 'https://ecvip.pchome.com.tw/web/order/list',
      reason: '寄件人與網址皆屬於台灣正規網域 pchome.com.tw，無可疑外部導向。'
    },

    // --- Level 3: 子網域偽裝與進階混淆 ---
    {
      level: 3,
      isPhish: true,
      senderName: 'Microsoft 365',
      senderAddr: 'admin@microsoft.com.auth-portal.net',
      subject: '您的企業信箱密碼今日到期',
      body: '依據公司資安政策，您的 Microsoft 365 密碼必須於今日內展期，請點擊連結保留原密碼。',
      url: 'https://login.microsoftonline.com.auth-portal.net/sso',
      reason: '子網域陷阱！真正的主網域是最後方的 auth-portal.net，前面的 microsoftonline.com 只是偽裝子網域。'
    },
    {
      level: 3,
      isPhish: true,
      senderName: 'LINE 官方帳號安全中心',
      senderAddr: 'support@line.me.account-verify.info',
      subject: '偵測到重複登入，請驗證您的認證碼',
      body: '您的 LINE 帳號在其他國家嘗試登入，請於 10 分鐘內開啟連結輸入簡訊 6 位數認證碼以鎖定裝置。',
      url: 'https://line.me.account-verify.info/unlock',
      reason: '子網域陷阱！真正的網域是 account-verify.info，且官方絕不會透過網頁索取簡訊認證碼。'
    },
    {
      level: 3,
      isPhish: false,
      senderName: 'Dropbox',
      senderAddr: 'no-reply@dropbox.com',
      subject: '您有新的共用資料夾邀請：2026_Q4_設計稿',
      body: '團隊成員已邀請您檢視「2026_Q4_設計稿」，您可以登入 Dropbox 官方帳號存取檔案。',
      url: 'https://www.dropbox.com/scl/fo/example',
      reason: '寄件人與目標網址主網域皆為正規 dropbox.com，無多餘偽裝子網域。'
    },
    {
      level: 3,
      isPhish: true,
      senderName: '國稅局退稅服務網',
      senderAddr: 'tax@nat.gov.tw-refund.cc',
      subject: '115 年度綜合所得稅溢繳退稅通知',
      body: '經系統核算您符合退稅資格 NT$6,420，請立即點擊線上申辦連結並輸入銀行帳號以利入帳。',
      url: 'https://www.nat.gov.tw-refund.cc/apply',
      reason: '假政府網域！台灣政府網站應為 .gov.tw 結尾，此處主網域為 tw-refund.cc。'
    },
    {
      level: 3,
      isPhish: false,
      senderName: 'Discord',
      senderAddr: 'noreply@discord.com',
      subject: 'Verify Login Location for Discord',
      body: '我們偵測到您從新的 IP 位置登入 Discord。若是您本人操作，請點擊驗證按鈕確認此登入位置。',
      url: 'https://discord.com/authorize-ip',
      reason: '寄件者與連結主網域皆為官方 discord.com，屬於標準的新位置登入驗證。'
    },
    {
      level: 3,
      isPhish: true,
      senderName: '蘋果客服中心',
      senderAddr: 'support@appleid-apple.com',
      subject: '您的 iCloud 儲存空間已滿，照片即將刪除',
      body: '您的雲端空間已超過上限，所有照片將於 24 小時後清除，請立即登入升級或續約方案。',
      url: 'https://appleid-apple.com/icloud/renew',
      reason: '仿冒網域！Apple 官方不會使用 appleid-apple.com 這種組合網域，正確應為 apple.com 或 icloud.com。'
    }
  ];

  // --- Web Audio API 音效合成器 ---
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    tone(freq, duration, type = 'sine', volume = 0.12, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playCorrect() {
      this.init();
      this.tone(587.33, 0.09, 'triangle', 0.14, 0);
      this.tone(880, 0.14, 'triangle', 0.14, 0.07);
    }

    playWrong() {
      this.init();
      this.tone(220, 0.14, 'sawtooth', 0.12, 0);
      this.tone(155, 0.22, 'sawtooth', 0.12, 0.1);
    }

    playClick() {
      this.init();
      this.tone(440, 0.05, 'sine', 0.06, 0);
    }

    playGameOver(won) {
      this.init();
      if (won) {
        this.tone(523.25, 0.12, 'triangle', 0.14, 0);
        this.tone(659.25, 0.12, 'triangle', 0.14, 0.1);
        this.tone(783.99, 0.14, 'triangle', 0.14, 0.2);
        this.tone(1046.5, 0.28, 'triangle', 0.16, 0.32);
      } else {
        this.tone(330, 0.16, 'sawtooth', 0.11, 0);
        this.tone(261.63, 0.18, 'sawtooth', 0.11, 0.15);
        this.tone(196, 0.3, 'sawtooth', 0.12, 0.32);
      }
    }
  }

  // --- DOM 元素參照 ---
  const dom = {
    screenStart: document.getElementById('screen-start'),
    screenGame: document.getElementById('screen-game'),
    screenPause: document.getElementById('screen-pause'),
    screenGameover: document.getElementById('screen-gameover'),

    startHighscore: document.getElementById('start-highscore'),
    btnStart: document.getElementById('btn-start'),

    hudScore: document.getElementById('hud-score'),
    hudCombo: document.getElementById('hud-combo'),
    hudLevel: document.getElementById('hud-level'),
    hudTime: document.getElementById('hud-time'),
    hudLives: document.getElementById('hud-lives'),
    btnMute: document.getElementById('btn-mute'),
    iconSoundOn: document.getElementById('icon-sound-on'),
    iconSoundOff: document.getElementById('icon-sound-off'),
    btnPause: document.getElementById('btn-pause'),
    liveIntelStatus: document.getElementById('live-intel-status'),

    canvas: document.getElementById('scanner-canvas'),
    card: document.getElementById('inspection-card'),
    emailAvatar: document.getElementById('email-avatar'),
    emailSenderName: document.getElementById('email-sender-name'),
    emailSenderAddr: document.getElementById('email-sender-addr'),
    intelBadge: document.getElementById('intel-badge'),
    caseTag: document.getElementById('case-tag'),
    emailSubject: document.getElementById('email-subject'),
    emailBody: document.getElementById('email-body'),
    emailUrl: document.getElementById('email-url'),

    feedbackBanner: document.getElementById('feedback-banner'),
    feedbackTitle: document.getElementById('feedback-title'),
    feedbackReason: document.getElementById('feedback-reason'),

    btnSafe: document.getElementById('btn-safe'),
    btnPhish: document.getElementById('btn-phish'),

    btnResume: document.getElementById('btn-resume'),
    btnPauseRestart: document.getElementById('btn-pause-restart'),
    btnPauseHome: document.getElementById('btn-pause-home'),

    endBadge: document.getElementById('end-badge'),
    endRank: document.getElementById('end-rank'),
    newRecordBadge: document.getElementById('new-record-badge'),
    endScore: document.getElementById('end-score'),
    endHighscore: document.getElementById('end-highscore'),
    endAccuracy: document.getElementById('end-accuracy'),
    endCombo: document.getElementById('end-combo'),
    btnRestart: document.getElementById('btn-restart'),
    btnHome: document.getElementById('btn-home')
  };

  const sound = new SoundEngine();
  const ctx = dom.canvas.getContext('2d');

  // --- 遊戲狀態 ---
  const state = {
    mode: 'START', // START | PLAYING | PAUSED | GAME_OVER
    score: 0,
    highScore: 0,
    lives: MAX_LIVES,
    timeLeft: TOTAL_TIME,
    combo: 0,
    maxCombo: 0,
    answeredCount: 0,
    correctCount: 0,
    level: 1,
    questionTimer: 12,
    questionMaxTime: 12,
    feedbackTimer: 0,
    isShowingFeedback: false,
    currentCase: null,
    queue: [],
    lastFrameTime: 0,
    radarAngle: 0,
    stampText: '',
    stampColor: '#22d3ee',
    stampAlpha: 0,
    particles: []
  };

  // --- 工具函式 ---
  function loadHighScore() {
    try {
      const val = Number(localStorage.getItem(STORAGE_KEY) || 0);
      return Number.isFinite(val) && val >= 0 ? val : 0;
    } catch {
      return 0;
    }
  }

  function saveHighScore(score) {
    try {
      localStorage.setItem(STORAGE_KEY, String(score));
    } catch {
      // 忽略無痕模式或受限環境
    }
  }

  function shuffle(array) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  let liveCases = [];

  async function loadLiveCases() {
    try {
      const resp = await fetch('./cases-latest.json', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (Array.isArray(data.cases) && data.cases.length > 0) {
        liveCases = data.cases;
        if (dom.liveIntelStatus) {
          dom.liveIntelStatus.textContent = `✓ 已同步 165 最新真實情資 ${liveCases.length} 筆（更新：${data.updatedAt || '近期'}）`;
          dom.liveIntelStatus.classList.add('is-live');
        }
        return;
      }
      throw new Error('Empty live cases');
    } catch {
      if (dom.liveIntelStatus) {
        dom.liveIntelStatus.textContent = '使用內建精選資安題庫（離線／本機模式）';
      }
    }
  }

  function buildQueueForLevel(level) {
    const safePool = CASE_BANK.filter((c) => !c.isPhish && c.level <= level);
    const builtinPhish = CASE_BANK.filter((c) => c.isPhish && c.level <= level);
    const liveSample = shuffle(liveCases).slice(0, 6);
    const phishPool = shuffle([...builtinPhish, ...liveSample]).slice(0, Math.max(safePool.length + 2, 6));

    const combined = shuffle([...shuffle(safePool), ...phishPool]);
    return combined.filter((item, idx, arr) => idx === 0 || item !== arr[idx - 1]);
  }

  function getQuestionLimit(level) {
    if (level === 1) return 12;
    if (level === 2) return 10;
    return 8.5;
  }

  // --- 畫面切換 ---
  function showScreen(target) {
    dom.screenStart.classList.remove('active');
    dom.screenGame.classList.remove('active');
    dom.screenGameover.classList.remove('active');
    dom.screenPause.classList.add('hidden');

    if (target === 'START') dom.screenStart.classList.add('active');
    if (target === 'PLAYING') dom.screenGame.classList.add('active');
    if (target === 'PAUSED') {
      dom.screenGame.classList.add('active');
      dom.screenPause.classList.remove('hidden');
    }
    if (target === 'GAME_OVER') dom.screenGameover.classList.add('active');
  }

  // --- HUD 更新 ---
  function renderLives() {
    dom.hudLives.innerHTML = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      const lost = i >= state.lives;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('class', `life-icon ${lost ? 'lost' : ''}`);
      svg.innerHTML = '<path fill="currentColor" d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z"/>';
      dom.hudLives.appendChild(svg);
    }
  }

  function updateHUD() {
    dom.hudScore.textContent = String(state.score);
    dom.hudCombo.textContent = `x${Math.max(1, state.combo)}`;
    dom.hudLevel.textContent = `LV.${state.level}`;
    dom.hudTime.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
    dom.hudTime.classList.toggle('urgent', state.timeLeft <= 10);
  }

  // --- 題目呈現 ---
  function nextCase() {
    if (state.queue.length === 0) {
      state.queue = buildQueueForLevel(state.level);
    }
    const item = state.queue.shift();
    state.currentCase = item;
    state.questionMaxTime = getQuestionLimit(state.level);
    state.questionTimer = state.questionMaxTime;
    state.isShowingFeedback = false;

    dom.card.classList.remove('flash-safe', 'flash-phish');
    dom.feedbackBanner.classList.add('hidden');
    dom.btnSafe.disabled = false;
    dom.btnPhish.disabled = false;

    const initial = item.senderName.trim().charAt(0).toUpperCase() || '?';
    dom.emailAvatar.textContent = initial;
    dom.emailSenderName.textContent = item.senderName;
    dom.emailSenderAddr.textContent = `<${item.senderAddr}>`;
    if (dom.intelBadge) {
      dom.intelBadge.classList.toggle('hidden', !item.isLiveIntel);
    }
    dom.caseTag.textContent = `CASE #${String(state.answeredCount + 1).padStart(2, '0')}`;
    dom.emailSubject.textContent = item.subject;
    dom.emailBody.textContent = item.body;
    dom.emailUrl.textContent = item.url;
  }

  // --- 粒子與印章特效 ---
  function spawnParticles(color) {
    const rect = dom.canvas.getBoundingClientRect();
    const cx = rect.width * 0.5;
    const cy = rect.height * 0.45;
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
      const speed = 50 + Math.random() * 130;
      state.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color
      });
    }
  }

  function triggerStamp(text, color) {
    state.stampText = text;
    state.stampColor = color;
    state.stampAlpha = 1.0;
  }

  // --- 判定邏輯 ---
  function submitAnswer(userChosePhish, timedOut = false) {
    if (state.mode !== 'PLAYING' || state.isShowingFeedback || !state.currentCase) return;

    state.isShowingFeedback = true;
    state.feedbackTimer = FEEDBACK_DURATION;
    state.answeredCount += 1;

    dom.btnSafe.disabled = true;
    dom.btnPhish.disabled = true;

    const actualPhish = state.currentCase.isPhish;
    const isCorrect = !timedOut && userChosePhish === actualPhish;

    if (isCorrect) {
      state.correctCount += 1;
      state.combo += 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo);

      const speedRatio = Math.max(0, state.questionTimer / state.questionMaxTime);
      const basePoints = 100 + Math.round(speedRatio * 50);
      const multiplier = Math.min(3, 1 + Math.floor((state.combo - 1) / 2) * 0.5);
      state.score += Math.round(basePoints * multiplier);

      // 依答對題數提升難度
      if (state.correctCount >= 8) state.level = 3;
      else if (state.correctCount >= 4) state.level = 2;

      sound.playCorrect();
      dom.card.classList.add('flash-safe');
      dom.feedbackBanner.className = 'feedback-banner is-correct';
      dom.feedbackTitle.textContent = actualPhish ? '✓ 成功攔截釣魚詐騙！' : '✓ 確認為安全信件！';
      triggerStamp(actualPhish ? 'PHISH BLOCKED' : 'SAFE VERIFIED', '#10b981');
      spawnParticles('#10b981');
    } else {
      state.combo = 0;
      state.lives -= 1;
      renderLives();

      sound.playWrong();
      dom.card.classList.add('flash-phish');
      dom.feedbackBanner.className = 'feedback-banner is-wrong';
      dom.feedbackTitle.textContent = timedOut ? '⚠ 鑑識超時！防線受損' : '✗ 誤判！防線受損 (-1 護盾)';
      triggerStamp(timedOut ? 'TIMEOUT' : 'BREACH!', '#f43f5e');
      spawnParticles('#f43f5e');
    }

    dom.feedbackReason.textContent = state.currentCase.reason;
    dom.feedbackBanner.classList.remove('hidden');
    updateHUD();

    if (state.lives <= 0) {
      state.feedbackTimer = 0.75;
    }
  }

  // --- 遊戲生命週期 ---
  function startGame() {
    sound.init();
    sound.playClick();

    state.mode = 'PLAYING';
    state.score = 0;
    state.lives = MAX_LIVES;
    state.timeLeft = TOTAL_TIME;
    state.combo = 0;
    state.maxCombo = 0;
    state.answeredCount = 0;
    state.correctCount = 0;
    state.level = 1;
    state.isShowingFeedback = false;
    state.feedbackTimer = 0;
    state.particles = [];
    state.stampAlpha = 0;
    state.queue = buildQueueForLevel(1);

    showScreen('PLAYING');
    resizeCanvas();
    renderLives();
    updateHUD();
    nextCase();

    state.lastFrameTime = performance.now();
  }

  function endGame(won) {
    state.mode = 'GAME_OVER';
    sound.playGameOver(won);

    const isNewRecord = state.score > state.highScore;
    if (isNewRecord) {
      state.highScore = state.score;
      saveHighScore(state.highScore);
    }

    const accuracy = state.answeredCount > 0
      ? Math.round((state.correctCount / state.answeredCount) * 100)
      : 0;

    let rank = 'D 級實習鑑識員';
    if (won && accuracy >= 90 && state.score >= 1200) rank = 'S 級首席資安鑑識官';
    else if (won && accuracy >= 75) rank = 'A 級資深威脅分析師';
    else if (won) rank = 'B 級防線守衛官';
    else if (state.score >= 400) rank = 'C 級資安見習生';

    dom.endBadge.textContent = won ? '任務完成（撐過 60 秒）' : '防線失守（護盾歸零）';
    dom.endBadge.classList.toggle('failed', !won);
    dom.endRank.textContent = rank;
    dom.newRecordBadge.classList.toggle('hidden', !isNewRecord);

    dom.endScore.textContent = String(state.score);
    dom.endHighscore.textContent = String(state.highScore);
    dom.endAccuracy.textContent = `${accuracy}%`;
    dom.endCombo.textContent = `x${Math.max(1, state.maxCombo)}`;
    dom.startHighscore.textContent = String(state.highScore);

    showScreen('GAME_OVER');
  }

  function togglePause() {
    if (state.mode === 'PLAYING') {
      state.mode = 'PAUSED';
      sound.playClick();
      showScreen('PAUSED');
    } else if (state.mode === 'PAUSED') {
      state.mode = 'PLAYING';
      sound.playClick();
      showScreen('PLAYING');
      state.lastFrameTime = performance.now();
    }
  }

  function goHome() {
    state.mode = 'START';
    sound.playClick();
    dom.startHighscore.textContent = String(state.highScore);
    showScreen('START');
  }

  function toggleMute() {
    const muted = sound.toggleMute();
    dom.iconSoundOn.classList.toggle('hidden', muted);
    dom.iconSoundOff.classList.toggle('hidden', !muted);
  }

  // --- Canvas 尺寸與繪製 ---
  function resizeCanvas() {
    const rect = dom.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    dom.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    dom.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawCanvas(dt) {
    const rect = dom.canvas.parentElement.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (w <= 0 || h <= 0) return;

    ctx.clearRect(0, 0, w, h);

    // 網格背景
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.lineWidth = 1;
    const step = 24;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // 左側雷達圖示
    const radarX = 42;
    const radarY = h * 0.45;
    const radarR = Math.min(24, h * 0.34);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(radarX, radarY, radarR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(radarX, radarY, radarR * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    // 雷達掃描線
    const sx = radarX + Math.cos(state.radarAngle) * radarR;
    const sy = radarY + Math.sin(state.radarAngle) * radarR;
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(radarX, radarY);
    ctx.lineTo(sx, sy);
    ctx.stroke();

    // 中央即時掃描波形
    ctx.strokeStyle = state.isShowingFeedback
      ? state.stampColor
      : 'rgba(34, 211, 238, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const waveStart = radarX + radarR + 18;
    const waveEnd = w - 18;
    for (let x = waveStart; x <= waveEnd; x += 4) {
      const norm = (x - waveStart) / Math.max(1, waveEnd - waveStart);
      const amp = Math.sin(norm * Math.PI) * (h * 0.22);
      const y =
        radarY +
        Math.sin(x * 0.08 + state.radarAngle * 3.5) * amp * 0.65 +
        Math.cos(x * 0.19 - state.radarAngle * 2) * amp * 0.35;
      if (x === waveStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 粒子特效
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 動態鑑識印章文字
    if (state.stampAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = state.stampAlpha;
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = state.stampColor;
      ctx.fillText(state.stampText, w * 0.52, radarY);
      ctx.restore();
    }

    // 底部單題限時進度條
    const barH = 5;
    const ratio = Math.max(0, Math.min(1, state.questionTimer / state.questionMaxTime));
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = ratio > 0.3 ? '#22d3ee' : '#f43f5e';
    ctx.fillRect(0, h - barH, w * ratio, barH);
  }

  // --- 主迴圈 ---
  function gameLoop(now) {
    const rawDt = (now - state.lastFrameTime) / 1000;
    const dt = Math.min(0.1, Math.max(0, rawDt));
    state.lastFrameTime = now;

    if (state.mode === 'PLAYING') {
      state.radarAngle += dt * 3.2;
      if (state.stampAlpha > 0) {
        state.stampAlpha = Math.max(0, state.stampAlpha - dt * 1.15);
      }

      // 總時間倒數
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        updateHUD();
        endGame(state.lives > 0);
      } else if (state.isShowingFeedback) {
        state.feedbackTimer -= dt;
        if (state.feedbackTimer <= 0) {
          if (state.lives <= 0) {
            endGame(false);
          } else {
            nextCase();
          }
        }
      } else {
        // 單題限時倒數
        state.questionTimer -= dt;
        if (state.questionTimer <= 0) {
          state.questionTimer = 0;
          submitAnswer(false, true);
        }
      }

      updateHUD();
      drawCanvas(dt);
    }

    requestAnimationFrame(gameLoop);
  }

  // --- 事件綁定 ---
  dom.btnStart.addEventListener('click', startGame);
  dom.btnRestart.addEventListener('click', startGame);
  dom.btnPauseRestart.addEventListener('click', startGame);
  dom.btnHome.addEventListener('click', goHome);
  dom.btnPauseHome.addEventListener('click', goHome);

  dom.btnSafe.addEventListener('click', () => submitAnswer(false));
  dom.btnPhish.addEventListener('click', () => submitAnswer(true));
  dom.btnPause.addEventListener('click', togglePause);
  dom.btnResume.addEventListener('click', togglePause);
  dom.btnMute.addEventListener('click', toggleMute);

  window.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (key === 'm') {
      toggleMute();
      return;
    }

    if (key === 'p' || e.key === 'Escape') {
      if (state.mode === 'PLAYING' || state.mode === 'PAUSED') {
        togglePause();
      }
      return;
    }

    if (state.mode === 'PLAYING' && !state.isShowingFeedback) {
      if (e.key === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        submitAnswer(false);
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        submitAnswer(true);
      }
    }
  });

  window.addEventListener('resize', () => {
    if (state.mode === 'PLAYING' || state.mode === 'PAUSED') {
      resizeCanvas();
    }
  });

  // --- 初始化 ---
  state.highScore = loadHighScore();
  dom.startHighscore.textContent = String(state.highScore);
  loadLiveCases();
  showScreen('START');
  state.lastFrameTime = performance.now();
  requestAnimationFrame(gameLoop);
})();
