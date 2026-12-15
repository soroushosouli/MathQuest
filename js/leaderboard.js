/* Weekly leaderboard: deterministic offline opponents, regenerated each Monday. */
var LEAGUE_NAMES = [
  'toast.exe', 'Sir Wiggles', 'pixel bandit', 'noodle theory',
  'Captain Sidequest', 'tiny tornado', 'beep boop', 'nacho average',
  'sleepy wizard', '404 skill issue', 'mango protocol', 'paperclip',
  'Turbo Pickle', 'the last neuron', 'Waffle Dealer', 'Moon Boots',
  'Button Masher', 'cosmic potato', 'Soup Inspector', 'mild chaos'
];

function leagueSeed(value) {
  var hash = 2166136261;
  for (var i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function leagueRandom(seed) {
  var state = seed >>> 0;
  return function () {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function leagueWeekStart(date) {
  var monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday.getFullYear() + '-' + String(monday.getMonth() + 1).padStart(2, '0') + '-' +
    String(monday.getDate()).padStart(2, '0');
}

function leaguePower(accuracy, avgTime) {
  var speed = Math.max(0, Math.min(100, (10 - avgTime) / 8 * 100));
  return accuracy * 0.8 + speed * 0.2;
}

function playerLeagueStats(weekKey) {
  var rounds = S.history.filter(function (round) {
    return round.date && leagueWeekStart(new Date(round.date + 'T12:00:00')) === weekKey;
  });
  var total = 0, correct = 0, totalTime = 0, levels = {};
  DIFF_ORDER.forEach(function (level) { levels[level] = { total: 0, correct: 0 }; });

  rounds.forEach(function (round) {
    var count = (round.correct || 0) + (round.close || 0) + (round.wrong || 0);
    total += count;
    correct += round.correct || 0;
    totalTime += round.totalTime || (round.avgTime || 0) * count;
    DIFF_ORDER.forEach(function (level) {
      var stat = round.levelStats && round.levelStats[level];
      if (!stat) return;
      levels[level].total += stat.total || 0;
      levels[level].correct += stat.correct || 0;
    });
  });

  var accuracy = total ? correct / total * 100 : 0;
  var avgTime = total ? totalTime / total : 0;
  return {
    rounds: rounds.length,
    accuracy: accuracy,
    avgTime: avgTime,
    power: total ? leaguePower(accuracy, avgTime) : 0,
    levels: levels
  };
}

function createLeagueBot(id, name, avatar, random) {
  var tier;
  var target;
  var avgTime;

  if (id < 2) {
    tier = 'Smart';
    target = 82 + random() * 6;
    avgTime = 4.3 + random() * 0.7;
  } else if (id < 4) {
    tier = 'Good';
    target = 72 + random() * 8;
    avgTime = 5.0 + random() * 0.8;
  } else if (id < 7) {
    tier = 'OK';
    target = 60 + random() * 10;
    avgTime = 5.8 + random() * 1.0;
  } else {
    tier = 'Dumb';
    target = 45 + random() * 13;
    avgTime = 6.8 + random() * 1.2;
  }

  var accuracy = Math.round(target * 10) / 10;
  return {
    id: 'bot-' + id,
    name: name,
    avatar: avatar,
    tier: tier,
    rounds: 2 + Math.floor(random() * 5),
    accuracy: accuracy,
    avgTime: avgTime,
    power: leaguePower(accuracy, avgTime),
    isBot: true
  };
}

function getWeeklyLeague() {
  var weekKey = leagueWeekStart(new Date());
  var random = leagueRandom(leagueSeed(weekKey));
  var names = LEAGUE_NAMES.slice();

  for (var i = names.length - 1; i > 0; i--) {
    var j = Math.floor(random() * (i + 1));
    var temp = names[i];
    names[i] = names[j];
    names[j] = temp;
  }

  var avatarIds = Array.from({ length: 20 }, function (_, index) { return index + 1; });
  for (var a = avatarIds.length - 1; a > 0; a--) {
    var b = Math.floor(random() * (a + 1));
    var avatarTemp = avatarIds[a];
    avatarIds[a] = avatarIds[b];
    avatarIds[b] = avatarTemp;
  }

  var players = [];
  for (var bot = 0; bot < 9; bot++) {
    players.push(createLeagueBot(bot, names[bot], avatarIds[bot], random));
  }

  var user = playerLeagueStats(weekKey);
  players.push({
    id: 'player', name: S.name, avatar: avatarIds[9], rounds: user.rounds,
    accuracy: user.accuracy, avgTime: user.avgTime, power: user.power, isBot: false
  });

  players.sort(function (a, b) {
    return b.power - a.power || b.accuracy - a.accuracy || a.avgTime - b.avgTime;
  });
  return { players: players, user: user, weekKey: weekKey };
}

function leagueTimeLeft() {
  var now = new Date();
  var nextMonday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  nextMonday.setDate(nextMonday.getDate() + (8 - (nextMonday.getDay() || 7)));
  var hours = Math.ceil((nextMonday - now) / 3600000);
  var days = Math.floor(hours / 24);
  return days ? days + 'd ' + (hours % 24) + 'h' : (hours % 24) + 'h';
}

function renderLeaderboard() {
  var page = document.createElement('div');
  page.className = 'screen leaderboard-page';
  var league = getWeeklyLeague();
  var rows = '';

  league.players.forEach(function (player, index) {
    var rank = index + 1;
    var avatar = "<img src='pfp/" + player.avatar + ".jpg' alt='' onerror=\"this.onerror=null;this.src='pfp/" + player.avatar + ".jpeg';\"><span class='avatar-fallback' style='display:none'>" + esc(player.name.charAt(0).toUpperCase()) + "</span>";

    rows +=
      '<div class="leader-row rank-' + (rank <= 3 ? rank : 'other') + (player.id === 'player' ? ' is-player' : '') + '">' +
        '<div class="leader-rank">' + rank + '</div>' +
        '<div class="leader-avatar">' + avatar + '</div>' +
        '<div class="leader-person"><div class="leader-name">' + esc(player.name) +
          (player.id === 'player' ? ' <span class="you-tag">YOU</span>' : '') + '</div>' +
          '<div class="leader-meta">' + (player.isBot ? player.tier + ' opponent' :
            (player.rounds ? player.rounds + ' rounds this week' : 'Play a round to get ranked')) + '</div></div>' +
        '<div class="leader-score"><strong>' + player.power.toFixed(1) + '</strong><span>POWER</span>' +
          '<small>' + (player.rounds ? player.accuracy.toFixed(1) + '% · ' + fmtSec(player.avgTime) + '/q' : '—') + '</small></div>' +
      '</div>';
  });

  var levelRows = '';
  DIFF_ORDER.forEach(function (level) {
    var stat = league.user.levels[level];
    var accuracy = stat.total ? Math.round(stat.correct / stat.total * 100) + '%' : '—';
    levelRows += '<div class="leader-tier"><span>' + diffLabel(level) + '</span><strong>' + accuracy + '</strong></div>';
  });

  page.innerHTML =
    '<div class="leaderboard-title"><div><h2>Weekly League</h2><p>Play well. Climb the ranks. Repeat.</p></div>' +
      '<div class="league-reset">Resets in<strong>' + leagueTimeLeft() + '</strong></div></div>' +
    '<div class="leaderboard-card"><div class="leaderboard-head"><div><strong>This Week</strong>' +
      '<span>10 players · 9 opponents · offline</span></div><span class="league-week">' + league.weekKey + '</span></div>' +
      '<div class="leaderboard-list">' + rows + '</div>' +
      '<div class="leaderboard-foot"><div><strong>POWER</strong><span>80% accuracy + 20% speed. Accuracy comes first; faster answers add points.</span></div></div>' +
      '<div class="leader-tier-wrap"><div class="leader-tier-title">Your accuracy by difficulty this week</div>' +
      '<div class="leader-tiers">' + levelRows + '</div></div></div>';
  return page;
}
