const TOPICS = [
  { id: 'all',   name: 'All topics',          sub: '54 questions' },
  { id: 'num',   name: 'Number Series',       sub: '38 questions' },
  { id: 'alpha', name: 'Letter & Alphabet',   sub: '8 questions' },
  { id: 'alnum', name: 'Alphanumeric Series', sub: '8 questions' },
];
const TAG = { num: 'Number Series', alpha: 'Letter & Alphabet', alnum: 'Alphanumeric Series' };
const KEY = ['A', 'B', 'C', 'D'];
const TIME_LIMIT = 10 * 60;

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

function buildList() {
  let list = state.topic === 'all' ? QUESTIONS.slice() : QUESTIONS.filter(q => q.sec === state.topic);
  if ($('shuffle').checked) list = shuffle(list);
  return list;
}

function startQuiz() {
  state.list = buildList();
  state.i = 0; state.score = 0; state.answers = []; state.pick = null;
  state.timeLeft = TIME_LIMIT;
  clearInterval(state.timer);
  state.timer = setInterval(tick, 1000);
  drawTimer();
  show('quiz');
  drawQ();
}

function tick() {
  state.timeLeft--;
  drawTimer();
  if (state.timeLeft <= 0) finish();
}

function drawTimer() {
  const m = Math.max(0, Math.floor(state.timeLeft / 60));
  const s = Math.max(0, state.timeLeft % 60);
  $('timer').textContent = m + ':' + String(s).padStart(2, '0');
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
}

function pick(idx) {
  if (state.pick !== null) return;
  state.pick = idx;
  const q = state.list[state.i];
  const good = idx === q.a;
  if (good) state.score++;
  state.answers.push({ q, pick: idx, good });
  const btns = $('options').querySelectorAll('.opt');
  btns.forEach((b, j) => {
    b.disabled = true;
    if (j === q.a) b.classList.add('good');
    else if (j === idx) b.classList.add('bad');
  });
  $('fill').style.width = ((state.i + 1) / state.list.length * 100) + '%';
  $('next').disabled = false;
}

function nextQ() {
  if (state.i < state.list.length - 1) { state.i++; drawQ(); }
  else finish();
}

function finish() {
  clearInterval(state.timer);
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
$('quit').onclick = () => { clearInterval(state.timer); show('home'); };
$('again').onclick = startQuiz;
$('homeBtn').onclick = () => { show('home'); renderTopics(); };
renderTopics();
