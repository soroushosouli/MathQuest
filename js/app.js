var STORAGE_KEY = 'mathquest_v2';

var DEFAULT = {
  name: '',
  streak: 0,
  longestStreak: 0,
  lastPlayedDate: null,
  totalRounds: 0,
  totalQ: 0,
  correct: 0,
  close: 0,
  wrong: 0,
  totalTime: 0,
  bestRoundTime: null,
  bestAccuracy: null,
  difficultyCount: { easy: 0, medium: 0, hard: 0, veryhard: 0, expert: 0 },
  history: [],
  lastRound: null
};

var S = load();
var screen = 'home';
var quiz = null;
var ticker = null;

function load() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT));
    var parsed = JSON.parse(raw);
    var out = JSON.parse(JSON.stringify(DEFAULT));
    for (var k in parsed) out[k] = parsed[k];
    for (var d in DEFAULT.difficultyCount) {
      if (!out.difficultyCount[d]) out.difficultyCount[d] = 0;
    }
    return out;
  } catch (e) {
    return JSON.parse(JSON.stringify(DEFAULT));
  }
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch (e) {}
}

function localDate(date) { return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0'); }
function today() { return localDate(new Date()); }
function dayGap(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000); }
function weekStart(date) { var d = new Date(date.getFullYear(), date.getMonth(), date.getDate()); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDate(d); }
function currentWeekKey() { return weekStart(new Date()); }
function playedToday() { return S.lastPlayedDate === today(); }
function fmtSec(s) {
  if (s < 60) return s.toFixed(1) + 's';
  return Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
}

function skill() {
  if (!S.history.length) return 0.5;
  var recent = S.history.slice(0, 5), sum = 0;
  for (var i = 0; i < recent.length; i++) sum += recent[i].accuracy;
  return Math.max(0, Math.min(1, (sum / recent.length) / 100));
}
function difficultySkill() {
  var result = {}, keys = ['easy', 'medium', 'hard', 'veryhard', 'expert'];
  for (var i = 0; i < keys.length; i++) {
    var total = 0, correct = 0;
    for (var j = 0; j < Math.min(5, S.history.length); j++) {
      var item = S.history[j].levelStats && S.history[j].levelStats[keys[i]];
      if (item) { total += item.total || 0; correct += item.correct || 0; }
    }
    if (total >= 5) result[keys[i]] = correct / total;
  }
  return result;
}

/* ============================================================
   MathJax renderer — waits for MathJax, then typesets one node.
   Falls back to raw text if MathJax never loads or throws.
   ============================================================ */
function renderMath(el, tex) {
  if (!el) return;
  el.textContent = tex;

  var wrapped = '$$' + tex + '$$';

  function attempt(triesLeft) {
    if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
      el.innerHTML = wrapped;
      window.MathJax.typesetPromise([el]).catch(function () {
        el.textContent = tex;
      });
      return;
    }
    if (triesLeft > 0) {
      setTimeout(function () { attempt(triesLeft - 1); }, 100);
    }
  }

  attempt(40);
}

/* ============================================================
   ROOT RENDER
   ============================================================ */
function render() {
  var app = document.getElementById('app');
  app.innerHTML = '';

  if (!S.name) {
    app.appendChild(renderOnboarding());
    return;
  }

  app.appendChild(renderHeader());

  var body = document.createElement('div');
  body.className = 'screen';

  if (screen === 'home') body.appendChild(renderHome());
  else if (screen === 'quiz') body.appendChild(renderQuiz());
  else if (screen === 'summary') body.appendChild(renderSummary());
  else if (screen === 'stats') body.appendChild(renderStats());

  app.appendChild(body);

  if (screen !== 'quiz') app.appendChild(renderNav());
}

/* ============================================================
   ONBOARDING
   ============================================================ */
function renderOnboarding() {
  var w = document.createElement('div');
  w.className = 'screen onboarding';
  w.innerHTML =
    '<div class="mascot">' + icon('zap', 56) + '</div>' +
    '<h1>MathQuest</h1>' +
    '<p class="sub">45 questions a day. Fractions, powers, roots, decimals. Build a streak. Get faster.</p>' +
    '<input id="nameIn" class="name-input" placeholder="What\'s your name?" maxlength="20" autocomplete="off" />' +
    '<button id="go" class="btn btn-primary btn-block" style="max-width:380px" disabled>Start Training ' + icon('arrowRight', 18) + '</button>';

  var inp = w.querySelector('#nameIn');
  var btn = w.querySelector('#go');
  inp.addEventListener('input', function () { btn.disabled = !inp.value.trim(); });
  inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && inp.value.trim()) btn.click(); });
  btn.onclick = function () {
    S.name = inp.value.trim();
    save();
    toast('Welcome, ' + S.name + '!');
    render();
  };
  setTimeout(function () { inp.focus(); }, 60);
  return w;
}

/* ============================================================
   HEADER
   ============================================================ */
function renderHeader() {
  var h = document.createElement('div');
  h.className = 'header';
  h.innerHTML =
    '<div class="brand">' + icon('zap', 28) + ' <span>MathQuest</span></div>' +
    '<div class="header-right">' +
      '<div class="chip streak">' + iconFilled('fire', 18) + ' ' + S.streak + '</div>' +
      '<div class="chip gem">' + icon('gem', 18) + ' ' + S.totalRounds + '</div>' +
    '</div>';
  return h;
}

/* ============================================================
   HOME
   ============================================================ */
function renderHome() {
  var w = document.createElement('div');
  w.className = 'screen home';
  w.style.padding = '0';

  var done = playedToday();
  var hr = new Date().getHours();
  var greet = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  var acc = S.totalQ ? Math.round((S.correct / S.totalQ) * 100) : 0;
  var dailyPct = done ? 100 : 0;

  w.innerHTML =
    '<div class="greet">' +
      '<h2>' + greet + ', ' + esc(S.name) + '!</h2>' +
      '<p>' + (done ? 'You already did today\'s round. Streak is safe.' : 'One round. 45 questions. Let\'s build that streak.') + '</p>' +
    '</div>' +
    '<div class="daily-card ' + (done ? 'done' : '') + '" id="startBtn">' +
      '<div>' +
        '<h3>' + (done ? 'Done for today' : 'Start Today\'s Round') + '</h3>' +
        '<p>' + (done ? 'Come back tomorrow' : '45 questions · mixed difficulty') + '</p>' +
      '</div>' +
      '<div class="arrow">' + icon(done ? 'check' : 'play', 22) + '</div>' +
    '</div>' +
    '<div class="daily-progress">' +
      '<div class="dp-label"><span>Daily Goal</span><span>' + (done ? '45/45' : '0/45') + '</span></div>' +
      '<div class="dp-bar"><div class="dp-fill" style="width:' + dailyPct + '%"></div></div>' +
    '</div>' +
    '<div class="stats-mini">' +
      '<div class="stat-mini"><div class="icon orange">' + iconFilled('fire', 22) + '</div><div class="v">' + S.streak + '</div><div class="l">Day streak</div></div>' +
      '<div class="stat-mini"><div class="icon green">' + icon('target', 22) + '</div><div class="v">' + acc + '%</div><div class="l">Accuracy</div></div>' +
      '<div class="stat-mini"><div class="icon blue">' + icon('clock', 22) + '</div><div class="v">' + (S.bestRoundTime != null ? fmtSec(S.bestRoundTime) : '—') + '</div><div class="l">Best time</div></div>' +
      '<div class="stat-mini"><div class="icon purple">' + icon('trophy', 22) + '</div><div class="v">' + S.totalRounds + '</div><div class="l">Rounds</div></div>' +
    '</div>';

  if (!done) w.querySelector('#startBtn').onclick = startRound;
  return w;
}

/* ============================================================
   START ROUND
   ============================================================ */
function startRound() {
  if (playedToday()) { toast('Already done today!'); return; }

  quiz = {
    list: generateRound(skill(), difficultySkill()),
    i: 0,
    correct: 0,
    close: 0,
    wrong: 0,
    times: [],
    levelStats: { easy: { total: 0, correct: 0 }, medium: { total: 0, correct: 0 }, hard: { total: 0, correct: 0 }, veryhard: { total: 0, correct: 0 }, expert: { total: 0, correct: 0 } },
    startedAt: 0,
    answered: false
  };
  screen = 'quiz';
  render();
}

/* ============================================================
   QUIZ
   ============================================================ */
function renderQuiz() {
  var w = document.createElement('div');
  w.className = 'screen quiz';
  if (!quiz) { screen = 'home'; return w; }

  var item = quiz.list[quiz.i];
  var total = quiz.list.length;
  var pct = (quiz.i / total) * 100;

  w.innerHTML =
    '<div class="quiz-top">' +
      '<button class="quit-btn" id="quitBtn">' + icon('x', 22) + '</button>' +
      '<div class="progress-outer"><div class="progress-inner" style="width:' + pct + '%"></div></div>' +
      '<div class="timer-chip" id="timerChip">' + icon('clock', 16) + ' <span id="timerVal">0.0s</span></div>' +
    '</div>' +
    '<div class="quiz-body">' +
      '<div class="q-meta">' +
        '<span>Question ' + (quiz.i + 1) + ' / ' + total + '</span>' +
        '<span class="diff-tag ' + item.difficulty + '">' + diffLabel(item.difficulty) + '</span>' +
      '</div>' +
      '<div class="question-card"><span class="math-target" id="mathTarget"></span></div>' +
      '<div class="answer-wrap">' +
        '<input id="ansIn" class="answer-input" inputmode="decimal" placeholder="Your answer" autocomplete="off" spellcheck="false" />' +
        '<div id="fbArea"></div>' +
      '</div>' +
    '</div>' +
    '<div class="quiz-footer"><button id="checkBtn" class="btn btn-primary btn-block">Check</button></div>';

  w.querySelector('#quitBtn').onclick = function () {
    if (confirm('Quit? Progress lost.')) {
      clearInterval(ticker);
      quiz = null;
      screen = 'home';
      render();
    }
  };

  var inp = w.querySelector('#ansIn');
  var checkBtn = w.querySelector('#checkBtn');

  renderMath(w.querySelector('#mathTarget'), item.tex);

  setTimeout(function () { inp.focus(); }, 40);

  quiz.startedAt = performance.now();
  quiz.answered = false;
  clearInterval(ticker);
  ticker = setInterval(function () {
    if (!quiz || quiz.answered) return;
    var s = (performance.now() - quiz.startedAt) / 1000;
    var tv = w.querySelector('#timerVal');
    var chip = w.querySelector('#timerChip');
    if (!tv || !chip) return;
    tv.textContent = s.toFixed(1) + 's';
    if (s >= 22) { chip.classList.add('danger'); chip.classList.remove('warn'); }
    else if (s >= 12) { chip.classList.add('warn'); chip.classList.remove('danger'); }
    else { chip.classList.remove('warn', 'danger'); }
  }, 100);

  function doCheck() {
    if (quiz.answered) return;
    var raw = inp.value.trim().replace(',', '.');
    if (!raw || raw === '-' || raw === '.') { toast('Enter an answer first'); return; }

    var userVal;
    if (/^-?\d+\s*\/\s*-?\d+$/.test(raw)) {
      var parts = raw.split('/'), denominator = Number(parts[1]);
      if (!denominator) { toast('Not a valid number'); return; }
      userVal = Number(parts[0]) / denominator;
    } else if (/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) userVal = Number(raw);
    else { toast('Not a valid number'); return; }
    if (!Number.isFinite(userVal)) { toast('Not a valid number'); return; }
    submitAnswer(userVal, w);
  }

  checkBtn.onclick = doCheck;
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      if (quiz.answered) nextQuestion();
      else doCheck();
    }
  });

  return w;
}

function diffLabel(d) {
  return { easy: 'Easy', medium: 'Medium', hard: 'Hard', veryhard: 'Very Hard', expert: 'Expert' }[d] || d;
}

/* ============================================================
   SUBMIT
   ============================================================ */
function submitAnswer(userVal, w) {
  var item = quiz.list[quiz.i];
  var elapsed = (performance.now() - quiz.startedAt) / 1000;
  quiz.answered = true;
  quiz.times.push(elapsed);
  clearInterval(ticker);

  var inp = w.querySelector('#ansIn');
  var fb = w.querySelector('#fbArea');
  var checkBtn = w.querySelector('#checkBtn');
  var chip = w.querySelector('#timerChip');

  var verdict = grade(userVal, item.answer);
  var levelStat = quiz.levelStats[item.difficulty];
  if (levelStat) { levelStat.total++; if (verdict === 'correct') levelStat.correct++; }
  var correctAns = formatAnswer(item);

  var cls, iconName, html;
  if (verdict === 'correct') {
    quiz.correct++;
    cls = 'correct'; iconName = 'check';
    html = '<strong>Correct!</strong> ' + fmtSec(elapsed);
    inp.classList.add('correct');
    beep(true);
  } else if (verdict === 'close') {
    quiz.close++;
    cls = 'close'; iconName = 'alert';
    html = '<strong>Very close!</strong> Answer is <strong>' + correctAns + '</strong> (off by ' + fmtDelta(Math.abs(userVal - item.answer)) + ')';
    inp.classList.add('close');
    beep(false);
  } else {
    quiz.wrong++;
    cls = 'wrong'; iconName = 'x';
    html = '<strong>Wrong.</strong> Correct answer: <strong>' + correctAns + '</strong>';
    inp.classList.add('wrong');
    beep(false);
  }

  if (item.hint && verdict !== 'correct') {
    html += '<br><span style="opacity:0.8;font-size:13px">' + icon('lightbulb', 13) + ' ' + item.hint + '</span>';
  }

  inp.disabled = true;
  chip.classList.remove('warn', 'danger');

  fb.innerHTML = '<div class="feedback ' + cls + '">' + icon(iconName, 22) + '<div>' + html + '</div></div>';

  var isLast = quiz.i === quiz.list.length - 1;
  checkBtn.textContent = isLast ? 'See Results' : 'Continue';
  checkBtn.className = 'btn btn-block ' + (verdict === 'correct' ? 'btn-primary' : verdict === 'close' ? 'btn-yellow' : 'btn-secondary');
  checkBtn.onclick = nextQuestion;
  setTimeout(function () { checkBtn.focus(); }, 40);
}

function fmtDelta(d) { return d < 1 ? d.toFixed(2) : d.toFixed(1); }

function nextQuestion() {
  quiz.i++;
  if (quiz.i >= quiz.list.length) finish();
  else render();
}

/* ============================================================
   FINISH
   ============================================================ */
function finish() {
  clearInterval(ticker);
  var totalTime = 0;
  for (var i = 0; i < quiz.times.length; i++) totalTime += quiz.times[i];
  var avg = totalTime / quiz.times.length;
  var accuracy = Math.round((quiz.correct / quiz.list.length) * 100);

  var todayStr = today();
  var prev = S.lastPlayedDate;

  if (!prev) S.streak = 1;
  else {
    var gap = dayGap(prev, todayStr);
    S.streak = gap === 0 ? S.streak : gap === 1 ? S.streak + 1 : 1;
  }
  S.longestStreak = Math.max(S.longestStreak, S.streak);
  S.lastPlayedDate = todayStr;

  S.totalRounds++;
  S.totalQ += quiz.list.length;
  S.correct += quiz.correct;
  S.close += quiz.close;
  S.wrong += quiz.wrong;
  S.totalTime += totalTime;
  if (S.bestRoundTime == null || totalTime < S.bestRoundTime) S.bestRoundTime = Math.round(totalTime);
  if (S.bestAccuracy == null || accuracy > S.bestAccuracy) S.bestAccuracy = accuracy;

  for (var j = 0; j < quiz.list.length; j++) {
    var d = quiz.list[j].difficulty;
    S.difficultyCount[d] = (S.difficultyCount[d] || 0) + 1;
  }

  var rec = {
    date: todayStr,
    correct: quiz.correct,
    close: quiz.close,
    wrong: quiz.wrong,
    accuracy: accuracy,
    avgTime: Math.round(avg * 10) / 10,
    totalTime: Math.round(totalTime),
    levelStats: quiz.levelStats
  };
  S.history.unshift(rec);
  S.lastRound = rec;
  save();

  screen = 'summary';
  render();
  if (accuracy >= 80) confetti();
}

/* ============================================================
   SUMMARY
   ============================================================ */
function renderSummary() {
  var w = document.createElement('div');
  w.className = 'screen summary';
  var r = S.lastRound;
  if (!r) { screen = 'home'; return renderHome(); }

  var tier = r.accuracy >= 95 ? 'Perfect' : r.accuracy >= 85 ? 'Excellent' : r.accuracy >= 70 ? 'Great' : r.accuracy >= 50 ? 'Good' : 'Keep grinding';
  var badgeIcon = r.accuracy >= 85 ? 'trophy' : r.accuracy >= 50 ? 'award' : 'book';

  w.innerHTML =
    '<div class="summary-badge">' + icon(badgeIcon, 52) + '</div>' +
    '<h2>' + tier + '!</h2>' +
    '<p class="sub">' + (r.correct + r.close + r.wrong) + ' questions · ' + r.accuracy + '% accurate</p>' +
    '<div class="result-grid">' +
      '<div class="result-cell green"><div class="rv">' + r.correct + '</div><div class="rl">Correct</div></div>' +
      '<div class="result-cell yellow"><div class="rv">' + r.close + '</div><div class="rl">Close</div></div>' +
      '<div class="result-cell red"><div class="rv">' + r.wrong + '</div><div class="rl">Wrong</div></div>' +
      '<div class="result-cell blue"><div class="rv">' + fmtSec(r.avgTime) + '</div><div class="rl">Avg / Q</div></div>' +
      '<div class="result-cell"><div class="rv">' + fmtSec(r.totalTime) + '</div><div class="rl">Total</div></div>' +
      '<div class="result-cell"><div class="rv">' + S.streak + '</div><div class="rl">Streak</div></div>' +
    '</div>' +
    '<div class="summary-actions">' +
      '<button class="btn btn-blue btn-block" id="viewStats">' + icon('bar', 18) + ' View Stats</button>' +
      '<button class="btn btn-secondary btn-block" id="goHome">' + icon('home', 18) + ' Back Home</button>' +
    '</div>';

  w.querySelector('#viewStats').onclick = function () { screen = 'stats'; render(); };
  w.querySelector('#goHome').onclick = function () { screen = 'home'; render(); };
  return w;
}


/* ============================================================
   OFFLINE WEEKLY CAT LEAGUE
   ============================================================ */
var BOT_NAMES = ['meowtrix','Sir Pounce','lasagna.exe','tiny menace','MochiMode','Keyboard Cat','sqrt(chaos)','bread enjoyer','Professor Paw','mlem machine','Noodle Wizard','404 braincell','Catastrophe','Toaster Bath','Lord Floof','π-rate','sleepy goblin','Quantum Meow','Potato Prime','Bean Counter'];
function seededRandom(seed) { var state = seed >>> 0; return function () { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; }; }
function hashString(value) { var h = 2166136261; for (var i = 0; i < value.length; i++) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function calculatePower(accuracy, avgTime) {
  if (!Number.isFinite(accuracy) || !Number.isFinite(avgTime) || avgTime <= 0) return 0;
  var speedScore = clamp((10 - avgTime) / 8, 0, 1) * 100;
  return accuracy * 0.75 + speedScore * 0.25;
}
function weeklyPlayerStats() {
  var key = currentWeekKey();
  var rounds = S.history.filter(function (record) { return record.date && weekStart(new Date(record.date + 'T12:00:00')) === key; });
  var total = 0, correct = 0, totalTime = 0, levels = {};
  DIFF_ORDER.forEach(function (tier) { levels[tier] = { total: 0, correct: 0 }; });
  rounds.forEach(function (record) {
    var count = (record.correct || 0) + (record.close || 0) + (record.wrong || 0);
    total += count; correct += record.correct || 0;
    totalTime += record.totalTime || ((record.avgTime || 0) * count);
    if (record.levelStats) DIFF_ORDER.forEach(function (tier) {
      var stat = record.levelStats[tier];
      if (stat) { levels[tier].total += stat.total || 0; levels[tier].correct += stat.correct || 0; }
    });
  });
  var accuracy = total ? correct / total * 100 : 0, avgTime = total ? totalTime / total : 0;
  return { rounds: rounds.length, total: total, correct: correct, accuracy: accuracy, avgTime: avgTime, power: calculatePower(accuracy, avgTime), levels: levels };
}
function generateBot(id, weekKey, name) {
  var random = seededRandom(hashString(weekKey + ':bot:' + id));
  var baseAccuracy = id === 0 ? 0.965 : id === 1 ? 0.935 : [0.64,0.68,0.71,0.74,0.77,0.80,0.83][id - 2];
  var baseTime = 3.1 + random() * 3.3, rounds = 2 + Math.floor(random() * 5);
  var total = 0, correct = 0, totalTime = 0;
  var penalties = { easy:0.005, medium:0.025, hard:0.05, veryhard:0.075, expert:0.10 };
  var timeAdds = { easy:0, medium:0.35, hard:0.8, veryhard:1.25, expert:1.7 };
  for (var r = 0; r < rounds; r++) {
    generateRoundPlan(baseAccuracy, null, random).forEach(function (tier) {
      total++;
      if (random() < clamp(baseAccuracy - penalties[tier], 0.05, 0.995)) correct++;
      totalTime += baseTime + timeAdds[tier] + random() * 1.25;
    });
  }
  var accuracy = total ? correct / total * 100 : 0, avgTime = total ? totalTime / total : 0;
  return { id:'bot-' + id, name:name, avatar:1 + Math.floor(random() * 20), rounds:rounds, accuracy:accuracy, avgTime:avgTime, power:calculatePower(accuracy,avgTime), isBot:true, label:id < 2 ? 'boss-level bot' : 'local bot' };
}
function getWeeklyLeaderboard() {
  var weekKey = currentWeekKey(), random = seededRandom(hashString(weekKey + ':names'));
  var names = BOT_NAMES.slice();
  for (var i = names.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)); var t = names[i]; names[i] = names[j]; names[j] = t; }
  var entries = [];
  for (var b = 0; b < 9; b++) entries.push(generateBot(b, weekKey, names[b]));
  var player = weeklyPlayerStats();
  entries.push({ id:'player', name:S.name, avatar:0, rounds:player.rounds, accuracy:player.accuracy, avgTime:player.avgTime, power:player.power, isBot:false, label:'that is you' });
  entries.sort(function (a,b) { return b.power-a.power || b.accuracy-a.accuracy || a.avgTime-b.avgTime; });
  return { entries:entries, player:player, weekKey:weekKey };
}
function leaderboardResetText() {
  var now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var daysUntilMonday = (7 - ((next.getDay() + 6) % 7)) % 7;
  if (!daysUntilMonday) daysUntilMonday = 7;
  next.setDate(next.getDate() + daysUntilMonday);
  var hours = Math.max(0, Math.ceil((next - now) / 3600000));
  return Math.floor(hours / 24) ? Math.floor(hours / 24) + 'd ' + (hours % 24) + 'h' : (hours % 24) + 'h';
}
function renderLeaderboardHtml() {
  var board = getWeeklyLeaderboard(), rows = '';
  board.entries.forEach(function (entry, index) {
    var rank = index + 1;
    var avatar = entry.isBot
      ? '<img src="pfp/' + entry.avatar + '.jpg" alt="" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'"><span class="avatar-fallback" style="display:none">' + esc(entry.name.charAt(0).toUpperCase()) + '</span>'
      : '<span class="avatar-fallback player-avatar">' + esc(entry.name.charAt(0).toUpperCase()) + '</span>';
    rows += '<div class="leader-row rank-' + (rank <= 3 ? rank : 'other') + (entry.id === 'player' ? ' is-player' : '') + '">' +
      '<div class="leader-rank">' + (rank === 1 ? '👑' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank) + '</div>' +
      '<div class="leader-avatar">' + avatar + '</div>' +
      '<div class="leader-person"><div class="leader-name">' + esc(entry.name) + (entry.id === 'player' ? ' <span class="you-tag">YOU</span>' : '') + '</div>' +
      '<div class="leader-meta">' + (entry.isBot ? entry.label : (entry.rounds ? entry.rounds + ' rounds this week' : 'Play a round to get on the board')) + '</div></div>' +
      '<div class="leader-score"><strong>' + entry.power.toFixed(1) + '</strong><span>POWER</span><small>' + (entry.rounds ? entry.accuracy.toFixed(0) + '% · ' + fmtSec(entry.avgTime) + '/q' : '—') + '</small></div></div>';
  });
  var tiers = '';
  DIFF_ORDER.forEach(function (tier) {
    var stat = board.player.levels[tier], pct = stat.total ? Math.round(stat.correct / stat.total * 100) : null;
    tiers += '<div class="leader-tier"><span>' + tier.charAt(0).toUpperCase() + tier.slice(1) + '</span><strong>' + (pct === null ? '—' : pct + '%') + '</strong></div>';
  });
  return '<div class="leaderboard-card"><div class="leaderboard-head"><div><strong>Cat League</strong><span>9 rivals · 1 human · totally offline</span></div><div class="league-reset">Resets in<strong>' + leaderboardResetText() + '</strong></div></div>' +
    '<div class="leaderboard-list">' + rows + '</div><div class="leaderboard-foot"><div><strong>POWER</strong><span>75% accuracy + 25% speed score. Fast answers help, but accuracy matters more.</span></div></div>' +
    '<div class="leader-tier-wrap"><div class="leader-tier-title">Your accuracy by level this week</div><div class="leader-tiers">' + tiers + '</div></div></div>';
}

/* ============================================================
   STATS
   ============================================================ */
function renderStats() {
  var w = document.createElement('div');
  w.className = 'screen stats-page';

  var acc = S.totalQ ? Math.round((S.correct / S.totalQ) * 100) : 0;
  var avg = S.totalQ ? S.totalTime / S.totalQ : 0;
  var dc = S.difficultyCount;
  var keys = ['easy', 'medium', 'hard', 'veryhard', 'expert'];
  var colors = { easy: '#58cc02', medium: '#1cb0f6', hard: '#ff9600', veryhard: '#ff4b4b', expert: '#ce82ff' };
  var labels = { easy: 'Easy', medium: 'Medium', hard: 'Hard', veryhard: 'Very Hard', expert: 'Expert' };

  var totalDc = 0;
  for (var i = 0; i < keys.length; i++) totalDc += dc[keys[i]] || 0;
  if (!totalDc) totalDc = 1;

  var mixSegments = '', mixLegend = '';
  for (var j = 0; j < keys.length; j++) {
    var k = keys[j];
    var pct = ((dc[k] || 0) / totalDc) * 100;
    mixSegments += '<div style="background:' + colors[k] + '; width:' + pct + '%"></div>';
    mixLegend += '<span><span class="dot" style="background:' + colors[k] + '"></span>' + labels[k] + ' ' + (dc[k] || 0) + '</span>';
  }

  var histHtml;
  if (!S.history.length) {
    histHtml = '<div class="empty">' + icon('bar', 48) + '<div>No rounds yet. Start training!</div></div>';
  } else {
    var rows = '';
    for (var m = 0; m < Math.min(12, S.history.length); m++) {
      var h = S.history[m];
      rows += '<div class="history-row"><div><div class="h-date">' + h.date + '</div><div class="h-detail">' + h.correct + 'C · ' + h.close + '~ · ' + h.wrong + 'X</div></div><div class="h-acc">' + h.accuracy + '%</div></div>';
    }
    histHtml = rows;
  }

  w.innerHTML =
    '<h2>Your Stats</h2>' +
    '<div class="section-title">Overview</div>' +
    '<div class="stats-list">' +
      '<div class="stat-row"><span class="k">' + iconFilled('fire', 18) + ' Current streak</span><span class="v">' + S.streak + ' days</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('trophy', 18) + ' Longest streak</span><span class="v">' + S.longestStreak + ' days</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('target', 18) + ' Overall accuracy</span><span class="v">' + acc + '%</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('book', 18) + ' Questions answered</span><span class="v">' + S.totalQ + '</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('refresh', 18) + ' Rounds played</span><span class="v">' + S.totalRounds + '</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('clock', 18) + ' Avg time / Q</span><span class="v">' + fmtSec(avg) + '</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('zap', 18) + ' Best round time</span><span class="v">' + (S.bestRoundTime != null ? fmtSec(S.bestRoundTime) : '—') + '</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('award', 18) + ' Best accuracy</span><span class="v">' + (S.bestAccuracy != null ? S.bestAccuracy + '%' : '—') + '</span></div>' +
      '<div class="stat-row"><span class="k">' + icon('zap', 18) + ' Current POWER</span><span class="v">' + (weeklyPlayerStats().rounds ? weeklyPlayerStats().power.toFixed(1) : '—') + '</span></div>' +
    '</div>' +
    '<div class="section-title">Weekly Leaderboard</div>' + renderLeaderboardHtml() +
    '<div class="section-title">Difficulty Mix</div>' +
    '<div class="mix-bar">' + mixSegments + '</div>' +
    '<div class="mix-legend">' + mixLegend + '</div>' +
    '<div class="section-title">Recent Rounds</div>' +
    '<div class="stats-list">' + histHtml + '</div>' +
    '<div style="height:16px"></div>';

  return w;
}

/* ============================================================
   NAV
   ============================================================ */
function renderNav() {
  var nav = document.createElement('div');
  nav.className = 'bottom-nav';
  nav.innerHTML =
    '<button class="nav-btn ' + (screen === 'home' ? 'active' : '') + '" data-to="home">' + icon('home', 22) + ' Home</button>' +
    '<button class="nav-btn ' + (screen === 'stats' ? 'active' : '') + '" data-to="stats">' + icon('bar', 22) + ' Stats</button>';

  var btns = nav.querySelectorAll('.nav-btn');
  for (var i = 0; i < btns.length; i++) {
    (function (b) {
      b.onclick = function () { screen = b.getAttribute('data-to'); render(); };
    })(btns[i]);
  }
  return nav;
}

/* ============================================================
   UTILITIES
   ============================================================ */
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

var toastT = null;
function toast(msg) {
  var el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  requestAnimationFrame(function () { el.classList.add('show'); });
  clearTimeout(toastT);
  toastT = setTimeout(function () { el.classList.remove('show'); }, 2200);
}

function confetti() {
  var c = document.getElementById('confetti-container');
  var colors = ['#58cc02', '#1cb0f6', '#ffc800', '#ce82ff', '#ff4b4b', '#ff9600'];
  for (let i = 0; i < 70; i++) {
    var el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = Math.random() * 100 + '%';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.animationDuration = (1.8 + Math.random() * 1.6) + 's';
    el.style.animationDelay = (Math.random() * 0.4) + 's';
    el.style.width = (6 + Math.random() * 8) + 'px';
    el.style.height = (8 + Math.random() * 10) + 'px';
    c.appendChild(el);
    setTimeout(function (piece) { piece.remove(); }, 4000, el);
  }
}

var actx = null;
function beep(good) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator();
    var g = actx.createGain();
    o.connect(g); g.connect(actx.destination);
    o.type = 'sine';
    if (good) {
      o.frequency.setValueAtTime(660, actx.currentTime);
      o.frequency.setValueAtTime(880, actx.currentTime + 0.08);
    } else {
      o.frequency.setValueAtTime(320, actx.currentTime);
      o.frequency.setValueAtTime(200, actx.currentTime + 0.09);
    }
    g.gain.setValueAtTime(0.07, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.22);
    o.start();
    o.stop(actx.currentTime + 0.22);
  } catch (e) {}
}

/* ============================================================
   BOOT
   ============================================================ */
render();