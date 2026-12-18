/* ============================================================
   명리도가 사주 상담소 — 만세력 계산 코어
   ------------------------------------------------------------
   · 연주·월주: 절입(태양 황경) 계산 / 일주: 1900-01-01 갑술일 기준
   · 시주: 시두법 / 음력→양력: 한국 음력 테이블(1899~2035)
   · 지장간·십성·12운성·신살·용신·대운·월운까지 모두 브라우저에서 계산
   · 서버도 API도 쓰지 않습니다. (비용 0원, 개인정보 외부 전송 없음)
   ============================================================ */
window.SP = (function () {
  "use strict";

  /* ---------------- 기본 상수 ---------------- */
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

  /* 지장간(藏干) — 지지 안에 숨은 천간과 비중(%) */
  var HIDDEN = {
    자: [["계", 100]],
    축: [["기", 60], ["계", 25], ["신", 15]],
    인: [["갑", 60], ["병", 25], ["무", 15]],
    묘: [["을", 100]],
    진: [["무", 60], ["을", 25], ["계", 15]],
    사: [["병", 60], ["무", 25], ["경", 15]],
    오: [["정", 70], ["기", 30]],
    미: [["기", 60], ["정", 25], ["을", 15]],
    신: [["경", 60], ["임", 25], ["무", 15]],
    유: [["신", 100]],
    술: [["무", 60], ["신", 25], ["정", 15]],
    해: [["임", 70], ["갑", 30]]
  };

  function si(s) { return STEMS.indexOf(s); }
  function bi(b) { return BR.indexOf(b); }

  /* ---------------- 절기(태양 황경) ---------------- */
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
  var TERM_BR = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1];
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

  /* ---------------- 음력 테이블 ---------------- */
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

  /* ---------------- 십성(十星) ---------------- */
  function tenGod(ds, ts) {
    var de = STEM_EL[ds], te = STEM_EL[ts];
    var same = STEM_YANG[ds] === STEM_YANG[ts];
    if (de === te) return same ? "비견" : "겁재";
    if (GEN[de] === te) return same ? "식신" : "상관";
    if (CTRL[de] === te) return same ? "편재" : "정재";
    if (CTRL[te] === de) return same ? "편관" : "정관";
    return same ? "편인" : "정인";
  }
  var TG_GROUP = {
    비견: "bi", 겁재: "bi", 식신: "sik", 상관: "sik",
    편재: "jae", 정재: "jae", 편관: "gwan", 정관: "gwan",
    편인: "in", 정인: "in"
  };
  var TG_HANJA = {
    비견: "比肩", 겁재: "劫財", 식신: "食神", 상관: "傷官",
    편재: "偏財", 정재: "正財", 편관: "偏官", 정관: "正官",
    편인: "偏印", 정인: "正印"
  };

  /* ---------------- 12운성 ---------------- */
  var STAGES = ["장생", "목욕", "관대", "임관", "제왕", "쇠", "병", "사", "묘", "절", "태", "양"];
  var STAGE_H = ["長生", "沐浴", "冠帶", "臨官", "帝旺", "衰", "病", "死", "墓", "絶", "胎", "養"];
  var STAGE_BIRTH = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; /* 갑해 을오 병인 정유 무인 기유 경사 신자 임신 계묘 */
  function stageOf(dayStem, branchIdx) {
    var dir = STEM_YANG[dayStem] ? 1 : -1;
    var k = ((branchIdx - STAGE_BIRTH[dayStem]) * dir) % 12;
    if (k < 0) k += 12;
    return { key: STAGES[k], hanja: STAGE_H[k], idx: k };
  }

  /* ---------------- 신살(神煞) ---------------- */
  var CHEONUL = { 갑: ["축", "미"], 무: ["축", "미"], 경: ["축", "미"], 을: ["자", "신"], 기: ["자", "신"], 병: ["해", "유"], 정: ["해", "유"], 임: ["사", "묘"], 계: ["사", "묘"], 신: ["인", "오"] };
  var MUNCHANG = { 갑: "사", 을: "오", 병: "신", 무: "신", 정: "유", 기: "유", 경: "해", 신: "자", 임: "인", 계: "묘" };
  var DOHUA = { 인: "묘", 오: "묘", 술: "묘", 해: "자", 묘: "자", 미: "자", 신: "유", 자: "유", 진: "유", 사: "오", 유: "오", 축: "오" };
  var YEOKMA = { 인: "신", 오: "신", 술: "신", 해: "사", 묘: "사", 미: "사", 신: "인", 자: "인", 진: "인", 사: "해", 유: "해", 축: "해" };
  var HWAGAE = { 인: "술", 오: "술", 술: "술", 해: "미", 묘: "미", 미: "미", 신: "진", 자: "진", 진: "진", 사: "축", 유: "축", 축: "축" };
  var YANGIN = { 갑: "묘", 병: "오", 무: "오", 경: "유", 임: "자" };

  /* ---------------- 지지 관계 ---------------- */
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

  /* ---------------- 일진 ---------------- */
  function ganzhiIndex(t) {
    var diff = Math.round((t - Date.UTC(1900, 0, 1)) / DAY);
    return ((10 + diff) % 60 + 60) % 60;
  }
  function gzName(i) { return STEMS[((i % 10) + 10) % 10] + BR[((i % 12) + 12) % 12]; }
  function gzHanja(i) { return STEM_H[((i % 10) + 10) % 10] + BR_H[((i % 12) + 12) % 12]; }

  /* ---------------- 사주 계산 ---------------- */
  function compute(inp) {
    var sy = +inp.y, sm = +inp.m, sd = +inp.d;
    var lunarIn = !inp.solar;
    if (lunarIn) {
      var jd = lunarToSolarJD(sy, sm, sd, inp.leap);
      if (jd === null) throw new Error("음력 날짜를 확인해 주세요. (윤달 여부 포함)");
      var dt = new Date(jd * DAY);
      sy = dt.getUTCFullYear(); sm = dt.getUTCMonth() + 1; sd = dt.getUTCDate();
    }
    var hasHour = inp.hourIdx !== null && inp.hourIdx !== undefined && inp.hourIdx !== "";
    var hi = hasHour ? +inp.hourIdx : null;
    var hour = hasHour ? hi * 2 : 12, minute = hasHour ? 30 : 0;
    var t = Date.UTC(sy, sm - 1, sd, hour, minute);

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
    var dIdx = ganzhiIndex(dayT);
    var dStem = dIdx % 10, dBranch = dIdx % 12;

    /* 시주 */
    var hStem = null, hBranch = null;
    if (hasHour) {
      hBranch = hi;
      hStem = ((dStem % 5) * 2 + hBranch) % 10;
    }

    /* 기둥 묶음 */
    var pillars = {
      y: { stem: yStem, branch: yBranch },
      m: { stem: mStem, branch: mBranch },
      d: { stem: dStem, branch: dBranch },
      h: hasHour ? { stem: hStem, branch: hBranch } : null
    };
    var POS = { y: "년주", m: "월주", d: "일주", h: "시주" };
    ["y", "m", "d", "h"].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      p.pos = POS[k];
      p.gz = STEMS[p.stem] + BR[p.branch];
      p.hanja = STEM_H[p.stem] + BR_H[p.branch];
      p.stemEl = STEM_EL[p.stem];
      p.brEl = BR_EL[p.branch];
      p.hidden = HIDDEN[BR[p.branch]].map(function (h) {
        return { stem: h[0], pct: h[1], el: STEM_EL[si(h[0])], tenGod: tenGod(dStem, si(h[0])) };
      });
      p.tenGod = k === "d" ? "일간" : tenGod(dStem, p.stem);
      p.tenGodMain = k === "d" ? "일간" : tenGod(dStem, si(p.hidden[0].stem));
      p.stage = stageOf(dStem, p.branch);
    });

    /* 오행 — 글자 수 */
    var elsRaw = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var elsW = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var wStem = { y: 1.0, m: 1.2, d: 1.0, h: 1.0 };
    var wBr = { y: 1.0, m: 1.9, d: 1.2, h: 1.0 };
    ["y", "m", "d", "h"].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      elsRaw[p.stemEl]++; elsRaw[p.brEl]++;
      elsW[p.stemEl] += wStem[k];
      p.hidden.forEach(function (h) { elsW[h.el] += wBr[k] * h.pct / 100; });
    });
    var totalW = 0;
    EL_ORDER.forEach(function (e) { totalW += elsW[e]; });
    var pct = {};
    EL_ORDER.forEach(function (e) { pct[e] = Math.round(elsW[e] / totalW * 1000) / 10; });

    var dayEl = STEM_EL[dStem];
    var inEl = elThatGenerates(dayEl);
    var gwanEl = elThatControls(dayEl);
    var support = elsW[dayEl] + elsW[inEl];
    var ratio = support / totalW;
    var strength = ratio >= 0.48 ? "신강" : (ratio <= 0.36 ? "신약" : "중화");

    /* 용신·희신·기신 */
    var yong, heui, gisin, yongWhy;
    function leastOf(list) {
      return list.reduce(function (a, b) { return elsW[b] < elsW[a] ? b : a; }, list[0]);
    }
    function pickGisin(exclude) {
      var cands = EL_ORDER.filter(function (e) { return exclude.indexOf(e) < 0; });
      if (!cands.length) return EL_ORDER[0];
      return cands.reduce(function (a, b) { return elsW[b] > elsW[a] ? b : a; }, cands[0]);
    }
    if (strength === "신강") {
      yong = leastOf([GEN[dayEl], CTRL[dayEl], gwanEl]);
      heui = elThatGenerates(yong);
      gisin = (dayEl !== yong && dayEl !== heui) ? dayEl : pickGisin([yong, heui]);
      yongWhy = "타고난 기운이 넘치는 편(신강)입니다. 그래서 내 기운을 밖으로 써 내보내고(식상) 다스리는(재성·관성) 쪽이 균형을 잡아 줍니다. 그중 가장 모자란 " + yong + " 기운이 용신입니다.";
    } else if (strength === "신약") {
      yong = leastOf([inEl, dayEl]);
      heui = elThatGenerates(yong);
      gisin = (gwanEl !== yong && gwanEl !== heui) ? gwanEl : pickGisin([yong, heui]);
      yongWhy = "타고난 기운이 여린 편(신약)입니다. 나를 낳아 주고(인성) 나란히 서 주는(비겁) 기운이 힘이 됩니다. 그중 더 모자란 " + yong + " 기운을 용신으로 봅니다.";
    } else {
      yong = leastOf(EL_ORDER);
      heui = elThatGenerates(yong);
      gisin = pickGisin([yong, heui]);
      yongWhy = "오행이 비교적 고르게 잡힌 편(중화)입니다. 그래도 " + yong + " 기운이 조금 모자라니, 이 기운을 채우면 흐름이 한결 부드러워집니다.";
    }

    /* 격국 — 월지 본기의 십성으로 정합니다 */
    var mainHidden = pillars.m.hidden[0];
    var gyeokStone = mainHidden.tenGod;
    var GYEOK_BY_TG = {
      비견: "geonrok", 겁재: "yangin", 식신: "siksin", 상관: "sanggwan",
      편재: "pyeonjae", 정재: "jeongjae", 편관: "pyeongwan", 정관: "jeonggwan",
      편인: "pyeonin", 정인: "jeongin"
    };
    var gyeokKey = GYEOK_BY_TG[gyeokStone] || "jeongin";

    /* 대운 */
    var yangYear = STEM_YANG[yStem] === 1;
    var male = inp.gender !== "f";
    var forward = (yangYear && male) || (!yangYear && !male);
    var allTerms = termsOf(yYear - 1).concat(termsOf(yYear)).sort(function (a, b) { return a - b; });
    var tPrev = null, tNext = null;
    for (var k2 = 0; k2 < allTerms.length; k2++) {
      if (allTerms[k2] <= t) tPrev = allTerms[k2];
      if (allTerms[k2] > t) { tNext = allTerms[k2]; break; }
    }
    var boundary = forward ? tNext : tPrev;
    if (!boundary) boundary = forward ? t + 30 * DAY : t - 30 * DAY;
    var gapDays = Math.abs(boundary - t) / DAY;
    var startAge = Math.max(1, Math.round(gapDays / 3));
    var cycles = [];
    for (var c = 0; c < 10; c++) {
      var step = forward ? c + 1 : -(c + 1);
      var cs = ((mStem + step) % 10 + 10) % 10;
      var cb = ((mBranch + step) % 12 + 12) % 12;
      var ageFrom = startAge + 10 * c;
      cycles.push({
        gz: STEMS[cs] + BR[cb], hanja: STEM_H[cs] + BR_H[cb],
        stem: cs, branch: cb, el: STEM_EL[cs], brEl: BR_EL[cb],
        tenGod: tenGod(dStem, cs), tenGodMain: tenGod(dStem, si(HIDDEN[BR[cb]][0][0])),
        stage: stageOf(dStem, cb).key,
        ageFrom: ageFrom, ageTo: ageFrom + 9,
        yearFrom: sy + ageFrom, yearTo: sy + ageFrom + 9
      });
    }
    var nowYear = new Date().getFullYear();
    var ageNow = nowYear - sy;
    var curCycle = cycles[0];
    for (var ci = 0; ci < cycles.length; ci++) {
      if (ageNow >= cycles[ci].ageFrom && ageNow <= cycles[ci].ageTo) { curCycle = cycles[ci]; break; }
      if (ageNow < cycles[ci].ageFrom) { curCycle = cycles[Math.max(0, ci - 1)]; break; }
    }

    /* 2027 세운 */
    var y2027Stem = (2027 - 4) % 10;      /* 정(丁) */
    var y2027Branch = (2027 - 4) % 12;    /* 미(未) */
    var rel2027 = TG_GROUP[tenGod(dStem, y2027Stem)];
    var rel2027Br = TG_GROUP[tenGod(dStem, si(HIDDEN[BR[y2027Branch]][0][0]))];

    /* 신살 */
    var hits = {};
    function addHit(key, pos) {
      if (!hits[key]) hits[key] = [];
      if (hits[key].indexOf(pos) < 0) hits[key].push(pos);
    }
    var dayStemName = STEMS[dStem];
    /* 도화·역마·화개는 년지와 일지를 각각 기준으로 봅니다(자기 자리는 제외) */
    var refList = [{ pos: "y", b: BR[yBranch] }, { pos: "d", b: BR[dBranch] }];
    [["y", "년"], ["m", "월"], ["d", "일"], ["h", "시"]].forEach(function (pr) {
      var p = pillars[pr[0]];
      if (!p) return;
      var b = BR[p.branch];
      if ((CHEONUL[dayStemName] || []).indexOf(b) >= 0) addHit("천을귀인", pr[1]);
      if (MUNCHANG[dayStemName] === b) addHit("문창귀인", pr[1]);
      if (YANGIN[dayStemName] === b) addHit("양인", pr[1]);
      refList.forEach(function (ref) {
        if (ref.pos === pr[0]) return;
        if (DOHUA[ref.b] === b) addHit("도화", pr[1]);
        if (YEOKMA[ref.b] === b) addHit("역마", pr[1]);
        if (HWAGAE[ref.b] === b) addHit("화개", pr[1]);
      });
    });
    var sab = (dIdx - dIdx % 10) % 12;
    var gongmang = [BR[(sab + 10) % 12], BR[(sab + 11) % 12]];
    var gongmangHit = [];
    [["y", "년"], ["m", "월"], ["d", "일"], ["h", "시"]].forEach(function (pr) {
      var p = pillars[pr[0]];
      if (p && gongmang.indexOf(BR[p.branch]) >= 0) gongmangHit.push(pr[1]);
    });

    /* 십성 분포 — 일간을 뺀 글자와 지지 본기로 셉니다 */
    var tgCount = { bi: 0, sik: 0, jae: 0, gwan: 0, in: 0 };
    var tgName = {};
    [["y", "년"], ["m", "월"], ["d", "일"], ["h", "시"]].forEach(function (pr) {
      var p = pillars[pr[0]];
      if (!p) return;
      if (pr[0] !== "d") {
        var tg = tenGod(dStem, p.stem);
        tgCount[TG_GROUP[tg]]++;
        tgName[TG_GROUP[tg]] = tgName[TG_GROUP[tg]] || tg;
      }
      var tgm = tenGod(dStem, si(p.hidden[0].stem));
      tgCount[TG_GROUP[tgm]]++;
      tgName[TG_GROUP[tgm]] = tgName[TG_GROUP[tgm]] || tgm;
    });
    var tgRank = Object.keys(tgCount).sort(function (a, b) { return tgCount[b] - tgCount[a]; });

    /* 2027 월별(달력 월 기준) */
    var months2027 = buildMonths2027(pillars.d, dStem, elsW, yong, heui, gisin, rel2027);

    return {
      input: {
        name: inp.name || "", gender: inp.gender === "f" ? "f" : "m",
        solar: !!inp.solar, leap: !!inp.leap, y: +inp.y, m: +inp.m, d: +inp.d,
        hourIdx: hasHour ? hi : null
      },
      solar: { y: sy, m: sm, d: sd },
      lunar: solarToLunar(Date.UTC(sy, sm - 1, sd)),
      hourIdx: hasHour ? hi : null,
      yYear: yYear,
      animal: ANIMAL[yBranch],
      pillars: pillars,
      dayStem: dStem, dayBranch: dBranch, dayEl: dayEl,
      dayStemName: dayStemName, dayBranchName: BR[dBranch],
      ilju: STEMS[dStem] + BR[dBranch], iljuHanja: STEM_H[dStem] + BR_H[dBranch],
      tgCount: tgCount, tgRank: tgRank, tgName: tgName,
      elsRaw: elsRaw, elsW: elsW, pct: pct, totalW: totalW,
      support: support, supportRatio: Math.round(ratio * 100),
      strength: strength, yong: yong, heui: heui, gisin: gisin, yongWhy: yongWhy,
      gyeokKey: gyeokKey, gyeokTenGod: gyeokStone,
      shensha: hits, gongmang: gongmang, gongmangHit: gongmangHit,
      forward: forward, startAge: startAge, cycles: cycles,
      ageNow: ageNow, age2027: 2027 - sy, curCycle: curCycle,
      seun2027: { stem: y2027Stem, branch: y2027Branch, gz: STEMS[y2027Stem] + BR[y2027Branch], hanja: STEM_H[y2027Stem] + BR_H[y2027Branch], tenGod: tenGod(dStem, y2027Stem), rel: rel2027, relBranch: rel2027Br },
      months2027: months2027
    };
  }

  function elThatGenerates(el) {
    for (var i = 0; i < EL_ORDER.length; i++) if (GEN[EL_ORDER[i]] === el) return EL_ORDER[i];
    return null;
  }
  function elThatControls(el) {
    for (var i = 0; i < EL_ORDER.length; i++) if (CTRL[EL_ORDER[i]] === el) return EL_ORDER[i];
    return null;
  }

  /* ---------------- 2027년 월별 ---------------- */
  var CAL_BR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0]; /* 1월=축 … 12월=자 */
  var MONTH_WORD = ["정리", "시작", "관계", "이동", "표현", "성과", "점검", "결단", "마무리", "정산", "쉼", "준비"];

  function buildMonths2027(dayPillar, dStem, elsW, yong, heui, gisin, rel2027) {
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var brIdx = CAL_BR[m - 1];
      var gy = m === 1 ? 2026 : 2027;
      var gyStem = ((gy - 4) % 10 + 10) % 10;
      var idx = m === 1 ? 11 : m - 2;             /* 인월=0 */
      var stIdx = ((gyStem % 5) * 2 + 2 + idx) % 10;
      var stemEl = STEM_EL[stIdx], brEl = BR_EL[brIdx];
      var tg = tenGod(dStem, stIdx);
      var score = 62;
      [stemEl, brEl].forEach(function (e) {
        if (e === yong) score += 9;
        else if (e === heui) score += 5;
        else if (e === gisin) score -= 8;
      });
      var rels = branchRel(BR[dayPillar.branch], BR[brIdx]);
      if (rels.indexOf("합") >= 0) score += 4;
      if (rels.indexOf("삼합") >= 0) score += 5;
      if (rels.indexOf("충") >= 0) score -= 7;
      if (rels.indexOf("형") >= 0) score -= 3;
      if (rels.indexOf("파") >= 0) score -= 2;
      if (rels.indexOf("해") >= 0) score -= 3;
      if (["정재", "편재", "정인", "식신"].indexOf(tg) >= 0) score += 4;
      if (["상관", "편관"].indexOf(tg) >= 0) score -= 2;
      if (score > 96) score = 96;
      if (score < 42) score = 42;

      var good = [], care = [];
      var days = new Date(Date.UTC(2027, m, 0)).getUTCDate();
      for (var dd = 1; dd <= days; dd++) {
        var t = Date.UTC(2027, m - 1, dd);
        var di = ganzhiIndex(t);
        var db = BR[di % 12];
        var r = branchRel(BR[dayPillar.branch], db);
        if (r.indexOf("합") >= 0 && good.length < 3) good.push(dd);
        if (r.indexOf("충") >= 0 && care.length < 3) care.push(dd);
      }
      out.push({
        m: m, stem: STEMS[stIdx], branch: BR[brIdx], hanja: STEM_H[stIdx] + BR_H[brIdx],
        stemEl: stemEl, brEl: brEl, tenGod: tg,
        rels: rels, score: score, word: MONTH_WORD[m - 1],
        good: good, care: care, days: days
      });
    }
    return out;
  }

  /* ---------------- 리포트 토큰(주소에 담는 암호 같은 문자열) ---------------- */
  function toB64Url(str) {
    var b64 = btoa(unescape(encodeURIComponent(str)));
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function fromB64Url(s) {
    var b64 = String(s).replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    return decodeURIComponent(escape(atob(b64)));
  }
  function encodeOrder(o) { return "SP1." + toB64Url(JSON.stringify(o)); }
  function decodeOrder(code) {
    if (!code) return null;
    /* 메일·카톡에서 줄이 바뀌거나 띄어쓰기가 끼어도 읽히도록 공백류를 먼저 지운다 */
    var compact = String(code).replace(/[\s\u200b-\u200d\ufeff]+/g, "");
    var m = compact.match(/SP1\.([A-Za-z0-9\-_]+)/);
    if (!m) return null;
    try { return JSON.parse(fromB64Url(m[1])); } catch (e) { return null; }
  }

  /* ---------------- 표시 도우미 ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function dayLimit(year, month, lunar, leap) {
    if (!lunar) return new Date(Date.UTC(year, month, 0)).getUTCDate();
    var info = lunarInfo(year);
    if (!info) return 29;
    var ord = lunarMonthOrder(info), offset = 0;
    for (var i = 0; i < ord.length; i++) {
      var len = (info.bits >> i) & 1 ? 30 : 29;
      if (ord[i].m === month && ord[i].leap === !!leap) return len;
      offset += len;
    }
    return 29;
  }
  function hasLeap(year, month) {
    var info = lunarInfo(year);
    return !!(info && info.leap === month);
  }
  function birthText(sj) {
    var h = sj.hourIdx === null ? "시간 모름" : BR[sj.hourIdx] + "시";
    var base = "양력 " + sj.solar.y + "년 " + sj.solar.m + "월 " + sj.solar.d + "일";
    if (!sj.input.solar) {
      base = "음력 " + sj.input.y + "년 " + sj.input.m + "월 " + sj.input.d + "일" + (sj.input.leap ? "(윤달)" : "") +
        " (양력 " + sj.solar.y + ". " + sj.solar.m + ". " + sj.solar.d + ")";
    }
    return base + " · " + h + " · " + sj.animal + "띠 · " + (sj.input.gender === "f" ? "여성" : "남성");
  }

  return {
    compute: compute, tenGod: tenGod, TG_GROUP: TG_GROUP, TG_HANJA: TG_HANJA,
    branchRel: branchRel, ganzhiIndex: ganzhiIndex, gzName: gzName, gzHanja: gzHanja,
    stageOf: stageOf, encodeOrder: encodeOrder, decodeOrder: decodeOrder, toB64Url: toB64Url, fromB64Url: fromB64Url,
    esc: esc, won: won, pad2: pad2, dayLimit: dayLimit, hasLeap: hasLeap, birthText: birthText,
    termsOf: termsOf, termKst: termKst,
    STEMS: STEMS, STEM_H: STEM_H, STEM_EL: STEM_EL, STEM_YANG: STEM_YANG,
    BR: BR, BR_H: BR_H, BR_EL: BR_EL, ANIMAL: ANIMAL, EL_ORDER: EL_ORDER,
    GEN: GEN, CTRL: CTRL, HIDDEN: HIDDEN, STAGES: STAGES, STAGE_H: STAGE_H
  };
})();
