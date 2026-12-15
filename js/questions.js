function ri(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function r2(n) { return Math.round(n * 100) / 100; }
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; }

function simpFraction(num, den) {
  if (den < 0) { num = -num; den = -den; }
  var g = gcd(num, den) || 1;
  return { n: num / g, d: den / g };
}

function fracTex(n, d) { return '\\frac{' + n + '}{' + d + '}'; }

function genAdd(min, max) {
  var a = ri(min, max), b = ri(min, max);
  return { tex: a + ' + ' + b, answer: a + b, hint: 'Line up digits, add right to left.' };
}
function genSub(min, max) {
  var a = ri(min, max), b = ri(min, a);
  return { tex: a + ' - ' + b, answer: a - b, hint: 'Borrow if the top digit is smaller.' };
}
function genMul(aMin, aMax, bMin, bMax) {
  var a = ri(aMin, aMax), b = ri(bMin, bMax);
  return { tex: a + ' \\times ' + b, answer: a * b, hint: 'Split into tens and ones.' };
}
function genDiv(bMin, bMax, ansMin, ansMax) {
  var b = ri(bMin, bMax), ans = ri(ansMin, ansMax);
  return { tex: (b * ans) + ' \\div ' + b, answer: ans, hint: 'How many times does ' + b + ' fit?' };
}
function genDecDiv(scale, bChoices) {
  var b = pick(bChoices);
  var ans = r2(ri(scale, scale * 9) / scale);
  var a = r2(ans * b);
  return { tex: a + ' \\div ' + b, answer: r2(ans), hint: 'Move the decimal point.' };
}
function genFracAdd() {
  var d1 = ri(2, 9), d2 = ri(2, 9);
  var n1 = ri(1, d1 - 1), n2 = ri(1, d2 - 1);
  var num = n1 * d2 + n2 * d1, den = d1 * d2;
  var s = simpFraction(num, den);
  return {
    tex: fracTex(n1, d1) + ' + ' + fracTex(n2, d2),
    answer: num / den,
    displayAnswer: s.n + '/' + s.d,
    hint: 'Common denominator: ' + den
  };
}
function genFracMul() {
  var n1 = ri(1, 6), d1 = ri(2, 8), n2 = ri(1, 6), d2 = ri(2, 8);
  var num = n1 * n2, den = d1 * d2;
  var s = simpFraction(num, den);
  return {
    tex: fracTex(n1, d1) + ' \\times ' + fracTex(n2, d2),
    answer: num / den,
    displayAnswer: s.n + '/' + s.d,
    hint: 'Multiply tops, multiply bottoms, simplify.'
  };
}
function genFracDiv() {
  var n1 = ri(1, 6), d1 = ri(2, 8), n2 = ri(1, 6), d2 = ri(2, 8);
  var num = n1 * d2, den = d1 * n2;
  var s = simpFraction(num, den);
  return {
    tex: fracTex(n1, d1) + ' \\div ' + fracTex(n2, d2),
    answer: num / den,
    displayAnswer: s.n + '/' + s.d,
    hint: 'Multiply by the reciprocal.'
  };
}
function genPower() {
  var base = ri(2, 9), exp = ri(2, 4);
  return { tex: base + '^{' + exp + '}', answer: Math.pow(base, exp), hint: base + ' multiplied by itself ' + exp + ' times.' };
}
function genSquareRoot() {
  var r = ri(2, 15);
  return { tex: '\\sqrt{' + (r * r) + '}', answer: r, hint: 'What number squared equals ' + (r * r) + '?' };
}
function genPercent() {
  var pct = pick([10, 20, 25, 50, 5, 15]);
  var base = ri(2, 20) * 10;
  return { tex: pct + '\\% \\text{ of } ' + base, answer: (pct / 100) * base, hint: pct + '% = ' + pct + '/100.' };
}
function genParens() {
  var a = ri(2, 9), b = ri(2, 9), c = ri(2, 9);
  if (Math.random() < 0.5) return { tex: a + ' \\times (' + b + ' + ' + c + ')', answer: a * (b + c), hint: 'Parentheses first.' };
  return { tex: a + ' \\times (' + b + ' - ' + c + ')', answer: a * (b - c), hint: 'Parentheses first.' };
}
function genNegative() {
  var a = ri(2, 20), b = ri(2, 20);
  return { tex: '(-' + a + ') + ' + b, answer: -a + b, hint: 'Start at -' + a + ', move ' + b + ' steps.' };
}

var POOLS = {
  easy: [
    function () { return genAdd(5, 30); },
    function () { return genSub(10, 40); },
    function () { return genMul(2, 9, 2, 9); },
    function () { return genDiv(2, 9, 2, 9); },
    genSquareRoot,
    genPercent
  ],
  medium: [
    function () { return genAdd(20, 200); },
    function () { return genSub(30, 250); },
    function () { return genMul(4, 15, 3, 12); },
    function () { return genDiv(3, 12, 3, 15); },
    genFracAdd,
    genPower,
    genNegative,
    genPercent
  ],
  hard: [
    function () { return genAdd(100, 800); },
    function () { return genSub(150, 900); },
    function () { return genMul(11, 25, 6, 20); },
    function () { return genDiv(4, 15, 5, 20); },
    genFracMul,
    genFracDiv,
    genParens,
    genPower,
    function () { return genDecDiv(10, [4, 8, 5, 2]); }
  ],
  veryhard: [
    function () { return genAdd(500, 2000); },
    function () { return genSub(600, 2500); },
    function () { return genMul(12, 40, 11, 30); },
    function () { return genDiv(6, 25, 6, 30); },
    genFracDiv,
    genParens,
    function () { return genDecDiv(100, [0.5, 0.2, 0.25, 1.5, 2.5]); },
    function () {
      var a = ri(2, 5), b = ri(2, 4), c = ri(5, 20);
      return { tex: a + '^{' + b + '} \\times ' + c, answer: Math.pow(a, b) * c, hint: 'Power first.' };
    }
  ],
  expert: [
    function () { return genDecDiv(100, [0.25, 0.5, 0.2, 1.25]); },
    function () {
      var a = ri(2, 6), b = ri(2, 4), c = ri(2, 15);
      return { tex: a + '^{' + b + '} + ' + c + '^{2}', answer: Math.pow(a, b) + c * c, hint: 'Exponents first.' };
    },
    function () {
      var a = ri(2, 9), b = ri(2, 9), c = ri(2, 9);
      return { tex: a + ' \\times ' + b + ' - ' + c + '^{2}', answer: a * b - c * c, hint: 'Multiply and square, then subtract.' };
    },
    genFracAdd
  ]
};

var DIFF_ORDER = ['easy', 'medium', 'hard', 'veryhard', 'expert'];

function generateRoundPlan(skill, levelAccuracy, randomFn) {
  if (skill === undefined) skill = 0.5;
  levelAccuracy = levelAccuracy || {};
  randomFn = randomFn || Math.random;
  var plan = [], i;
  for (i = 0; i < 7; i++) plan.push('easy');
  for (i = 0; i < 13; i++) plan.push('medium');
  for (i = 0; i < 13; i++) plan.push('hard');
  for (i = 0; i < 7; i++) plan.push('veryhard');
  for (i = 0; i < 5; i++) plan.push('expert');
  if (skill >= 0.8) {
    for (i = 0; i < plan.length; i++) {
      if (plan[i] === 'medium' && randomFn() < 0.5) plan[i] = 'hard';
      if (plan[i] === 'hard' && randomFn() < 0.4) plan[i] = 'veryhard';
    }
  } else if (skill <= 0.4) {
    for (i = 0; i < plan.length; i++) {
      if (plan[i] === 'veryhard' && randomFn() < 0.6) plan[i] = 'hard';
      if (plan[i] === 'expert' && randomFn() < 0.7) plan[i] = 'veryhard';
      if (plan[i] === 'hard' && randomFn() < 0.3) plan[i] = 'medium';
    }
  }
  for (i = 0; i < DIFF_ORDER.length; i++) {
    var tier = DIFF_ORDER[i], accuracy = levelAccuracy[tier];
    var target = accuracy >= 0.88 && i < DIFF_ORDER.length - 1
      ? DIFF_ORDER[i + 1]
      : accuracy <= 0.48 && i > 0 ? DIFF_ORDER[i - 1] : null;
    if (target && randomFn() < 0.45) {
      var index = plan.lastIndexOf(tier);
      if (index !== -1) plan[index] = target;
    }
  }
  plan.sort(function (a, b) { return DIFF_ORDER.indexOf(a) - DIFF_ORDER.indexOf(b); });
  return plan;
}

function generateRound(skill, levelAccuracy) {
  var plan = generateRoundPlan(skill, levelAccuracy), seen = {};
  return plan.map(function (diff) {
    var pool = POOLS[diff], q, tries = 0;
    do { q = pick(pool)(); tries++; } while (seen[q.tex] && tries < 30);
    seen[q.tex] = true;
    q.difficulty = diff;
    return q;
  });
}
function grade(userVal, answer) {
  if (Math.abs(userVal - answer) < 1e-6) return 'correct';
  var tol = Math.max(0.05, Math.abs(answer) * 0.05);
  if (Math.abs(userVal - answer) <= tol) return 'close';
  return 'wrong';
}

function formatAnswer(q) {
  if (q.displayAnswer) return q.displayAnswer;
  if (Number.isInteger(q.answer)) return String(q.answer);
  return String(r2(q.answer));
}