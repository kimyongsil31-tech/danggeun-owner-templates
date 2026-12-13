/* 2027 정미년 무료 신년운세 — 만세력 계산 엔진 + 화면
   · 연주·월주: 절입(태양 황경) 계산, 일주: 1900-01-01 갑술일 기준, 시주: 시두법(30분 보정)
   · 음력→양력: 한국 음력 테이블(1899~2036)
   · 오행·십신·12직·대운을 모두 브라우저에서 계산합니다. 서버·API 없음. */
(function () {
  "use strict";
  var C = window.SAJU_CONTENT;

  /* ================= 기본 상수 ================= */
  var STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var STEM_H = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var STEM_EL = ["목", "목", "화", "화", "토", "토", "금", "금", "수", "수"];
  var STEM_YANG = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0];
  var BR = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var BR_H = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var BR_EL = ["수", "토", "목", "목", "토", "화", "화", "토", "금", "금", "토", "수"];
  var ANIMAL = ["쥐", "소", "범", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  var DAY = 86400000;

  var GEN = { 목: "화", 화: "토", 토: "금", 금: "수", 수: "목" };
  var CTRL = { 목: "토", 토: "수", 수: "화", 화: "금", 금: "목" };
  var EL_ORDER = ["목", "화", "토", "금", "수"];
  var EL_CLASS = { 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" };

  /* ================= 절기(태양 황경) ================= */
  function sunLon(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var rad = Math.PI / 180;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * rad;
    var Cc = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var om = (125.04 - 1934.136 * T) * rad;
    var lam = L0 + Cc - 0.00569 - 0.00478 * Math.sin(om);
    return ((lam % 360) + 360) % 360;
  }
  function termKst(year, deg, gm, gd) {
    var approxMs = Date.UTC(year, gm - 1, gd);
    var jd0 = approxMs / DAY + 2440587.5;
    var lo = jd0 - 16, hi = jd0 + 16, mid, diff;
    for (var i = 0; i < 60; i++) {
      mid = (lo + hi) / 2;
      diff = (((sunLon(mid) - deg + 540) % 360) - 180);
      if (diff < 0) lo = mid; else hi = mid;
    }
    return ((lo + hi) / 2 - 2440587.5) * DAY + 9 * 3600000; /* KST 벽시계 */
  }
  var TERM_DEG = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
  var TERM_GUESS = [[2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7], [1, 6]];
  var TERM_BR = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]; /* 인월부터 */
  var termCache = {};
  function termsOf(Y) {
    if (termCache[Y]) return termCache[Y];
    var arr = [];
    for (var i = 0; i < 12; i++) {
      var g = TERM_GUESS[i];
      arr.push(termKst(i === 11 ? Y + 1 : Y, TERM_DEG[i], g[0], g[1]));
    }
    termCache[Y] = arr;
    return arr;
  }

  /* ================= 음력 테이블 ================= */
  var LY0 = 1899;
  var LJD = [-25892, -25537, -25153, -24799, -24444, -24061, -23707, -23352, -22968, -22614, -22259, -21875, -21521, -21137, -20783, -20429, -20045, -19690, -19336, -18952, -18597, -18213, -17859, -17505, -17121, -16767, -16413, -16028, -15674, -15319, -14935, -14581, -14198, -13844, -13489, -13105, -12750, -12396, -12012, -11658, -11274, -10920, -10566, -10182, -9827, -9472, -9088, -8734, -8380, -7996, -7642, -7258, -6904, -6549, -6165, -5810, -5456, -5072, -4718, -4334, -3980, -3626, -3242, -2887, -2533, -2149, -1794, -1440, -1057, -702, -318, 36, 391, 775, 1129, 1483, 1867, 2221, 2605, 2959, 3314, 3698, 4053, 4407, 4791, 5145, 5529, 5883, 6237, 6622, 6976, 7331, 7715, 8069, 8423, 8806, 9161, 9545, 9900, 10254, 10638, 10992, 11346, 11730, 12084, 12439, 12823, 13177, 13562, 13916, 14270, 14654, 15008, 15362, 15746, 16101, 16485, 16839, 17194, 17578, 17932, 18286, 18670, 19024, 19379, 19763, 20117, 20501, 20856, 21210, 21593, 21948, 22302, 22686, 23041, 23425, 23779, 24133];
  var LINFO = [2773, 71378, 1874, 3749, 46666, 1611, 2715, 38230, 1386, 2905, 22354, 1874, 56101, 2853, 2635, 45723, 2733, 1386, 19305, 2985, 64338, 3474, 3365, 47693, 2390, 693, 38317, 1748, 3497, 23954, 3730, 52518, 1319, 2647, 45750, 2778, 1748, 28329, 1865, 63123, 2707, 1323, 51803, 2413, 2922, 39764, 2980, 2889, 23187, 2709, 62763, 1325, 2733, 46442, 3506, 3492, 32073, 3402, 72341, 2710, 1366, 51893, 2773, 1746, 36517, 3749, 3658, 27798, 2715, 62806, 1386, 2905, 46930, 1874, 1829, 38475, 2635, 70315, 685, 1387, 52073, 3497, 3474, 39717, 3365, 88653, 2646, 694, 54701, 1748, 3497, 48530, 3730, 3366, 27222, 2647, 70326, 2906, 1748, 44745, 1865, 1683, 38183, 1323, 2651, 21850, 874, 64341, 2980, 2889, 47763, 2709, 1325, 27229, 2733, 79274, 1490, 3493, 48458, 3402, 2709, 38189, 1366, 2741, 21930, 1746, 52901, 3749, 3658, 44182, 3227, 1370, 27349, 2921, 96082, 1874, 2853, 54859];
  var LUNAR_MIN = 1900, LUNAR_MAX = 2035;

  function lunarInfo(y) {
    var i = y - LY0;
    if (i < 0 || i >= LINFO.length || LJD[i] === undefined) return null;
    var v = LINFO[i];
    return { jd0: LJD[i], leap: Math.floor(v / 8192), bits: v % 8192 };
  }
  function lunarYearLen(info) {
    var n = 12 + (info.leap ? 1 : 0), s = 0;
    for (var k = 0; k < n; k++) s += (info.bits >> k) & 1 ? 30 : 29;
    return s;
  }
  function lunarMonthOrder(info) {
    var a = [];
    for (var m = 1; m <= 12; m++) {
      a.push({ m: m, leap: false });
      if (info.leap === m) a.push({ m: m, leap: true });
    }
    return a;
  }
  function lunarMonthLen(info, m, leap) {
    var ord = lunarMonthOrder(info);
    for (var i = 0; i < ord.length; i++) {
      if (ord[i].m === m && ord[i].leap === !!leap) return (info.bits >> i) & 1 ? 30 : 29;
    }
    return 0;
  }
  function lunarToSolarJD(y, m, d, leap) {
    var info = lunarInfo(y);
    if (!info) return null;
    var ord = lunarMonthOrder(info), off = 0, found = -1;
    for (var i = 0; i < ord.length; i++) {
      if (ord[i].m === m && ord[i].leap === !!leap) { found = i; break; }
      off += (info.bits >> i) & 1 ? 30 : 29;
    }
    if (found < 0) return null;
    if (d < 1 || d > ((info.bits >> found) & 1 ? 30 : 29)) return null;
    return info.jd0 + off + d - 1;
  }
  function solarToLunar(t) {
    var jd = Math.round(t / DAY), y, info, off, ord, i, acc;
    for (y = LUNAR_MIN; y <= LUNAR_MAX; y++) {
      var inf = lunarInfo(y);
      if (!inf) continue;
      if (jd >= inf.jd0 && jd < inf.jd0 + lunarYearLen(inf)) { info = inf; break; }
    }
    if (!info) return null;
    off = jd - info.jd0; ord = lunarMonthOrder(info); acc = 0;
    for (i = 0; i < ord.length; i++) {
      var len = (info.bits >> i) & 1 ? 30 : 29;
      if (off < acc + len) return { y: y, m: ord[i].m, d: off - acc + 1, leap: ord[i].leap };
      acc += len;
    }
    return null;
  }

  /* ================= 사주 계산 ================= */
  function ganzhi(i) { return STEMS[((i % 10) + 10) % 10] + BR[((i % 12) + 12) % 12]; }
  function dayGanzhiIndex(t) {
    var diff = Math.round((t - Date.UTC(1900, 0, 1)) / DAY);
    return ((10 + diff) % 60 + 60) % 60;
  }
  function relOf(dayEl, targetEl) {
    if (dayEl === targetEl) return "bi";
    if (GEN[dayEl] === targetEl) return "sik";
    if (CTRL[dayEl] === targetEl) return "jae";
    if (CTRL[targetEl] === dayEl) return "gwan";
    return "in";
  }
  function elThatGenerates(el) {
    for (var i = 0; i < EL_ORDER.length; i++) if (GEN[EL_ORDER[i]] === el) return EL_ORDER[i];
    return null;
  }
  function elThatControls(el) {
    for (var i = 0; i < EL_ORDER.length; i++) if (CTRL[EL_ORDER[i]] === el) return EL_ORDER[i];
    return null;
  }

  var PAIRS = {
    합: [["자", "축"], ["인", "해"], ["묘", "술"], ["진", "유"], ["사", "신"], ["오", "미"]],
    충: [["자", "오"], ["축", "미"], ["인", "신"], ["묘", "유"], ["진", "술"], ["사", "해"]],
    형: [["인", "사"], ["사", "신"], ["인", "신"], ["축", "술"], ["술", "미"], ["축", "미"], ["자", "묘"]],
    파: [["자", "유"], ["축", "진"], ["인", "해"], ["묘", "오"], ["사", "신"], ["미", "술"]],
    해: [["자", "미"], ["축", "오"], ["인", "사"], ["묘", "진"], ["신", "해"], ["유", "술"]]
  };
  var SAMHAP = [["신", "자", "진"], ["해", "묘", "미"], ["인", "오", "술"], ["사", "유", "축"]];
  function branchRel(a, b) {
    if (!a || !b) return [];
    var out = [];
    if (a === b) out.push("같은 기운");
    Object.keys(PAIRS).forEach(function (k) {
      PAIRS[k].forEach(function (p) {
        if ((p[0] === a && p[1] === b) || (p[0] === b && p[1] === a)) out.push(k);
      });
    });
    SAMHAP.forEach(function (g) {
      if (g.indexOf(a) >= 0 && g.indexOf(b) >= 0 && a !== b) out.push("삼합");
    });
    return out;
  }

  function computeSaju(inp) {
    /* 입력: {y,m,d,hourIdx|null,solar:boolean,leap:boolean,gender:'m'|'f',name} */
    var sy = inp.y, sm = inp.m, sd = inp.d;
    if (!inp.solar) {
      var jd = lunarToSolarJD(inp.y, inp.m, inp.d, inp.leap);
      if (jd === null) throw new Error("음력 날짜를 확인해 주세요.");
      var dt = new Date(jd * DAY);
      sy = dt.getUTCFullYear(); sm = dt.getUTCMonth() + 1; sd = dt.getUTCDate();
    }
    /* 시진 가운데 시각으로 절입을 판정합니다. (자시 00:30, 축시 02:30 … 해시 22:30)
       자시 23:30~24:00 출생은 당일 일주로 봅니다(조자시). */
    var hour = null, minute = 0;
    if (inp.hourIdx !== null && inp.hourIdx !== undefined) {
      hour = inp.hourIdx * 2;
      minute = 30;
    }
    var t = Date.UTC(sy, sm - 1, sd, hour === null ? 12 : hour, hour === null ? 0 : minute);

    /* 연주 */
    var ipchun = termKst(sy, 315, 2, 4);
    var yYear = t >= ipchun ? sy : sy - 1;
    var yStem = ((yYear - 4) % 10 + 10) % 10;
    var yBranch = ((yYear - 4) % 12 + 12) % 12;

    /* 월주 */
    var terms = termsOf(yYear), mi = 0;
    for (var i = 11; i >= 0; i--) { if (t >= terms[i]) { mi = i; break; } }
    var mBranch = TERM_BR[mi];
    var mStem = ((yStem % 5) * 2 + 2 + mi) % 10;

    /* 일주 */
    var dayT = Date.UTC(sy, sm - 1, sd);
    var dIdx = dayGanzhiIndex(dayT);
    var dStem = dIdx % 10, dBranch = dIdx % 12;

    /* 시주 */
    var hStem = null, hBranch = null;
    if (inp.hourIdx !== null && inp.hourIdx !== undefined) {
      hBranch = inp.hourIdx;
      hStem = ((dStem % 5) * 2 + hBranch) % 10;
    }

    /* 오행 분포 */
    var els = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    els[STEM_EL[yStem]]++; els[BR_EL[yBranch]]++;
    els[STEM_EL[mStem]]++; els[BR_EL[mBranch]]++;
    els[STEM_EL[dStem]]++; els[BR_EL[dBranch]]++;
    if (hStem !== null) { els[STEM_EL[hStem]]++; els[BR_EL[hBranch]]++; }
    var total = 6 + (hStem !== null ? 2 : 0);

    var dayEl = STEM_EL[dStem];
    var inEl = elThatGenerates(dayEl);
    var support = els[dayEl] + els[inEl];
    var ratio = support / total;
    var strength = ratio >= 0.45 ? "신강" : (ratio <= 0.28 ? "신약" : "중화");

    var need, needWhy;
    if (strength === "신강") {
      var cands = [elThatControls(dayEl), CTRL[dayEl], GEN[dayEl]];
      need = cands.reduce(function (a, b) { return (els[b] < els[a]) ? b : a; }, cands[0]);
      needWhy = "타고난 기운이 넘치는 편(신강)이라, 기운을 밖으로 써 주는 " + C.elName[need] + " 기운이 균형을 잡아 줍니다.";
    } else if (strength === "신약") {
      var cands2 = [inEl, dayEl];
      need = cands2.reduce(function (a, b) { return (els[b] < els[a]) ? b : a; }, cands2[0]);
      needWhy = "타고난 기운이 여린 편(신약)이라, 나를 채워 주는 " + C.elName[need] + " 기운이 힘이 됩니다.";
    } else {
      need = EL_ORDER.reduce(function (a, b) { return (els[b] < els[a]) ? b : a; }, EL_ORDER[0]);
      needWhy = "오행이 비교적 고르게 잡혀 있어요(중화). 그래도 " + C.elName[need] + " 기운이 조금 모자라니 채워 주면 좋습니다.";
    }

    /* 대운 */
    var yang = STEM_YANG[yStem] === 1;
    var male = inp.gender !== "f";
    var forward = (yang && male) || (!yang && !male);
    var tPrev = null, tNext = null;
    var allTerms = termsOf(yYear - 1).concat(termsOf(yYear)).sort(function (a, b) { return a - b; });
    for (var k = 0; k < allTerms.length; k++) {
      if (allTerms[k] <= t) tPrev = allTerms[k];
      if (allTerms[k] > t) { tNext = allTerms[k]; break; }
    }
    var boundary = forward ? tNext : tPrev;
    if (!boundary) boundary = forward ? t + 30 * DAY : t - 30 * DAY;
    var gapDays = Math.abs(boundary - t) / DAY;
    var startAge = Math.max(1, Math.round(gapDays / 3));

    var cycles = [];
    for (var c = 0; c < 9; c++) {
      var step = forward ? c + 1 : -(c + 1);
      var cs = ((mStem + step) % 10 + 10) % 10;
      var cb = ((mBranch + step) % 12 + 12) % 12;
      var ageFrom = startAge + 10 * c;
      cycles.push({
        gz: STEMS[cs] + BR[cb],
        stem: STEMS[cs], branch: BR[cb],
        el: STEM_EL[cs],
        rel: relOf(dayEl, STEM_EL[cs]),
        ageFrom: ageFrom, ageTo: ageFrom + 9,
        yearFrom: sy + ageFrom, yearTo: sy + ageFrom + 9
      });
    }

    var rel2027 = relOf(dayEl, "화"); /* 2027 정미년 천간 丁=화 */

    return {
      solar: { y: sy, m: sm, d: sd },
      lunar: solarToLunar(Date.UTC(sy, sm - 1, sd)),
      hourIdx: (inp.hourIdx === null || inp.hourIdx === undefined) ? null : inp.hourIdx,
      pillars: {
        y: { stem: yStem, branch: yBranch },
        m: { stem: mStem, branch: mBranch },
        d: { stem: dStem, branch: dBranch },
        h: hStem === null ? null : { stem: hStem, branch: hBranch }
      },
      dayEl: dayEl, strength: strength, els: els, total: total,
      need: need, needWhy: needWhy,
      rel2027: rel2027,
      dBranchIdx: dBranch, yBranchIdx: yBranch,
      forward: forward, startAge: startAge, cycles: cycles,
      age2027: 2027 - sy
    };
  }

  /* ================= 택일 ================= */
  var JIK = [
    { n: "건", h: "建", g: false, why: "새로 세우는 날" },
    { n: "제", h: "除", g: true, why: "묵은 것을 덜어내는 날" },
    { n: "만", h: "滿", g: true, why: "채워지고 넘치는 날" },
    { n: "평", h: "平", g: true, why: "평평하고 무난한 날" },
    { n: "정", h: "定", g: true, why: "자리를 정하기 좋은 날" },
    { n: "집", h: "執", g: false, why: "붙잡고 지키는 날" },
    { n: "파", h: "破", g: false, why: "깨지는 날" },
    { n: "위", h: "危", g: false, why: "조심해야 하는 날" },
    { n: "성", h: "成", g: true, why: "일을 이루는 날" },
    { n: "수", h: "收", g: false, why: "거두어들이는 날" },
    { n: "개", h: "開", g: true, why: "열고 시작하기 좋은 날" },
    { n: "폐", h: "閉", g: false, why: "닫는 날" }
  ];
  function fmtDate(t) {
    var d = new Date(t);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() };
  }
  var WD = ["일", "월", "화", "수", "목", "금", "토"];

  function pickDates(sj, days) {
    var today = new Date();
    var start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    var items = [];
    for (var i = 0; i < days; i++) {
      var t = start + i * DAY;
      var d = fmtDate(t);
      var ip = termKst(d.y, 315, 2, 4);
      var yy = t >= ip ? d.y : d.y - 1;
      var tr = termsOf(yy), mi = 0;
      for (var k = 11; k >= 0; k--) { if (t >= tr[k]) { mi = k; break; } }
      var mbr = TERM_BR[mi];
      var di = dayGanzhiIndex(t);
      var dbr = di % 12;
      var jik = ((dbr - mbr) % 12 + 12) % 12;
      var lun = solarToLunar(t);
      var son = lun && [9, 10, 19, 20, 29, 30].indexOf(lun.d) >= 0;
      var chungYear = branchRel(BR[dbr], BR[sj.yBranchIdx]).indexOf("충") >= 0;
      var chungDay = branchRel(BR[dbr], BR[sj.dBranchIdx]).indexOf("충") >= 0;
      items.push({
        t: t, d: d, jik: jik, son: !!son, lun: lun,
        chungYear: chungYear, chungDay: chungDay
      });
    }

    function score(it, kind) {
      var s = 0, why = [];
      var j = JIK[it.jik];
      if (kind === "move") {
        if ([1, 2, 3, 4, 8, 10].indexOf(it.jik) < 0) return null;
        s += (it.jik === 8 || it.jik === 4) ? 4 : (it.jik === 2 || it.jik === 10 ? 3 : 2);
        if (it.son) { s += 3; why.push("손없는 날(음력 " + it.lun.d + "일)"); }
        if (it.chungYear || it.chungDay) return null;
      } else if (kind === "travel") {
        if ([1, 2, 3, 4, 8, 10].indexOf(it.jik) < 0) return null;
        s += (it.jik === 8 || it.jik === 2) ? 3 : 2;
        if (it.chungDay) return null;
        if (it.d.wd === 6 || it.d.wd === 0) { s += 1; why.push("주말이라 가족과 함께"); }
      } else {
        if ([1, 4, 8, 10].indexOf(it.jik) < 0) return null;
        s += (it.jik === 4 || it.jik === 8) ? 4 : 2;
        if (it.chungDay) return null;
      }
      why.unshift(j.n + "일(" + j.h + "日) · " + j.why);
      if (kind !== "move" && it.son) { s += 1; }
      return { s: s, why: why };
    }

    function best(kind, n) {
      var arr = [];
      items.forEach(function (it) {
        var r = score(it, kind);
        if (r) arr.push({ it: it, s: r.s, why: r.why });
      });
      arr.sort(function (a, b) { return b.s - a.s || a.it.t - b.it.t; });
      /* 너무 붙은 날은 하나만 남겨 고르기 쉽게 */
      var out = [], used = [], jc = {};
      for (var i = 0; i < arr.length && out.length < n; i++) {
        var ok = (jc[arr[i].it.jik] || 0) < 2;
        for (var u = 0; u < used.length; u++) if (Math.abs(used[u] - arr[i].it.t) < 4 * DAY) ok = false;
        if (ok) {
          out.push(arr[i]); used.push(arr[i].it.t);
          jc[arr[i].it.jik] = (jc[arr[i].it.jik] || 0) + 1;
        }
      }
      return out;
    }

    var avoid = items.filter(function (it) {
      return JIK[it.jik].n === "파" || it.chungYear;
    }).slice(0, 3).map(function (it) {
      return { date: it.d, why: JIK[it.jik].n === "파" ? "파일(破日)" : "내 띠와 부딪히는 날" };
    });

    return { move: best("move", 4), travel: best("travel", 4), contract: best("contract", 3), avoid: avoid, from: fmtDate(start), to: fmtDate(start + (days - 1) * DAY) };
  }

  /* ================= 화면 ================= */
  var $ = function (s) { return document.querySelector(s); };
  var state = { theme: "newyear", data: null, taegil: null };
  var els = {
    form: $("#sajuForm"), year: $("#year"), month: $("#month"), day: $("#day"),
    hour: $("#hour"), leapWrap: $("#leapWrap"), leap: $("#leap"), err: $("#formErr"),
    startBtn: $("#startBtn"), startLabel: $("#startLabel"), formTitle: $("#formTitle"),
    formSub: $("#formSub"), hint: $("#dateHint"), result: $("#result"), body: $("#resBody"),
    ctas: $("#resCtas"), gate: $("#gate"), count: $("#count"), countUnit: $("#countUnit"), ring: $("#ringFg"),
    gateBtn: $("#gateBtn"), gateBtnLabel: $("#gateBtnLabel"), gateKicker: $("#gateKicker"),
    gateSub: $("#gateSub"), gateFine: $("#gateFine"), gateDone: $("#gateDone"),
    sponsor: $("#sponsorCard"), gateGuide: $("#gateGuide"),
    steps: $("#steps"), toast: $("#toast"), name: $("#name"),
    shareBtn: $("#shareBtn"), shareLabel: $("#shareLabel")
  };
  var CIRC = 2 * Math.PI * 52;

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }

  /* --- 초기화 --- */
  function initSelects() {
    var mh = '<option value="">월</option>', dh = '<option value="">일</option>';
    for (var m = 1; m <= 12; m++) mh += '<option value="' + m + '">' + m + "월</option>";
    els.month.innerHTML = mh;
    for (var d = 1; d <= 31; d++) dh += '<option value="' + d + '">' + d + "일</option>";
    els.day.innerHTML = dh;
    var hours = ["태어난 시간을 몰라요"];
    for (var h = 0; h < 12; h++) {
      var from = (h === 0 ? 23 : h * 2 - 1) + ":30";
      var to = (h === 11 ? 23 : h * 2 + 1) + ":29";
      hours.push(BR[h] + "시 " + BR_H[h] + " (" + from + "~" + to + ")");
    }
    els.hour.innerHTML = hours.map(function (t, i) {
      return '<option value="' + (i === 0 ? "" : i - 1) + '"' + (i === 0 ? " selected" : "") + ">" + t + "</option>";
    }).join("");
  }

  function dayLimit(year, month, lunar, leap) {
    if (lunar) {
      var info = lunarInfo(year);
      if (!info) return 29;
      var len = lunarMonthLen(info, month, leap);
      return len || 29;
    }
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  function syncDays() {
    var y = parseInt(els.year.value, 10) || 1963;
    var m = parseInt(els.month.value, 10) || 1;
    var lunar = isLunar();
    var info = lunar ? lunarInfo(y) : null;
    var hasLeap = !!(info && info.leap === m);
    els.leapWrap.hidden = !hasLeap;
    if (!hasLeap) els.leap.checked = false;
    var lim = dayLimit(y, m, lunar, els.leap.checked);
    var cur = parseInt(els.day.value, 10) || 0;
    var html = '<option value="">일</option>';
    for (var d = 1; d <= lim; d++) html += '<option value="' + d + '">' + d + "일</option>";
    els.day.innerHTML = html;
    els.day.value = cur ? String(Math.min(cur, lim)) : "";
    els.hint.innerHTML = lunar
      ? "음력으로 넣어 주세요. 양력 생일만 알면 <b>양력</b>을 골라 주세요."
      : "예: 1963년 5월 2일 → 연도 <b>1963</b>, 5월, 2일";
  }
  function isLunar() {
    var r = document.querySelector('input[name="cal"]:checked');
    return r && r.value === "lunar";
  }
  function gender() {
    var r = document.querySelector('input[name="gender"]:checked');
    return r ? r.value : "m";
  }

  /* --- 테마 --- */
  var cards = [].slice.call(document.querySelectorAll(".theme-card"));
  function setTheme(key) {
    var t = C.theme[key] ? key : "newyear";
    state.theme = t;
    cards.forEach(function (c) {
      c.setAttribute("aria-checked", c.getAttribute("data-theme") === t ? "true" : "false");
    });
    var cfg = C.theme[t];
    els.formTitle.textContent = cfg.formTitle;
    els.formSub.textContent = cfg.formSub;
    els.startLabel.textContent = cfg.cta;
    els.gateKicker.firstChild.nodeValue = cfg.gate;
    els.gateSub.textContent = cfg.gateSub;
    els.gateBtnLabel.textContent = cfg.gateBtn;
  }
  cards.forEach(function (c) {
    c.addEventListener("click", function () { setTheme(c.getAttribute("data-theme")); });
  });

  /* --- 검증 --- */
  function showErr(msg) {
    els.err.textContent = msg;
    els.err.classList.add("on");
    els.err.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function clearErr() { els.err.classList.remove("on"); els.err.textContent = ""; }

  function validate() {
    clearErr();
    var y = parseInt(els.year.value, 10);
    var m = parseInt(els.month.value, 10);
    var d = parseInt(els.day.value, 10);
    if (!y) { showErr("태어난 연도를 네 자리로 넣어 주세요. 예) 1963"); els.year.focus(); return null; }
    if (y < 1900 || y > 2025) { showErr("1900년부터 2025년 사이의 연도를 넣어 주세요."); els.year.focus(); return null; }
    if (!m || !d) { showErr("태어난 달과 날을 골라 주세요."); return null; }
    var lunar = isLunar();
    if (lunar) {
      var info = lunarInfo(y);
      if (!info) { showErr("이 해의 음력은 지원하지 않아요. 양력을 골라 주세요."); return null; }
      if (els.leap.checked && info.leap !== m) { showErr("이 해 " + m + "월에는 윤달이 없어요. 윤달 표시를 풀어 주세요."); return null; }
      if (els.leap.checked && !els.leapWrap.hidden) {
        /* ok */
      }
      var lim = lunarMonthLen(info, m, els.leap.checked);
      if (!lim) { showErr("음력으로 그 달이 없어요. 달을 다시 골라 주세요."); return null; }
      if (d > lim) { showErr("음력 " + m + "월은 " + lim + "일까지예요."); return null; }
    } else {
      var max = new Date(Date.UTC(y, m, 0)).getUTCDate();
      if (d > max) { showErr(y + "년 " + m + "월은 " + max + "일까지예요."); return null; }
    }
    var hv = els.hour.value;
    return {
      y: y, m: m, d: d,
      solar: !lunar,
      leap: lunar && els.leap.checked,
      hourIdx: hv === "" ? null : parseInt(hv, 10),
      gender: gender(),
      name: (els.name.value || "").trim()
    };
  }

  /* --- 스폰서 클릭 기반 10초 게이트 ---
     · 게이트에 들어온 순간에는 카운트를 시작하지 않습니다(대기 상태).
     · 사용자가 스폰서 카드(추천 혜택)를 눌러 새 탭이 열린 시점(Date.now())부터 10초를 셉니다.
     · 바로 돌아와도(visibilitychange/focus/pageshow) 클릭 시점 기준으로 남은 시간을 다시 계산해,
       10초가 지나기 전에는 결과 버튼을 계속 잠가 둡니다. */
  var gateTimer = null;
  var GATE_SECONDS = 10;
  var GATE_STEPS = 4;
  var gateStartAt = 0;
  var gateDone = false;

  function setGateSteps(n) {
    [].forEach.call(els.steps.children, function (li, i) {
      li.className = i < n ? "done" : (i === n ? "now" : "");
    });
  }

  function gateTick() {
    if (!gateStartAt || gateDone) return;
    var elapsed = Math.min((Date.now() - gateStartAt) / 1000, GATE_SECONDS);
    var left = Math.max(GATE_SECONDS - elapsed, 0);
    els.count.textContent = left > 0 ? String(Math.ceil(left)) : "✓";
    els.ring.setAttribute("stroke-dashoffset", (CIRC * elapsed / GATE_SECONDS).toFixed(1));
    setGateSteps(Math.min(GATE_STEPS - 1, Math.floor(elapsed / (GATE_SECONDS / GATE_STEPS))));
    if (left <= 0) unlockGate();
  }

  function unlockGate() {
    gateDone = true;
    clearInterval(gateTimer);
    setGateSteps(GATE_STEPS);
    els.ring.setAttribute("stroke-dashoffset", CIRC.toFixed(1));
    els.count.textContent = "✓";
    els.countUnit.textContent = "";
    els.gateBtn.disabled = false;
    els.gateBtn.classList.add("is-ready");
    els.gateDone.hidden = false;
    els.gateFine.hidden = true;
    els.gate.classList.add("is-ready");
    els.gateBtn.focus({ preventScroll: true });
  }

  function startCount() {
    if (gateStartAt || gateDone) return; /* 두 번 눌러도 시작 시점은 그대로 */
    gateStartAt = Date.now();
    els.countUnit.textContent = "초";
    els.gate.classList.add("is-counting");
    els.gateFine.textContent = "혜택을 확인하시는 동안 10초를 세고 있어요";
    setGateSteps(0);
    els.ring.style.transition = "stroke-dashoffset .2s linear";
    clearInterval(gateTimer);
    gateTimer = setInterval(gateTick, 100);
    gateTick();
  }

  function recheckGate() {
    if (gateStartAt && !gateDone) gateTick();
  }

  function openGate() {
    clearInterval(gateTimer);
    gateStartAt = 0;
    gateDone = false;
    els.gate.hidden = false;
    document.body.style.overflow = "hidden";
    els.gate.classList.remove("is-ready", "is-counting");
    els.gateBtn.classList.remove("is-ready");
    els.gateGuide.hidden = false;
    els.gateDone.hidden = true;
    els.gateFine.hidden = false;
    els.gateFine.textContent = "추천 혜택을 누르면 10초 카운트가 시작됩니다";
    els.gateBtn.disabled = true;
    els.count.textContent = String(GATE_SECONDS);
    els.countUnit.textContent = "대기";
    els.ring.setAttribute("stroke-dasharray", CIRC.toFixed(1));
    els.ring.style.transition = "none";
    els.ring.setAttribute("stroke-dashoffset", "0");
    setGateSteps(-1);
    void els.ring.getBoundingClientRect();
    els.ring.style.transition = "stroke-dashoffset .2s linear";
  }
  function closeGate() {
    clearInterval(gateTimer);
    els.gate.hidden = true;
    document.body.style.overflow = "";
  }

  /* --- 렌더 도우미 --- */
  function gz(p) {
    if (!p) return "—";
    return STEM_H[p.stem] + BR_H[p.branch];
  }
  function pillarBlock(sj) {
    var P = sj.pillars;
    var cells = [
      { cap: "년주", p: P.y, star: "" },
      { cap: "월주", p: P.m, star: "" },
      { cap: "일주", p: P.d, star: "나" },
      { cap: "시주", p: P.h, star: "" }
    ];
    return '<div class="pillars">' + cells.map(function (c) {
      if (!c.p) return '<div class="p empty"><div class="cap">' + c.cap + '</div><div class="gz">?</div><div class="el">시간 모름</div><div class="star"></div></div>';
      return '<div class="p"><div class="cap">' + c.cap + "</div>" +
        '<div class="gz">' + STEM_H[c.p.stem] + BR_H[c.p.branch] + "</div>" +
        '<div class="el">' + STEM_EL[c.p.stem] + "·" + BR_EL[c.p.branch] + "</div>" +
        '<div class="star">' + c.star + "</div></div>";
    }).join("") + "</div>";
  }
  function elementBlock(sj) {
    var max = Math.max.apply(null, EL_ORDER.map(function (e) { return sj.els[e]; })) || 1;
    var rows = EL_ORDER.map(function (e) {
      var n = sj.els[e], w = Math.round(n / max * 100);
      return '<div class="el-row ' + EL_CLASS[e] + '"><span class="nm">' + C.elHanja[e] + "</span>" +
        '<span class="bar"><i style="width:' + Math.max(w, n ? 10 : 0) + '%"></i></span>' +
        '<span class="cnt">' + n + "</span></div>";
    }).join("");
    return '<div class="elements"><h3>타고난 오행의 균형</h3>' + rows +
      "<p>" + sj.needWhy + "</p></div>";
  }
  function luckBlock(sj) {
    var L = C.luckEl[sj.need];
    return '<div class="luck">' +
      '<div class="l"><div class="k"><span class="swatch" style="background:' + L.hex + '"></span>행운의 색</div><div class="v">' + L.color + "</div></div>" +
      '<div class="l"><div class="k">행운의 숫자</div><div class="v">' + L.num + "</div></div>" +
      '<div class="l"><div class="k">길방위</div><div class="v">' + L.dir + "</div></div>" +
      "</div>";
  }
  function sec(icon, title, sub, body, cls) {
    return '<section class="sec ' + (cls || "") + '">' +
      '<div class="sec-h"><span class="ic" aria-hidden="true">' + icon + "</span>" +
      "<div><h2>" + title + "</h2>" + (sub ? '<div class="sub">' + sub + "</div>" : "") + "</div></div>" +
      body + "</section>";
  }
  function paras(list) {
    return list.filter(Boolean).map(function (t) { return "<p>" + t + "</p>"; }).join("");
  }

  function who(sj, inp) {
    var s = sj.solar;
    var when = "양력 " + s.y + "년 " + s.m + "월 " + s.d + "일";
    if (!inp.solar && sj.lunar) when = "음력 " + inp.y + "년 " + inp.m + "월 " + inp.d + "일 (양력 " + s.y + ". " + s.m + ". " + s.d + ")";
    var t = sj.hourIdx === null ? "시간 모름" : BR[sj.hourIdx] + "시";
    return when + " · " + t + " · " + ANIMAL[sj.yBranchIdx] + "띠 · " + (inp.gender === "f" ? "여성" : "남성");
  }

  function renderSaju(sj, inp) {
    var dm = C.dayMaster[STEMS[sj.pillars.d.stem]];
    var nm = inp.name ? esc(inp.name) + "님" : "당신";
    var html = "";
    html += '<div class="res-hero"><span class="tag">평생 사주 · 무료 풀이</span>' +
      "<h1>" + nm + "은 <em>" + STEMS[sj.pillars.d.stem] + BR[sj.pillars.d.branch] + "일주</em></h1>" +
      '<p class="who">' + who(sj, inp) + "</p>" +
      '<div class="chips"><span>' + dm.image + "</span><span>일간 " + dm.hanja + "(" + C.elName[sj.dayEl] + ")</span><span>" + sj.strength + "</span></div></div>";
    html += pillarBlock(sj);
    html += sec("性", "타고난 성향", dm.image, "<p>" + dm.nature + "</p>", "green");
    html += elementBlock(sj);
    html += sec("配", "배우자·가족의 자리", "일지(日支) " + BR[sj.pillars.d.branch] + "의 결",
      "<p>" + C.dayBranch[BR[sj.pillars.d.branch]] + "</p>");
    html += sec("財", "재물 그릇", "돈이 들어오고 나가는 방식", "<p>" + dm.money + "</p>", "earth");
    html += sec("健", "건강과 컨디션", "타고난 몸의 결", "<p>" + dm.health + "</p><p><b>보완 오행</b> · " + C.luckEl[sj.need].health + "</p>", "fire");
    html += sec("緣", "인연과 관계", "가까운 사람과의 결", "<p>" + dm.love + "</p>");
    html += sec("運", "행운의 색·숫자·방위", "부족한 " + C.elName[sj.need] + " 기운을 채우는 법",
      luckBlock(sj) + "<p style=\"margin-top:12px\">" + C.luckEl[sj.need].action + "</p>", "water");
    return html;
  }

  function renderNewYear(sj, inp) {
    var rel = C.rel[sj.rel2027];
    var nm = inp.name ? esc(inp.name) + "님" : "당신";
    var html = "";
    html += '<div class="res-hero"><span class="tag">2027 정미년 · 신년운세</span>' +
      "<h1>" + nm + "의 2027년은<br><em>" + rel.label + "</em></h1>" +
      '<p class="who">' + who(sj, inp) + "</p>" +
      '<div class="chips"><span>정미년 丁未</span><span>' + rel.short + "의 기운</span><span>" + sj.strength + "</span></div></div>";
    html += pillarBlock(sj);
    html += sec("總", "2027년 총평", "정미년(붉은 양의 해)과 내 기운",
      paras([rel.total, C.y2027[STEMS[sj.pillars.d.stem]], C.zodiac[BR[sj.yBranchIdx]]]), "green");
    html += sec("財", "재물·금전운", "돈이 들어오는 길과 새는 곳", "<p>" + rel.money + "</p>", "earth");
    html += sec("健", "건강·컨디션운", "올해 몸이 보내는 신호",
      "<p>" + rel.health + "</p><p><b>보완 오행</b> · " + C.luckEl[sj.need].health + "</p>", "fire");
    html += sec("緣", "가족·인연운", "배우자·자식·친구와의 결", "<p>" + rel.family + "</p><p>" + C.dayBranch[BR[sj.pillars.d.branch]] + "</p>");
    html += sec("運", "올해의 행운", "색·숫자·길방위",
      luckBlock(sj) + "<p style=\"margin-top:12px\">" + C.luckEl[sj.need].action + "</p>", "water");
    html += sec("月", "월별 핵심 포인트", "2027년 1월 ~ 12월",
      monthStrip(sj) + "<p><b>상반기</b> " + rel.h1 + "</p><p><b>하반기</b> " + rel.h2 + "</p>");
    return html;
  }

  function monthStrip(sj) {
    var out = C.months.map(function (mo) {
      var rel = relOf(sj.dayEl, BR_EL[BR.indexOf(mo.br)]);
      var tone = rel === "gwan" ? "care" : (BR_EL[BR.indexOf(mo.br)] === sj.need ? "good" : (rel === "jae" || rel === "in" || rel === "sik" ? "good" : ""));
      return '<div class="m ' + tone + '"><div class="mm">' + mo.m + "월</div><div class=\"kk\">" + mo.key + "</div></div>";
    }).join("");
    return '<div class="months">' + out + "</div>";
  }

  function renderDaewoon(sj, inp) {
    var nm = inp.name ? esc(inp.name) + "님" : "당신";
    var cur = null, idx = -1;
    for (var i = 0; i < sj.cycles.length; i++) {
      var c = sj.cycles[i];
      if (sj.age2027 >= c.ageFrom && sj.age2027 <= c.ageTo) { cur = c; idx = i; break; }
    }
    if (!cur) { cur = sj.cycles[sj.cycles.length - 1]; idx = sj.cycles.length - 1; }
    var rel = C.rel[cur.rel];
    var rows = sj.cycles.map(function (c) {
      var r = C.rel[c.rel];
      return '<div class="row' + (c === cur ? " now" : "") + '">' +
        '<span class="age">' + c.ageFrom + "~" + c.ageTo + "세<br><b style=\"font-weight:700;color:#9A9484\">" + c.yearFrom + "~" + c.yearTo + "</b></span>" +
        '<span class="gz">' + STEM_H[STEMS.indexOf(c.stem)] + BR_H[BR.indexOf(c.branch)] + "</span>" +
        '<span class="lab">' + r.short + (c === cur ? " · 지금" : "") + "</span></div>";
    }).join("");

    var best = null;
    for (var k = 0; k < sj.cycles.length; k++) {
      var cc = sj.cycles[k];
      if (cc.ageTo < sj.age2027) continue;
      if (cc.rel === "jae" || cc.rel === "sik") { best = cc; break; }
    }
    var bestText = best
      ? "<b>" + best.ageFrom + "~" + best.ageTo + "세(" + best.yearFrom + "~" + best.yearTo + ")</b>에 " + (best.rel === "jae" ? "재물" : "표현") + "의 대운이 들어옵니다. 이때를 위해 몸과 사람과 돈을 미리 준비해 두세요."
      : "앞으로 30년 안에는 재물·표현의 대운이 뚜렷하게 들어오지 않아요. 지금의 대운에서 <b>자리를 단단히 잡는 것</b>이 다음 흐름을 부릅니다.";

    var html = "";
    html += '<div class="res-hero"><span class="tag">10년 대운 · 무료 풀이</span>' +
      "<h1>지금 " + nm + "은<br><em>" + cur.gz + " 대운</em></h1>" +
      '<p class="who">' + who(sj, inp) + "</p>" +
      '<div class="chips"><span>만 ' + sj.age2027 + "세</span><span>" + (sj.forward ? "순행" : "역행") + "</span><span>" + sj.startAge + "세부터 10년 단위</span></div></div>";
    html += pillarBlock(sj);
    html += sec("運", "대운이란", "10년마다 바뀌는 큰 흐름",
      "<p>대운은 태어난 때부터 다음 절기까지의 날수를 셋으로 나눠 시작 나이를 정하고, 남녀와 태어난 해의 음양에 따라 앞뒤로 흐릅니다. " +
      nm + "은 <b>만 " + sj.startAge + "세</b>부터 " + (sj.forward ? "앞으로" : "뒤로") + " 10년마다 대운이 바뀝니다.</p>", "green");
    html += sec("現", "지금 내 대운 · " + rel.dw.title, cur.gz + " · " + rel.short + "의 기운",
      paras([rel.dw.body, rel.dw.advice]), "earth");
    html += sec("流", "대운 흐름 한눈에", "나이와 해, 그리고 그때의 기운",
      '<div class="dw">' + rows + "</div>");
    html += sec("時", "물 들어올 때 노 젓는 시기", "앞으로 가장 크게 열리는 때",
      "<p>" + bestText + "</p><p><b>지금</b>은 " + rel.dw.title + "이에요. " + rel.dw.advice + "</p>", "water");
    return html;
  }

  function renderTaegil(sj, inp) {
    var nm = inp.name ? esc(inp.name) + "님" : "당신";
    var p = state.taegil;
    function list(arr) {
      if (!arr.length) return "<p>이 기간에는 조건에 맞는 날이 드물어요. 달을 넓혀 다시 봐 주세요.</p>";
      return '<div class="pick">' + arr.map(function (x, i) {
        var d = x.it.d;
        return '<div class="d"><div class="dt"><b>' + d.m + "월 " + d.d + "일</b>" +
          '<span class="wd">' + WD[d.wd] + "요일</span>" +
          '<span class="rank">' + (i === 0 ? "가장 좋아요" : "추천") + "</span></div>" +
          '<div class="why">' + x.why.join(" · ") + "</div></div>";
      }).join("") + "</div>";
    }
    var avoid = p.avoid.length
      ? '<div class="avoid">' + p.avoid.map(function (a) { return "<span>" + a.date.m + "/" + a.date.d + " " + a.why + "</span>"; }).join("") + "</div>"
      : "<p>이 기간에는 크게 피할 날이 없어요.</p>";

    var html = "";
    html += '<div class="res-hero"><span class="tag">택일 · 무료 풀이</span>' +
      "<h1>" + nm + "이 움직이기<br><em>좋은 날</em></h1>" +
      '<p class="who">' + who(sj, inp) + "</p>" +
      '<div class="chips"><span>' + p.from.m + "월 " + p.from.d + "일 ~ " + p.to.m + "월 " + p.to.d + "일</span><span>" + ANIMAL[sj.yBranchIdx] + "띠 기준</span></div></div>";
    html += pillarBlock(sj);
    html += sec("擇", "좋은 날 고르는 법", "12직과 손없는 날",
      "<p>" + C.taegil.intro + "</p><p>" + C.taegil.howto + "</p>", "green");
    html += sec("移", "이사하기 좋은 날", "짐을 들이고 자리를 잡기", list(p.move), "earth");
    html += sec("旅", "여행 떠나기 좋은 날", "가족·친구와 함께", list(p.travel), "water");
    html += sec("契", "계약·서류 맺기 좋은 날", "도장 찍고 서명하기", list(p.contract), "fire");
    html += sec("避", "피하면 좋은 날", "큰일은 미루세요", avoid);
    return html;
  }

  function ctas(sj) {
    var L = C.luckEl[sj.need];
    var trip = {
      목: { url: "https://3ha.in/r/1067049", label: "가평 숲속 독채펜션 보기" },
      화: { url: "https://3ha.in/r/1067054", label: "경주 호텔 특가 보기" },
      토: { url: "https://3ha.in/r/1067041", label: "충주 수안보 온천 보기" },
      금: { url: "https://3ha.in/r/1067143", label: "하롱베이 크루즈 보기" },
      수: { url: "https://3ha.in/r/1067204", label: "벳푸 온천 호텔 보기" }
    }[sj.need];
    return '<div class="h"><h2>이어서 보면 좋은 것</h2><p>올해 기운에 맞춰 골랐어요</p></div>' +
      '<a class="cta-card" href="' + trip.url + '" target="_blank" rel="noopener noreferrer sponsored">' +
      '<span class="k">제휴 · 여행</span>' +
      "<h3>길방위 '"+ L.dir + "' · 힐링 여행 특가</h3>" +
      '<p>40~60 모임에 어울리는 온천·숙소·투어를 모았어요. 가까운 곳부터 하루 다녀오기 좋아요.</p>' +
      '<span class="go">' + trip.label + ' <span aria-hidden="true">→</span></span></a>' +

      '<a class="cta-card" href="https://kimyongsil31-tech.github.io/danggeun-owner-templates/velora/" target="_blank" rel="noopener noreferrer sponsored">' +
      '<span class="k">제휴 · 생활혜택</span>' +
      "<h3>숨은 내 돈 찾기 · 환급금·지원금</h3>" +
      "<p>재물운이 좋은 해일수록 새는 돈을 막는 게 먼저예요. 연말정산과 정부 지원금을 한 번에 확인해 보세요.</p>" +
      '<span class="go">생활혜택 모아보기 <span aria-hidden="true">→</span></span></a>' +

      '<a class="cta-card" href="https://kimyongsil31-tech.github.io/danggeun-owner-templates/gopda/" target="_blank" rel="noopener noreferrer sponsored">' +
      '<span class="k">제휴 · 여행</span>' +
      "<h3>가족·친구와 어디 갈까?</h3>" +
      "<p>국내 온천·리조트·독채와 해외 프리미엄 투어를 한 페이지에 정리했어요. 모임 단톡방에 공유해 두세요.</p>" +
      '<span class="go">여행 링크 허브 보기 <span aria-hidden="true">→</span></span></a>' +
      '<div class="disc">위 카드의 여행·생활혜택 링크는 제휴 링크이며, 링크를 통해 예약·신청하시면 일정액의 수수료를 지급받을 수 있습니다. 상품의 조건과 가격은 연결된 페이지에서 확인해 주세요.</div>';
  }

  function showResult() {
    var sj = state.data, inp = state.input;
    var html;
    if (state.theme === "saju") html = renderSaju(sj, inp);
    else if (state.theme === "daewoon") html = renderDaewoon(sj, inp);
    else if (state.theme === "taegil") html = renderTaegil(sj, inp);
    else html = renderNewYear(sj, inp);
    els.body.innerHTML = html;
    els.ctas.innerHTML = ctas(sj);
    els.result.hidden = false;
    document.querySelector(".page").hidden = true;
    window.scrollTo({ top: 0, behavior: "auto" });
    document.title = (inp.name ? inp.name + "님의 " : "") + C.theme[state.theme].name + " · 2027 정미년";
  }
  function goForm() {
    els.result.hidden = true;
    document.querySelector(".page").hidden = false;
    document.title = "2027 무료 신년운세 · 정미년 사주풀이 | 사주·대운·택일 무료";
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { els.toast.classList.remove("on"); }, 2200);
  }

  /* --- 이벤트 --- */
  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    var inp = validate();
    if (!inp) return;
    try {
      state.input = inp;
      state.data = computeSaju(inp);
      if (state.theme === "taegil") state.taegil = pickDates(state.data, 120);
      clearErr();
      openGate();
      els.gateBtn.focus({ preventScroll: true });
    } catch (err) {
      showErr(err && err.message ? err.message : "날짜를 다시 확인해 주세요.");
    }
  });
  els.gateBtn.addEventListener("click", function () {
    if (els.gateBtn.disabled) return;
    closeGate();
    showResult();
  });
  /* 스폰서 카드를 누른 순간부터 10초 */
  els.sponsor.addEventListener("click", function () { startCount(); });
  els.sponsor.addEventListener("auxclick", function () { startCount(); });
  /* 새 탭을 보고 바로 돌아온 경우: 클릭 시점 기준으로 남은 시간을 다시 계산 */
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") recheckGate();
  });
  window.addEventListener("focus", recheckGate);
  window.addEventListener("pageshow", recheckGate);
  window.addEventListener("blur", recheckGate);
  $("#backBtn").addEventListener("click", goForm);
  $("#againBtn").addEventListener("click", function () { goForm(); $(".themes").scrollIntoView({ behavior: "smooth" }); });
  /* 가족·친구 공유: 링크 복사 후 문구·토스트 변경 */
  var SHARE_URL = "https://kimyongsil31-tech.github.io/danggeun-owner-templates/saju-2027/";
  var SHARE_LABEL = '가족·친구에게 무료 운세 공유하기 <span class="nw">(링크 복사)</span>';
  var SHARE_DONE = "복사 완료! 카톡방에 붙여넣기 하세요";
  function legacyCopy(t) {
    var ta = document.createElement("textarea");
    ta.value = t;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { ta.setSelectionRange(0, t.length); } catch (e) {}
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function shareDone() {
    els.shareBtn.classList.add("done");
    els.shareLabel.textContent = SHARE_DONE;
    toast(SHARE_DONE);
    clearTimeout(shareDone._t);
    shareDone._t = setTimeout(function () {
      els.shareBtn.classList.remove("done");
      els.shareLabel.innerHTML = SHARE_LABEL;
    }, 4000);
  }
  function shareFail() {
    window.prompt("아래 주소를 복사해 카톡방에 붙여넣어 주세요", SHARE_URL);
    toast("주소를 복사해 붙여넣기 해 주세요");
  }
  els.shareBtn.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SHARE_URL).then(shareDone, function () {
        if (legacyCopy(SHARE_URL)) shareDone(); else shareFail();
      });
    } else if (legacyCopy(SHARE_URL)) {
      shareDone();
    } else {
      shareFail();
    }
  });
  els.year.addEventListener("change", syncDays);
  els.month.addEventListener("change", syncDays);
  els.leap.addEventListener("change", syncDays);
  [].forEach.call(document.querySelectorAll('input[name="cal"]'), function (r) {
    r.addEventListener("change", syncDays);
  });

  initSelects();
  var ad = document.getElementById("adslot");
  if (ad && ad.children.length) ad.hidden = false;
  els.year.value = "";
  syncDays();
  setTheme("newyear");
})();
