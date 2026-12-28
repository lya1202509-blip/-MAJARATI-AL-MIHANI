const COMMON_SUBJECTS = [
  'التربية الإسلامية',
  'اللغة العربية',
  'اللغة الإنكليزية',
  'الرياضيات',
  'الطبيعيات'
];

const DEPARTMENT_SUBJECTS = {
  'الكهرباء': ['علوم الكهرباء', 'التدريب العملي', 'الرسم الصناعي'],
  'التبريد والتكييف': ['علوم التكييف', 'التدريب العملي للتبريد', 'الرسم الصناعي'],
  'الصناعة والميكانيك': ['الميكانيك الهندسي', 'التدريب العملي', 'الرسم الصناعي'],
  'الحاسبات': ['معمارية الحاسوب', 'البرمجة والتطبيقات', 'صيانة الحاسوب']
};

const DEFAULT_QUESTIONS = [
  { id: 'q1', subject: 'علوم الكهرباء', text: 'وحدة قياس التيار الكهربائي في النظام الدولي هي:', options: ['الفولت', 'الأمبير', 'الأوم', 'الواط'], correct: 1 },
  { id: 'q2', subject: 'علوم الكهرباء', text: 'عند ربط مقاومتين متساويتين على التوازي فإن المقاومة المكافئة تساوي:', options: ['ضعف إحداهما', 'نصف إحداهما', 'مجموعهما', 'صفراً'], correct: 1 },
  { id: 'q3', subject: 'الرياضيات', text: 'مشتقة الدالة الثابتة تساوي:', options: ['1', 'نفس الثابت', '0', 'غير معرفة'], correct: 2 },
  { id: 'q4', subject: 'الطبيعيات', text: 'تُقاس القدرة الكهربائية بوحدة:', options: ['الجول', 'الواط', 'الكولوم', 'الهرتز'], correct: 1 },
  { id: 'q5', subject: 'علوم التكييف', text: 'الجزء المسؤول عن رفع ضغط ودرجة حرارة وسيط التبريد هو:', options: ['المبخر', 'المكثف', 'الضاغط', 'صمام التمدد'], correct: 2 },
  { id: 'q6', subject: 'معمارية الحاسوب', text: 'وحدة الحساب والمنطق في المعالج تُختصر بـ:', options: ['RAM', 'ALU', 'ROM', 'BIOS'], correct: 1 }
];

const DEFAULT_LECTURES = [
  { title: 'مراجعة الفصل الأول — أساسيات الدوائر', subject: 'علوم الكهرباء', duration: '35 دقيقة' },
  { title: 'قواعد اللغة العربية — أسلوب الاستفهام', subject: 'اللغة العربية', duration: '40 دقيقة' },
  { title: 'حلول وزارية — التفاضل والتكامل', subject: 'الرياضيات', duration: '45 دقيقة' }
];

const SHOP_ITEMS = [
  { id: 'theme_nebula', name: 'ثيم سديم الذهب', cost: 60 },
  { id: 'badge_star', name: 'وسام المثابرة الذهبي', cost: 45 },
  { id: 'farm_greenhouse', name: 'بيت زجاجي للمزرعة', cost: 80 }
];

// Supabase retained as an inactive compatibility placeholder during migration.
let sb = null;
const firebaseAuth = window.firebaseAuth;
const firebaseDb = window.firebaseDb;
// The developer identity is also enforced by Firestore Security Rules.
const OWNER_EMAIL = 'lya120257@gmail.com';
function isOwnerAccount(user) {
  return !!user?.email && user.email.toLowerCase() === OWNER_EMAIL;
}
let world3DRenderer = null;
let world3DScene = null;
let world3DCamera = null;
let world3DFrame = 0;
let world3DGroup = null;

let authMode = 'login';
let currentUser = null;
let activeExamQuestions = [];
let examTimerInt = null;
let focusTimerInt = null;
let focusRemaining = 1800;

const localDB = (() => {
  try { return JSON.parse(localStorage.getItem('majarati_full_db') || 'null') || null; }
  catch (_) { return null; }
})() || {
  questions: DEFAULT_QUESTIONS,
  schedule: [{ subject: 'مراجعة علوم الكهرباء', time: '16:00' }],
  attempts: [],
  ledger: [{ delta: 120, reason: 'رصيد ترحيبي', time: 'الآن' }],
  auditLogs: [],
  ownedItems: [],
  world: { planet: 1, farm: 1, house: 1 },
  stars: 120,
  dept: 'الكهرباء',
  name: 'طالب السادس المهني',
  role: 'student',
  devView: false
};
localDB.questions = Array.isArray(localDB.questions) ? localDB.questions : DEFAULT_QUESTIONS.slice();
localDB.schedule = Array.isArray(localDB.schedule) ? localDB.schedule : [];
localDB.attempts = Array.isArray(localDB.attempts) ? localDB.attempts : [];
localDB.ledger = Array.isArray(localDB.ledger) ? localDB.ledger : [];
localDB.auditLogs = Array.isArray(localDB.auditLogs) ? localDB.auditLogs : [];
localDB.ownedItems = Array.isArray(localDB.ownedItems) ? localDB.ownedItems : [];
localDB.world = localDB.world && typeof localDB.world === 'object' ? localDB.world : { planet: 1, farm: 1, house: 1 };
localDB.world = { planet: 1, farm: 1, house: 1, ...localDB.world };

function persistLocal() {
  localStorage.setItem('majarati_full_db', JSON.stringify(localDB));
}

function switchAuthTab(mode) {
  authMode = mode;
  document.getElementById('btnTabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('btnTabSignup').classList.toggle('active', mode === 'signup');
  document.getElementById('signupExtra').classList.toggle('hidden', mode === 'login');
}

async function handleAuthSubmit() {
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPass').value;
  const msgEl = document.getElementById('authMsg');
  msgEl.textContent = ''; msgEl.className = 'bad';
  if (!email || !password) { msgEl.textContent = 'يرجى إدخال البريد الإلكتروني وكلمة المرور.'; return; }
  if (!firebaseAuth || !firebaseDb) { msgEl.textContent = 'تعذر الاتصال بـ Firebase. تحقق من إعدادات الربط.'; return; }
  const submitButton = document.querySelector('#authScreen button.primary');
  if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'جارٍ التحقق...'; }
  try {
    let credential;
    if (authMode === 'signup') {
      const name = document.getElementById('authName').value.trim() || 'طالب جديد';
      const dept = document.getElementById('authDept').value;
      credential = await firebaseAuth.createUserWithEmailAndPassword(email, password);
      await credential.user.updateProfile({ displayName: name });
      await firebaseDb.collection('profiles').doc(credential.user.uid).set({
        display_name: name, department: dept, role: isOwnerAccount(credential.user) ? 'owner' : 'student', stars_balance: 0,
        created_at: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else credential = await firebaseAuth.signInWithEmailAndPassword(email, password);
    await loadProfileFromFirebase(credential.user);
  } catch (error) {
    const code = String(error?.code || '');
    msgEl.textContent = code.includes('email-already-in-use') ? 'هذا البريد مسجّل مسبقاً.'
      : code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found') ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
      : code.includes('weak-password') ? 'كلمة المرور ضعيفة؛ استخدم 6 أحرف أو أكثر.'
      : code.includes('permission-denied') ? 'صلاحيات قاعدة البيانات تحتاج إعداداً؛ أخبرني بالخطأ.'
      : (error?.message || 'حدث خطأ أثناء تسجيل الدخول.');
  } finally {
    if (submitButton) { submitButton.disabled = false; submitButton.textContent = 'دخول إلى المنصة'; }
  }
}
async function loadProfileFromFirebase(user) {
  currentUser = user;
  const owner = isOwnerAccount(user);
  const ref = firebaseDb.collection('profiles').doc(user.uid);
  let snap = await ref.get();
  if (!snap.exists) {
    await ref.set({
      display_name: user.displayName || 'طالب جديد',
      department: 'الكهرباء',
      role: owner ? 'owner' : 'student',
      stars_balance: 0,
      created_at: firebase.firestore.FieldValue.serverTimestamp()
    });
    snap = await ref.get();
  }
  let profile = snap.data() || {};
  // The verified developer email is checked again by Firestore Rules.
  if (owner && profile.role !== 'owner') {
    await ref.update({ role: 'owner' });
    snap = await ref.get();
    profile = snap.data() || {};
  }
  localDB.name = profile.display_name || user.displayName || 'طالب مجرتي';
  localDB.role = owner ? 'owner' : 'student';
  localDB.dept = profile.department || localDB.dept;
  localDB.stars = Number(profile.stars_balance || 0);
  const worldSnap = await firebaseDb.collection('user_worlds').doc(user.uid).get();
  if (worldSnap.exists) {
    const w = worldSnap.data() || {};
    localDB.world = { planet: Number(w.planet_level || 1), farm: Number(w.farm_level || 1), house: Number(w.house_level || 1), ...(w.world || {}) };
    localDB.ownedItems = Array.isArray(w.owned_items) ? w.owned_items : localDB.ownedItems;
  } else {
    await firebaseDb.collection('user_worlds').doc(user.uid).set({
      planet_level: 1, farm_level: 1, house_level: 1, owned_items: [], updated_at: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
  persistLocal();
  enterApp();
}

function enterDemoMode() {
  currentUser = { id: 'demo-user' };
  localDB.role = 'student'; // الوضع التجريبي لا يمنح صلاحيات المطور
  enterApp();
}

function enterApp() {
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  initUI();
}

async function logoutUser() {
  if (firebaseAuth) await firebaseAuth.signOut();
  location.reload();
}

function initUI() {
  const deptSel = document.getElementById('deptSelect');
  deptSel.innerHTML = Object.keys(DEPARTMENT_SUBJECTS)
    .map(d => `<option value="${d}" ${d === localDB.dept ? 'selected' : ''}>${d}</option>`).join('');

  const modeBtn = document.getElementById('modeToggleBtn');
  if (localDB.role === 'owner') {
    modeBtn.classList.remove('hidden');
  } else {
    modeBtn.classList.add('hidden');
    localDB.devView = false;
  }

  renderAll();
}

function toggleDevMode() {
  if (localDB.role !== 'owner') return;
  localDB.devView = !localDB.devView;
  persistLocal();
  renderAll();
}

function changeDepartment(dept) {
  localDB.dept = dept;
  persistLocal();
  renderAll();
}

function switchTab(tab, btn) {
  document.querySelectorAll('main section').forEach(s => s.classList.add('hidden'));
  document.getElementById('tab-' + tab).classList.remove('hidden');
  document.querySelectorAll('.bottom-nav button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function renderAll() {
  document.getElementById('starsBadge').textContent = `★ ${localDB.stars}`;
  document.getElementById('currentDeptBadge').textContent = localDB.dept;
  document.getElementById('headerSub').textContent = `مرحباً ${localDB.name}`;
  document.getElementById('modeToggleBtn').textContent = localDB.devView ? 'وضع الطالب' : 'وضع المطور';
  document.getElementById('developerPanel').classList.toggle('hidden', !(localDB.role === 'owner' && localDB.devView));

  const spec = DEPARTMENT_SUBJECTS[localDB.dept] || [];
  document.getElementById('commonSubjectsGrid').innerHTML = COMMON_SUBJECTS
    .map(s => `<div class="subject-tile"><strong>${s}</strong><div class="muted" style="font-size:0.78rem;">مادة مشتركة</div></div>`).join('');
  document.getElementById('specSubjectsGrid').innerHTML = spec
    .map(s => `<div class="subject-tile"><strong>${s}</strong><div class="muted" style="font-size:0.78rem;">تخصص ${localDB.dept}</div></div>`).join('');

  const allowedSubjects = [...COMMON_SUBJECTS, ...spec];
  const subjOptions = allowedSubjects.map(s => `<option value="${s}">${s}</option>`).join('');
  document.getElementById('examSubjectSelect').innerHTML = subjOptions;
  document.getElementById('devQSubject').innerHTML = subjOptions;

  const deptQuestions = localDB.questions.filter(q => allowedSubjects.includes(q.subject));
  document.getElementById('bankCountBadge').textContent = `${deptQuestions.length} سؤال متاح لقسمك`;

  document.getElementById('progressSummary').textContent =
    `الامتحانات المنجزة: ${localDB.attempts.length} | الرصيد: ${localDB.stars} ★`;

  document.getElementById('attemptsHistory').innerHTML = localDB.attempts.length
    ? localDB.attempts.map(a => `<div class="log-row"><span>${a.subject} (${a.score}/${a.total})</span><span class="muted">${a.time}</span></div>`).join('')
    : '<p class="muted">لا توجد محاولات مسجلة بعد.</p>';

  document.getElementById('lecturesList').innerHTML = DEFAULT_LECTURES
    .map(l => `<div class="log-row"><span>${l.title} <small class="muted">(${l.subject})</small></span><span class="pill">${l.duration}</span></div>`).join('');

  document.getElementById('scheduleList').innerHTML = localDB.schedule
    .map((item, i) => `<div class="log-row"><span>⏰ ${item.subject} — ${item.time}</span><button class="ghost" onclick="removeSchedule(${i})">حذف</button></div>`).join('');

  document.getElementById('planetDesc').textContent = `المستوى ${localDB.world.planet} — مرافق فضائية مطورة`;
  document.getElementById('farmDesc').textContent = `المستوى ${localDB.world.farm} — محاصيل وأشجار`;
  document.getElementById('houseDesc').textContent = `المستوى ${localDB.world.house} — غرف وتوسعات`;

  document.getElementById('shopGrid').innerHTML = SHOP_ITEMS.map(it => {
    const owned = localDB.ownedItems.includes(it.id);
    return `<div class="subject-tile">
      <strong>${it.name}</strong>
      <p class="muted" style="font-size:0.8rem;">التكلفة: ${it.cost} ★</p>
      <button class="${owned ? 'ghost' : 'primary'}" ${owned ? 'disabled' : ''} onclick="buyShopItem('${it.id}', ${it.cost}, '${it.name}')">
        ${owned ? 'مملوك ✓' : 'شراء'}
      </button>
    </div>`;
  }).join('');

  const board = [
    { name: localDB.name + ' (أنت)', stars: localDB.stars },
    { name: 'سجاد كريم', stars: 340 },
    { name: 'مريم عادل', stars: 290 },
    { name: 'مصطفى حيدر', stars: 215 }
  ].sort((a, b) => b.stars - a.stars);

  document.getElementById('leaderboardList').innerHTML = board
    .map((u, idx) => `<div class="log-row"><span>#${idx + 1} ${u.name}</span><span class="pill">★ ${u.stars}</span></div>`).join('');

  document.getElementById('starLedgerList').innerHTML = localDB.ledger
    .map(l => `<div class="log-row"><span>${l.reason}</span><span class="${l.delta >= 0 ? 'ok' : 'bad'}">${l.delta >= 0 ? '+' : ''}${l.delta} ★</span></div>`).join('');

  document.getElementById('auditLogsList').innerHTML = localDB.auditLogs
    .map(a => `<div class="log-row"><span>${a.action}</span><span class="muted">${a.time}</span></div>`).join('');
}

function recordStars(delta, reason) {
  localDB.stars = Math.max(0, localDB.stars + delta);
  localDB.ledger.unshift({ delta, reason, time: new Date().toLocaleTimeString('ar-IQ') });
  persistLocal();
  renderAll();
}

function startGeneratedExam() {
  const subject = document.getElementById('examSubjectSelect').value;
  const count = Number(document.getElementById('examCountSelect').value);
  const pool = localDB.questions.filter(q => q.subject === subject);
  const fallbackPool = pool.length ? pool : localDB.questions;
  activeExamQuestions = fallbackPool.slice(0, count);

  document.getElementById('activeExamBox').classList.remove('hidden');
  document.getElementById('examResultBox').innerHTML = '';
  document.getElementById('examTitleText').textContent = `اختبار: ${subject}`;

  document.getElementById('examQuestionsList').innerHTML = activeExamQuestions.map((q, idx) => `
    <div class="q-box">
      <div><strong>${idx + 1}. ${q.text}</strong></div>
      ${q.options.map((o, oi) => `
        <label class="opt-row">
          <input type="radio" name="ans_${idx}" value="${oi}" /> ${o}
        </label>
      `).join('')}
    </div>
  `).join('');

  clearInterval(examTimerInt);
  let sec = activeExamQuestions.length * 60;
  examTimerInt = setInterval(() => {
    sec = Math.max(0, sec - 1);
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    document.getElementById('examTimerText').textContent = `${m}:${s}`;
    if (sec === 0) { clearInterval(examTimerInt); submitExam(); }
  }, 1000);
}

function submitExam() {
  clearInterval(examTimerInt);
  let score = 0;
  const details = activeExamQuestions.map((q, idx) => {
    const chosen = Number(document.querySelector(`input[name="ans_${idx}"]:checked`)?.value ?? -1);
    const ok = chosen === q.correct;
    if (ok) score++;
    return `<div class="${ok ? 'ok' : 'bad'}">س${idx + 1}: ${ok ? 'إجابة صحيحة' : 'خطأ — الصحيح: ' + q.options[q.correct]}</div>`;
  });

  const subject = document.getElementById('examSubjectSelect').value;
  localDB.attempts.unshift({ subject, score, total: activeExamQuestions.length, time: new Date().toLocaleTimeString('ar-IQ') });
  const earned = score * 10;
  recordStars(earned, `اجتياز اختبار ${subject} (${score}/${activeExamQuestions.length})`);

  document.getElementById('activeExamBox').classList.add('hidden');
  document.getElementById('examResultBox').innerHTML =
    `<div class="inner-card"><strong>النتيجة النهائية: ${score} من ${activeExamQuestions.length} (+${earned} ★)</strong>${details.join('')}</div>`;
}

function resetFocusTimer() {
  clearInterval(focusTimerInt);
  focusRemaining = Number(document.getElementById('focusDuration').value) * 60;
  updateFocusText();
}
function startFocusTimer() {
  clearInterval(focusTimerInt);
  focusTimerInt = setInterval(() => {
    focusRemaining = Math.max(0, focusRemaining - 1);
    updateFocusText();
    if (focusRemaining === 0) { clearInterval(focusTimerInt); finishFocusSession(); }
  }, 1000);
}
function updateFocusText() {
  const m = String(Math.floor(focusRemaining / 60)).padStart(2, '0');
  const s = String(focusRemaining % 60).padStart(2, '0');
  document.getElementById('focusTimerDisplay').textContent = `${m}:${s}`;
}
function finishFocusSession() {
  clearInterval(focusTimerInt);
  recordStars(15, 'إكمال جلسة تركيز دراسية');
  resetFocusTimer();
}

function addScheduleItem() {
  const subject = document.getElementById('schedSubject').value.trim();
  const time = document.getElementById('schedTime').value;
  if (!subject) return;
  localDB.schedule.push({ subject, time });
  document.getElementById('schedSubject').value = '';
  persistLocal();
  renderAll();
}
function removeSchedule(idx) {
  localDB.schedule.splice(idx, 1);
  persistLocal();
  renderAll();
}

function upgradeWorld(type, cost) {
  if (localDB.stars < cost) return alert('رصيد النجوم غير كافٍ.');
  localDB.world[type] += 1;
  recordStars(-cost, `تطوير ${type} إلى المستوى ${localDB.world[type]}`);
}

function buyShopItem(id, cost, name) {
  if (localDB.stars < cost) return alert('رصيد النجوم غير كافٍ.');
  localDB.ownedItems.push(id);
  recordStars(-cost, `شراء من المتجر: ${name}`);
}

function devAddQuestion() {
  if (localDB.role !== 'owner') return;
  const subject = document.getElementById('devQSubject').value;
  const text = document.getElementById('devQText').value.trim();
  const options = [0, 1, 2, 3].map(i => document.getElementById('devOpt' + i).value.trim());
  const correct = Number(document.getElementById('devCorrect').value);
  if (!text || options.some(o => !o)) return alert('يرجى ملء نص السؤال والخيارات الأربعة.');

  localDB.questions.unshift({ id: 'q_' + Date.now(), subject, text, options, correct });
  localDB.auditLogs.unshift({ action: `إضافة سؤال في ${subject}`, time: new Date().toLocaleTimeString('ar-IQ') });
  document.getElementById('devQText').value = '';
  [0, 1, 2, 3].forEach(i => document.getElementById('devOpt' + i).value = '');
  persistLocal();
  renderAll();
}

function importQuestionsFromTxt(evt) {
  if (localDB.role !== 'owner') return;
  const file = evt.target.files[0];
  if (!file) return;
  const subject = document.getElementById('devQSubject').value;
  const reader = new FileReader();
  reader.onload = () => {
    const lines = reader.result.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let added = 0;
    lines.forEach(line => {
      const parts = line.split('|').map(p => p.trim());
      if (parts.length >= 6) {
        const correct = Math.min(3, Math.max(0, Number(parts[5]) - 1));
        localDB.questions.unshift({
          id: 'imp_' + Date.now() + '_' + added,
          subject,
          text: parts[0],
          options: [parts[1], parts[2], parts[3], parts[4]],
          correct
        });
        added++;
      }
    });
    localDB.auditLogs.unshift({ action: `استيراد ${added} سؤال من ملف TXT`, time: new Date().toLocaleTimeString('ar-IQ') });
    persistLocal();
    renderAll();
    alert(`تم استيراد ${added} سؤال بنجاح.`);
  };
  reader.readAsText(file, 'UTF-8');
}

function devGrantStars() {
  if (localDB.role !== 'owner') return;
  const delta = Number(document.getElementById('devStarsDelta').value || 0);
  if (!delta) return;
  localDB.auditLogs.unshift({ action: `تعديل نجوم إداري (${delta})`, time: new Date().toLocaleTimeString('ar-IQ') });
  recordStars(delta, 'تعديل إداري من لوحة المطور');
}


/* ===== إضافات الإصدار المطوّر ===== */
let enhancedFocus = {
  sessionId: null, active: false, paused: false, phase: 'study',
  breakRemaining: 300, plannedMinutes: 30, studiedSeconds: 0, studyBlockSeconds: 0,
  rewardRate: 10, cancelFee: 2, finished: false
};
let giftSearchTimer = null;
let selectedGiftStudent = null;
const FOCUS_STORE_ITEMS = [
  {id:'focus_emerald',name:'غابة الزمرد',cost:0,art:'forest',kind:'خلفية ثابتة'},
  {id:'focus_nebula',name:'سديم المجرات',cost:100,art:'nebula',kind:'خلفية ثابتة'},
  {id:'focus_ocean',name:'هدوء المحيط',cost:150,art:'ocean',kind:'خلفية متحركة'},
  {id:'focus_golden',name:'المدار الذهبي',cost:200,art:'gold',kind:'ساعة رقمية'}
];

function enhancedIsOwner(){ return !!(currentUser && localDB.role === 'owner' && currentUser.id !== 'demo-user'); }
function renderEnhancedFeatures(){
  const badge=document.getElementById('starsBadge');
  if(badge && localDB.role==='owner') badge.textContent='★ ∞';
  const store=document.getElementById('focusStoreGrid');
  if(store){
    store.innerHTML=FOCUS_STORE_ITEMS.map(item=>{
      const owned=(localDB.ownedItems||[]).includes(item.id);
      return `<div class="focus-store-item">
        <div class="focus-store-art art-${item.art}"></div>
        <strong>${item.name}</strong><p>${item.kind} · ${item.cost===0?'مجاني':item.cost+' ★'}</p>
        <button class="${owned?'ghost':'primary'}" ${owned?'disabled':''} onclick="buyFocusStoreItem('${item.id}')">${owned?'مملوك ✓':item.cost===0?'إضافة مجاناً':'معاينة وشراء'}</button>
      </div>`;
    }).join('');
  }
  const gift=document.querySelector('.developer-gift-card');
  if(gift) gift.classList.toggle('hidden',!enhancedIsOwner() && localDB.role!=='owner');
}
const baseRenderAll = renderAll;
renderAll = function(){ baseRenderAll(); renderEnhancedFeatures(); };

const baseRecordStars = recordStars;
recordStars = function(delta,reason){
  if(localDB.role==='owner'){ 
    localDB.ledger.unshift({delta:0,reason:reason+' (حساب المطور غير محدود)',time:new Date().toLocaleTimeString('ar-IQ')});
    persistLocal(); renderAll(); return;
  }
  return baseRecordStars(delta,reason);
};

function resetFocusTimer(){
  if(enhancedFocus.active) return;
  clearInterval(focusTimerInt);
  focusRemaining=Number(document.getElementById('focusDuration').value)*60;
  enhancedFocus.plannedMinutes=Number(document.getElementById('focusDuration').value);
  enhancedFocus.phase='study'; enhancedFocus.breakRemaining=300;
  enhancedFocus.studiedSeconds=0; enhancedFocus.paused=false; enhancedFocus.finished=false;
  updateFocusText();
  const phase=document.getElementById('focusPhaseLabel');
  if(phase) phase.textContent='جاهز للدراسة · 25 دقيقة دراسة / 5 دقائق استراحة';
  const pause=document.getElementById('focusPauseBtn'); if(pause) pause.textContent='إيقاف مؤقت';
}
function updateFocusText(){
  const sec = enhancedFocus.phase === 'break' ? enhancedFocus.breakRemaining : focusRemaining;
  const m = String(Math.floor(Math.max(0, sec) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, sec) % 60).padStart(2, '0');
  const display = document.getElementById('focusTimerDisplay');
  if (display) display.textContent = `${m}:${ss}`;
}

function setFocusStatus(message) {
  const el = document.getElementById('focusPhaseLabel');
  if (el) el.textContent = message;
}

async function startFocusTimer() {
  if (enhancedFocus.active && !enhancedFocus.paused) return;
  if (enhancedFocus.finished) resetFocusTimer();
  if (!enhancedFocus.sessionId && sb && currentUser && currentUser.id !== 'demo-user') {
    const { data, error } = await sb.rpc('focus_start_session', {
      p_planned_minutes: enhancedFocus.plannedMinutes
    });
    if (error) { alert(`تعذر بدء جلسة التركيز: ${error.message}`); return; }
    enhancedFocus.sessionId = data;
  }
  enhancedFocus.active = true;
  enhancedFocus.paused = false;
  setFocusStatus(enhancedFocus.phase === 'break' ? 'استراحة قصيرة — خذ نفساً وارجع' : 'جلسة التركيز جارية');
  const pauseBtn = document.getElementById('focusPauseBtn');
  if (pauseBtn) pauseBtn.textContent = 'إيقاف مؤقت';
  clearInterval(focusTimerInt);
  focusTimerInt = setInterval(async () => {
    if (enhancedFocus.phase === 'break') {
      enhancedFocus.breakRemaining = Math.max(0, enhancedFocus.breakRemaining - 1);
      if (enhancedFocus.breakRemaining === 0) {
        enhancedFocus.phase = 'study';
        enhancedFocus.breakRemaining = 300;
        setFocusStatus('انتهت الاستراحة — نكمل الدراسة');
      }
    } else {
      focusRemaining = Math.max(0, focusRemaining - 1);
      enhancedFocus.studiedSeconds += 1;
      enhancedFocus.studyBlockSeconds += 1;
    }
    updateFocusText();
    if (focusRemaining === 0 && enhancedFocus.phase === 'study') {
      clearInterval(focusTimerInt);
      await finishFocusSession();
    } else if (enhancedFocus.phase === 'study' && enhancedFocus.studyBlockSeconds >= 25 * 60) {
      enhancedFocus.phase = 'break';
      enhancedFocus.breakRemaining = 5 * 60;
      enhancedFocus.studyBlockSeconds = 0;
      setFocusStatus('استراحة خمس دقائق — بعدها نكمل');
    }
  }, 1000);
}

function pauseFocusSession() {
  if (!enhancedFocus.active) return;
  if (enhancedFocus.paused) {
    startFocusTimer();
    return;
  }
  clearInterval(focusTimerInt);
  enhancedFocus.paused = true;
  setFocusStatus('الجلسة متوقفة مؤقتاً');
  const pauseBtn = document.getElementById('focusPauseBtn');
  if (pauseBtn) pauseBtn.textContent = 'متابعة';
}

async function finishFocusSession() {
  clearInterval(focusTimerInt);
  enhancedFocus.active = false;
  enhancedFocus.finished = true;
  let reward = 0;
  if (sb && currentUser && currentUser.id !== 'demo-user' && enhancedFocus.sessionId) {
    const { data, error } = await sb.rpc('focus_complete_session', {
      p_session_id: enhancedFocus.sessionId,
      p_studied_seconds: enhancedFocus.studiedSeconds
    });
    if (error) {
      setFocusStatus(`اكتمل الوقت، لكن تعذّر تسجيل المكافأة: ${error.message}`);
    } else {
      reward = Number(data || 0);
      await refreshProfileBalance();
      setFocusStatus(`أحسنت! اكتملت الجلسة وحصلت على ${reward} ★`);
    }
  } else {
    reward = Math.max(1, Math.floor(enhancedFocus.studiedSeconds / 3600 * enhancedFocus.rewardRate));
    if (localDB.role !== 'owner') recordStars(reward, 'إكمال جلسة تركيز دراسية');
    setFocusStatus(`أحسنت! اكتملت الجلسة — ${reward} ★`);
  }
  enhancedFocus.sessionId = null;
  const pauseBtn = document.getElementById('focusPauseBtn');
  if (pauseBtn) pauseBtn.textContent = 'إيقاف مؤقت';
}

async function cancelFocusSession() {
  if (!enhancedFocus.active && !enhancedFocus.paused) return;
  if (!confirm('هل تريد إلغاء جلسة التركيز؟ قد تُخصم رسوم الإلغاء المحددة.')) return;
  clearInterval(focusTimerInt);
  let fee = 0;
  if (sb && currentUser && currentUser.id !== 'demo-user' && enhancedFocus.sessionId) {
    const { data, error } = await sb.rpc('focus_cancel_session', { p_session_id: enhancedFocus.sessionId });
    if (error) { alert(`تعذر إلغاء الجلسة: ${error.message}`); return; }
    fee = Number(data || 0);
    await refreshProfileBalance();
  } else if (localDB.role !== 'owner') {
    fee = Math.min(localDB.stars, enhancedFocus.cancelFee);
    if (fee) recordStars(-fee, 'إلغاء جلسة تركيز');
  }
  enhancedFocus.active = false;
  enhancedFocus.paused = false;
  enhancedFocus.sessionId = null;
  enhancedFocus.finished = true;
  setFocusStatus(`تم إلغاء الجلسة${fee ? ` وخصم ${fee} ★` : ''}`);
  resetFocusTimer();
}

function resetFocusTimer() {
  if (enhancedFocus.active && !enhancedFocus.paused) return;
  clearInterval(focusTimerInt);
  const selector = document.getElementById('focusDuration');
  const mins = Math.max(1, Math.min(360, Number(selector?.value || 30)));
  focusRemaining = mins * 60;
  enhancedFocus.plannedMinutes = mins;
  enhancedFocus.phase = 'study';
  enhancedFocus.breakRemaining = 300;
  enhancedFocus.studiedSeconds = 0;
  enhancedFocus.studyBlockSeconds = 0;
  enhancedFocus.paused = false;
  enhancedFocus.active = false;
  enhancedFocus.finished = false;
  enhancedFocus.sessionId = null;
  updateFocusText();
  setFocusStatus('جاهز للدراسة · اختر المدة ثم اضغط بدء');
  const pauseBtn = document.getElementById('focusPauseBtn');
  if (pauseBtn) pauseBtn.textContent = 'إيقاف مؤقت';
}

async function refreshProfileBalance() {
  if (!firebaseDb || !currentUser?.uid) return;
  try {
    const snap = await firebaseDb.collection('profiles').doc(currentUser.uid).get();
    if (!snap.exists) return;
    const data = snap.data() || {};
    localDB.name = data.display_name || localDB.name;
    localDB.role = isOwnerAccount(currentUser) ? 'owner' : 'student';
    localDB.dept = data.department || localDB.dept;
    localDB.stars = Number(data.stars_balance || 0);
    persistLocal();
    renderAll();
  } catch (error) {
    console.warn('تعذر تحديث رصيد النجوم', error);
  }
}

async function buyFocusStoreItem(id) {
  const item = FOCUS_STORE_ITEMS.find(x => x.id === id);
  if (!item) return;
  if ((localDB.ownedItems || []).includes(id)) return alert('هذا التصميم مملوك مسبقاً.');
  if (sb && currentUser && currentUser.id !== 'demo-user') {
    const { data, error } = await sb.rpc('purchase_focus_item', { p_item_id: id });
    if (error) return alert(`تعذر إتمام الشراء: ${error.message}`);
    localDB.ownedItems = [...new Set([...(localDB.ownedItems || []), id])];
    await refreshProfileBalance();
    renderAll();
    return alert(item.cost ? 'تم شراء التصميم بنجاح.' : 'تمت إضافة التصميم المجاني.');
  }
  if (localDB.stars < item.cost) return alert('رصيد النجوم غير كافٍ.');
  localDB.ownedItems = [...new Set([...(localDB.ownedItems || []), id])];
  if (item.cost) recordStars(-item.cost, `شراء تصميم تركيز: ${item.name}`);
  else { persistLocal(); renderAll(); }
}

function showStudyDua(kind) {
  const duas = {
    before: 'اللهم افتح عليّ أبواب رحمتك، ويسّر لي فهم العلم والعمل به.',
    memory: 'اللهم ارزقني فهماً ثابتاً وعلماً نافعاً وذاكرةً حاضرة.',
    after: 'الحمد لله على ما تعلمت، اللهم انفعني بما علمتني وزدني علماً.',
    exam: 'اللهم يسّر لي أمري، واشرح صدري، ووفّقني للإجابة الصائبة.'
  };
  const el = document.getElementById('studyDuaText');
  if (el) el.textContent = duas[kind] || duas.before;
}

let recitationObjectUrls = [];
function loadRecitationFiles(evt) {
  const files = Array.from(evt.target.files || []).filter(f => f.type.startsWith('audio/'));
  const select = document.getElementById('recitationSelect');
  const player = document.getElementById('recitationPlayer');
  if (!select || !player) return;
  recitationObjectUrls.forEach(URL.revokeObjectURL);
  recitationObjectUrls = files.map(file => URL.createObjectURL(file));
  select.innerHTML = files.length
    ? files.map((file, i) => `<option value="${i}">${file.name.replace(/[<>]/g, '')}</option>`).join('')
    : '<option value="">لم تتم إضافة ملفات بعد</option>';
  if (files.length) player.src = recitationObjectUrls[0];
  else { player.pause(); player.removeAttribute('src'); player.load(); }
}
function playRecitation() {
  const select = document.getElementById('recitationSelect');
  const player = document.getElementById('recitationPlayer');
  const url = recitationObjectUrls[Number(select?.value || 0)];
  if (!url || !player) return alert('أضف ملف تلاوة صوتية أولاً.');
  if (player.src !== url) player.src = url;
  player.play().catch(() => alert('تعذر تشغيل الملف الصوتي.'));
}
function pauseRecitation() {
  document.getElementById('recitationPlayer')?.pause();
}

async function searchGiftStudents() {
  const query = document.getElementById('giftStudentSearch')?.value.trim() || '';
  const results = document.getElementById('giftStudentResults');
  if (!results) return;
  clearTimeout(giftSearchTimer);
  selectedGiftStudent = null;
  if (query.length < 2) { results.innerHTML = ''; return; }
  giftSearchTimer = setTimeout(async () => {
    if (!firebaseDb || !enhancedIsOwner()) {
      results.textContent = 'البحث عن الطلاب متاح لحساب المطور فقط.';
      return;
    }
    try {
      const snap = await firebaseDb.collection('profiles').where('role', '==', 'student').limit(150).get();
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(student => String(student.display_name || '').toLocaleLowerCase().includes(query.toLocaleLowerCase()))
        .slice(0, 8);
      if (!data.length) { results.textContent = 'لم يتم العثور على طالب بهذا الاسم.'; return; }
      results.innerHTML = data.map(student => `<button type="button" class="gift-result" data-student-id="${student.id}"><span>${String(student.display_name || 'طالب').replace(/[<>]/g, '')}<small>${String(student.department || '').replace(/[<>]/g, '')}</small></span><span>اختيار</span></button>`).join('');
      results.querySelectorAll('[data-student-id]').forEach(button => button.addEventListener('click', () => {
        selectedGiftStudent = data.find(student => student.id === button.dataset.studentId) || null;
        results.querySelectorAll('[data-student-id]').forEach(b => b.classList.remove('active'));
        button.classList.add('active');
        const status = document.getElementById('giftStatus');
        if (status) status.textContent = `تم اختيار: ${selectedGiftStudent?.display_name || ''}`;
      }));
    } catch (error) {
      results.textContent = 'تعذر البحث عن الطلاب: ' + (error.message || error);
    }
  }, 250);
}

async function giftStarsToStudent() {
  const status = document.getElementById('giftStatus');
  if (!enhancedIsOwner() || !firebaseDb) { if (status) status.textContent = 'هذه الخاصية متاحة لحساب المطور المتصل فقط.'; return; }
  if (!selectedGiftStudent) { if (status) status.textContent = 'ابحث عن طالب واختره أولاً.'; return; }
  const amount = Math.floor(Number(document.getElementById('giftStarsAmount')?.value || 0));
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 1000000) { if (status) status.textContent = 'أدخل عدداً صحيحاً بين 1 و1,000,000.'; return; }
  const student = selectedGiftStudent;
  const studentRef = firebaseDb.collection('profiles').doc(student.id);
  const ledgerRef = firebaseDb.collection('star_transactions').doc();
  try {
    await firebaseDb.runTransaction(async transaction => {
      const snap = await transaction.get(studentRef);
      if (!snap.exists || snap.data().role !== 'student') throw new Error('حساب الطالب غير موجود.');
      const balance = Number(snap.data().stars_balance || 0);
      transaction.update(studentRef, { stars_balance: balance + amount });
      transaction.set(ledgerRef, {
        user_id: student.id, actor_id: currentUser.uid, delta: amount,
        reason: 'هدية من المطور', created_at: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    if (status) status.textContent = `تم إرسال ${amount} ★ إلى ${student.display_name}.`;
    selectedGiftStudent = null;
    document.getElementById('giftStudentSearch').value = '';
    document.getElementById('giftStudentResults').innerHTML = '';
  } catch (error) {
    if (status) status.textContent = 'فشل إرسال الهدية: ' + (error.message || error);
  }
}

async function saveFocusRewardSettings() {
  if (!enhancedIsOwner() || !sb) return alert('هذه الخاصية متاحة لحساب المطور المتصل فقط.');
  const rate = Math.floor(Number(document.getElementById('focusStarsPerHour').value));
  const fee = Math.floor(Number(document.getElementById('focusCancelFee').value));
  if (rate < 1 || rate > 100 || fee < 0 || fee > 20) return alert('تحقق من القيم: المكافأة 1–100 ورسوم الإلغاء 0–20.');
  const { error } = await sb.rpc('update_focus_settings', { p_stars_per_hour: rate, p_cancel_fee: fee });
  if (error) return alert(`تعذر حفظ الإعدادات: ${error.message}`);
  enhancedFocus.rewardRate = rate;
  enhancedFocus.cancelFee = fee;
  alert('تم حفظ إعدادات المكافآت.');
}

// Restore Firebase sign-in session automatically.
if (firebaseAuth) firebaseAuth.onAuthStateChanged(async user => {
  if (!user) return;
  try { await loadProfileFromFirebase(user); }
  catch (error) {
    const msg = document.getElementById('authMsg');
    if (msg) msg.textContent = 'تعذر تحميل ملف الحساب: ' + (error.message || error);
  }
});
