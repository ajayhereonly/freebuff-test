const TOPICS = [
  { id: 'all',   name: 'All topics',          sub: '54 questions' },
  { id: 'num',   name: 'Number Series',       sub: '38 questions' },
  { id: 'alpha', name: 'Letter & Alphabet',   sub: '8 questions' },
  { id: 'alnum', name: 'Alphanumeric Series', sub: '8 questions' },
];
const TAG = { num: 'Number Series', alpha: 'Letter & Alphabet', alnum: 'Alphanumeric Series' };
const KEY = ['A', 'B', 'C', 'D'];
const TIME_LIMIT = 10 * 60;
const STORE_KEY = 'vayu-reasoning-quiz-progress-v1';

const $ = id => document.getElementById(id);
const state = { topic: 'all', list: [], i: 0, pick: null, score: 0, answers: [], timeLeft: TIME_LIMIT, timer: null };

function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function saveProgress() {
  if (!state.list.length) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 1,
      topic: state.topic,
      ids: state.list.map(q => q.id),
      i: state.i,
      timeLeft: state.timeLeft,
      answers: state.answers.map(a => ({ id: a.q.id, pick: a.pick })),
    }));
  } catch (e) { /* storage full or blocked: quiz still works */ }
}

function clearProgress() {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
}

function readSaved() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (!s || s.v !== 1 || !Array.isArray(s.ids)) return null;
    const list = s.ids.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean);
    if (!list.length) return null;
    return { topic: s.topic || 'all', list, i: Math.min(s.i || 0, list.length - 1), timeLeft: s.timeLeft || TIME_LIMIT, answers: s.answers || [] };
  } catch (e) { return null; }
}

function show(id) {
  for (const s of ['home', 'quiz', 'result']) $(s).classList.toggle('hidden', s !== id);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTopics() {
  const box = $('topics');
  box.innerHTML = '';
  for (const t of TOPICS) {
    const b = document.createElement('button');
    b.className = 'topic' + (state.topic === t.id ? ' on' : '');
    b.innerHTML = '<b>' + t.name + '</b><small>' + t.sub + '</small>';
    b.onclick = () => { state.topic = t.id; renderTopics(); };
    box.appendChild(b);
  }
}

function renderResume() {
  const box = $('resume');
  const s = readSaved();
  if (!s) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const done = s.answers.length;
  const total = s.list.length;
  box.classList.remove('hidden');
  box.innerHTML = '<div><b>Quiz in progress</b><small>Question ' + Math.min(s.i + 1, total) + ' of ' + total + ' &middot; ' + done + ' answered</small></div>' +
    '<div class="row"><button class="ghost" id="resumeBtn">Resume</button></div>';
  $('resumeBtn').onclick = resumeSaved;
}

function buildList() {
  let list = state.topic === 'all' ? QUESTIONS.slice() : QUESTIONS.filter(q => q.sec === state.topic);
  if ($('shuffle').checked) list = shuffle(list);
  return list;
}

function startQuiz() {
  clearProgress();
  state.list = buildList();
  state.i = 0; state.score = 0; state.answers = []; state.pick = null;
  state.timeLeft = TIME_LIMIT;
  clearInterval(state.timer);
  state.timer = setInterval(tick, 1000);
  saveProgress();
  drawTimer();
  show('quiz');
  drawQ();
}

function resumeSaved() {
  const s = readSaved();
  if (!s) { renderResume(); return; }
  state.topic = s.topic;
  state.list = s.list;
  state.i = s.i;
  state.timeLeft = Math.max(1, s.timeLeft);
  state.answers = [];
  state.score = 0;
  for (const a of s.answers) {
    const q = state.list.find(x => x.id === a.id);
    if (!q) continue;
    const good = a.pick === q.a;
    state.answers.push({ q, pick: a.pick, good });
    if (good) state.score++;
  }
  clearInterval(state.timer);
  state.timer = setInterval(tick, 1000);
  drawTimer();
  if (state.answers.length >= state.list.length) { finish(); return; }
  show('quiz');
  drawQ();
}

function tick() {
  state.timeLeft--;
  drawTimer();
  saveProgress();
  if (state.timeLeft <= 0) finish();
}

function drawTimer() {
  const m = Math.max(0, Math.floor(state.timeLeft / 60));
  const s = Math.max(0, state.timeLeft % 60);
  $('timer').textContent = m + ':' + String(s).padStart(2, '0');
}

function lockOptions(q, idx) {
  state.pick = idx;
  const btns = $('options').querySelectorAll('.opt');
  btns.forEach((b, j) => {
    b.disabled = true;
    if (j === q.a) b.classList.add('good');
    else if (j === idx) b.classList.add('bad');
  });
  $('fill').style.width = ((state.i + 1) / state.list.length * 100) + '%';
  $('next').disabled = false;
}

function drawQ() {
  const q = state.list[state.i];
  state.pick = null;
  $('counter').textContent = 'Question ' + (state.i + 1) + ' of ' + state.list.length;
  $('fill').style.width = (state.i / state.list.length * 100) + '%';
  $('tag').textContent = TAG[q.sec];
  $('qtext').textContent = q.q;
  const box = $('options');
  box.innerHTML = '';
  q.o.forEach((text, idx) => {
    const b = document.createElement('button');
    b.className = 'opt';
    b.innerHTML = '<span class="key">' + KEY[idx] + '</span><span>' + text + '</span>';
    b.onclick = () => pick(idx);
    box.appendChild(b);
  });
  $('next').disabled = true;
  $('next').textContent = state.i === state.list.length - 1 ? 'Finish' : 'Next';
  const prev = state.answers.find(a => a.q.id === q.id);
  if (prev) lockOptions(q, prev.pick);
}

function pick(idx) {
  if (state.pick !== null) return;
  const q = state.list[state.i];
  const good = idx === q.a;
  if (good) state.score++;
  state.answers.push({ q, pick: idx, good });
  lockOptions(q, idx);
  saveProgress();
}

function nextQ() {
  if (state.i < state.list.length - 1) { state.i++; saveProgress(); drawQ(); }
  else finish();
}

function finish() {
  clearInterval(state.timer);
  clearProgress();
  const total = state.list.length;
  const done = state.answers.length;
  $('score').textContent = state.score + ' / ' + total;
  const pct = total ? Math.round(state.score / total * 100) : 0;
  let msg = 'You answered ' + done + ' of ' + total + ' questions.';
  if (pct >= 85) msg += ' Strong score. Keep the speed.';
  else if (pct >= 60) msg += ' Good base. Revise the wrong ones below.';
  else msg += ' Revise the patterns and try again.';
  $('verdict').textContent = msg;
  const rev = $('review');
  rev.innerHTML = '';
  for (const a of state.answers) {
    const li = document.createElement('li');
    li.className = a.good ? 'right' : 'wrong';
    const given = KEY[a.pick] + ') ' + a.q.o[a.pick];
    const right = KEY[a.q.a] + ') ' + a.q.o[a.q.a];
    li.innerHTML = '<b>' + (a.good ? 'Right' : 'Wrong') + '</b> &middot; ' + a.q.q +
      '<small>Your answer: ' + given + (a.good ? '' : ' &nbsp;|&nbsp; Correct answer: ' + right) + '</small>';
    rev.appendChild(li);
  }
  show('result');
}

$('start').onclick = startQuiz;
$('next').onclick = nextQ;
$('quit').onclick = () => { saveProgress(); clearInterval(state.timer); show('home'); renderTopics(); renderResume(); };
$('again').onclick = startQuiz;
$('homeBtn').onclick = () => { show('home'); renderTopics(); renderResume(); };
renderTopics();
renderResume();
