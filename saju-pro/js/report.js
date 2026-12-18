/* ============================================================
   명리도가 사주 상담소 — 리포트 렌더러
   report.html?d=<주문코드>  또는  report.html?s=1 (샘플)
   ============================================================ */
(function () {
  "use strict";
  var CFG = window.SAJU_PRO_CONFIG;
  var SP = window.SP;
  var C = window.SAJU_PRO_CONTENT;

  var $ = function (id) { return document.getElementById(id); };
  var EL_H = { 목: "木", 화: "火", 토: "土", 금: "金", 수: "水" };
  var EL_KO = { 목: "나무", 화: "불", 토: "흙", 금: "쇠", 수: "물" };
  var HAS = { y: "년", m: "월", d: "일", h: "시" };
  var esc = function (s) { return SP.esc(s); };

  /* 카카오톡 오픈채팅(단톡방) 링크 — 주소는 config.js의 contact.kakaoUrl 한 곳에서만 관리 */
  var KAKAO_LABEL = "카카오톡 오픈채팅(단톡방) 바로가기";
  function kakaoUrl() {
    var u = (CFG.contact && CFG.contact.kakaoUrl) ? String(CFG.contact.kakaoUrl).trim() : "";
    return /^https?:\/\//i.test(u) ? u : "";
  }
  function kakaoLink(cls, label) {
    var u = kakaoUrl();
    if (!u) return "";
    return '<a class="' + (cls || "kakao-link") + '" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(label || KAKAO_LABEL) + "</a>";
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("on"); }, 2400);
  }
  function copyText(text) {
    function done() { toast("복사했어요"); }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("길게 눌러 복사해 주세요"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function won(n) { return SP.won(n) + "원"; }
  function priceOf(p) { return p.price === null || p.price === undefined ? CFG.defaultPrice : p.price; }
  function productByKey(k) {
    for (var i = 0; i < CFG.products.length; i++) if (CFG.products[i].key === k) return CFG.products[i];
    return CFG.products[0];
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  /* ---------------- 샘플 ---------------- */
  var SAMPLE = {
    v: 1, n: "김하윤", g: "f", cal: "solar", leap: false,
    y: 1991, m: 3, d: 8, h: 3, p: "life",
    c: "올해 이직을 해도 될지, 그리고 결혼 시기가 궁금합니다.",
    e: "sample@example.com", k: "", o: "SP-SAMPLE-0001", t: Date.now(), sample: true
  };

  /* ---------------- 챕터 도우미 ---------------- */
  var CH = [];
  function chapter(num, title, sub, lead, body) {
    var id = "c" + num;
    CH.push({ id: id, num: num, title: title, sub: sub, lead: lead });
    return '<section class="chapter pad" id="' + id + '">' +
      '<div class="chapter__head"><div class="chapter__no"><b>' + num + "</b>章</div>" +
      '<div class="chapter__tt"><h2>' + title + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + "</div></div>" +
      (lead ? '<p class="chapter__lead">' + lead + "</p>" : "") + body + "</section>";
  }
  function box(title, icon, body, cls) {
    return '<div class="box ' + (cls || "") + '">' + (title ? '<div class="box__t"><span aria-hidden="true">' + (icon || "") + "</span>" + title + "</div>" : "") + body + "</div>";
  }
  function prose(list) {
    return '<div class="prose">' + list.filter(Boolean).map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>";
  }

  /* ---------------- 표지 · 목차 ---------------- */
  function renderCover(o, sj) {
    var p = productByKey(o.p);
    var who = sj.input.name ? esc(sj.input.name) + "님" : "고객님";
    $("coverTitle").innerHTML = who + "의<br>사주 리포트";
    $("coverWho").innerHTML = "<b>" + who + "</b> · " + (sj.input.gender === "f" ? "여성" : "남성") +
      "<br>" + esc(SP.birthText(sj)).replace(" · 여성", "").replace(" · 남성", "");
    $("coverMeta").innerHTML =
      "<span>상품 <b>" + esc(p.name) + "</b></span>" +
      "<span>사주 <b>" + sj.iljuHanja + " (" + sj.ilju + "일주)</b></span>" +
      "<span>발행 <b>" + today() + "</b></span>" +
      (o.o && !o.sample ? "<span>주문번호 <b>" + esc(o.o) + "</b></span>" : "");
    $("coverPill").textContent = o.sample ? "샘플 리포트 · 가상 인물" : "결제 확인 후 발급된 개인 리포트";
    $("coverDate").textContent = today();
    $("coverKick").textContent = CFG.brand.name + " · " + CFG.brand.tagline;

    $("barSeal").textContent = CFG.brand.name.slice(0, 2);
    $("barName").textContent = CFG.brand.name + " 정밀 리포트";
    $("coverBrand").textContent = CFG.brand.name + " · 사주명리 상담소";
    $("footName").textContent = CFG.brand.name + " · 사주명리 상담소";
    var bits = [];
    if (CFG.contact.email) bits.push(esc("문의 " + CFG.contact.email));
    if (CFG.contact.kakaoId) bits.push(esc("카톡 " + CFG.contact.kakaoId));
    if (CFG.contact.hours) bits.push(esc(CFG.contact.hours));
    var kk = kakaoLink("kakao-link", KAKAO_LABEL);
    $("footContact").innerHTML = bits.join(" · ") + (kk ? (bits.length ? "<br>" : "") + kk : "");
    document.title = who + " 사주 리포트 | " + CFG.brand.name + " 사주 상담소";
  }

  function renderToc() {
    $("tocList").innerHTML = CH.map(function (c) {
      return '<li><a href="#' + c.id + '"><b>' + c.num + "</b><span>" + c.title + "</span><i>" + (c.sub || "") + "</i></a></li>";
    }).join("");
  }

  /* ---------------- 계산 도우미 ---------------- */
  function ssOf(sj, pos) {
    var out = [];
    Object.keys(sj.shensha).forEach(function (k) {
      if (sj.shensha[k].indexOf(pos) >= 0) out.push(k);
    });
    if (sj.gongmangHit.indexOf(pos) >= 0) out.push("공망");
    return out;
  }
  function goodMonths(sj, n) {
    return sj.months2027.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, n || 3)
      .sort(function (a, b) { return a.m - b.m; });
  }
  function careMonths(sj, n) {
    return sj.months2027.slice().sort(function (a, b) { return a.score - b.score; }).slice(0, n || 2)
      .sort(function (a, b) { return a.m - b.m; });
  }
  function monthTxt(list) { return list.map(function (m) { return m.m + "월"; }).join(" · "); }
  function elBars(obj, isPct) {
    var max = 1;
    SP.EL_ORDER.forEach(function (e) { if (obj[e] > max) max = obj[e]; });
    return '<div class="elbars">' + SP.EL_ORDER.map(function (e) {
      var v = obj[e];
      var w = Math.round(v / max * 100);
      return '<div class="elbar"><span class="elbar__nm el-' + e + '">' + EL_H[e] + "<small>" + EL_KO[e] + "</small></span>" +
        '<span class="elbar__track"><i class="elbar__fill b-' + e + '" style="width:' + (v ? Math.max(w, 6) : 0) + '%"></i></span>' +
        '<span class="elbar__pct">' + (isPct ? v + "%" : v + "개") + "</span></div>";
    }).join("") + "</div>";
  }
  function ssName(k) { return C.shensha[k] ? C.shensha[k].hanja + " " + k : k; }

  /* ---------------- 1장 ---------------- */
  function ch1(o, sj) {
    var nm = sj.input.name ? esc(sj.input.name) + "님" : "고객님";
    var facts =
      '<div class="elgrid">' +
      '<div class="elcard"><b class="el-' + sj.dayEl + '">' + sj.dayStemName + "(" + C.dayStem[sj.dayStemName].hanja + ")</b><span>일간 · " + EL_KO[sj.dayEl] + "</span></div>" +
      '<div class="elcard"><b>' + sj.strength + "</b><span>나를 돕는 기운 " + sj.supportRatio + "%</span></div>" +
      '<div class="elcard"><b>' + C.gyeok[sj.gyeokKey].name.replace(/\(.*\)/, "") + "</b><span>격국 · " + sj.gyeokTenGod + "</span></div>" +
      "</div>";
    var body =
      box("세 줄 요약", "要", '<ol class="sum3">' + C.summary3(sj).map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ol>") +
      box("기본 정보", "籍", '<div class="prose"><p>' + esc(SP.birthText(sj)) + "</p>" +
        "<p>사주 <b>" + sj.pillars.y.hanja + " " + sj.pillars.m.hanja + " " + sj.pillars.d.hanja + (sj.pillars.h ? " " + sj.pillars.h.hanja : " (시주 없음)") + "</b> · " + sj.ilju + "일주" +
        " · 대운 " + (sj.forward ? "순행" : "역행") + "(" + sj.startAge + "세 시작) · 지금 " + sj.ageNow + "세 " + sj.curCycle.gz + " 대운</p></div>") + facts;
    var lead = nm + "의 여덟 글자는 <b>" + sj.iljuHanja + "</b>입니다. " + C.dayStem[sj.dayStemName].one + "의 기운을 타고났고, 지금은 <b>" + sj.curCycle.gz + " 대운</b>(" + sj.curCycle.tenGod + ")의 10년을 지나고 있습니다.";
    return chapter(1, "한눈에 보는 내 사주", "여덟 글자와 세 줄 요약", lead, body);
  }

  /* ---------------- 2장 : 원국 ---------------- */
  function ch2(o, sj) {
    var P = sj.pillars;
    var order = ["y", "m", "d", "h"];
    function cellRow(fn) {
      return "<tr>" + order.map(function (k) {
        var p = P[k];
        if (!p) return '<td><span class="none">—</span></td>';
        return "<td>" + fn(p, k) + "</td>";
      }).join("") + "</tr>";
    }
    var rowStem = cellRow(function (p) {
      return '<div class="gz"><span class="el-' + p.stemEl + '">' + SP.STEM_H[p.stem] + "</span></div>" +
        '<div class="ko"><span class="el-' + p.stemEl + '">' + SP.STEMS[p.stem] + "</span> · " + EL_KO[p.stemEl] + "</div>";
    });
    var rowBranch = cellRow(function (p) {
      return '<div class="gz"><span class="el-' + p.brEl + '">' + SP.BR_H[p.branch] + "</span></div>" +
        '<div class="ko"><span class="el-' + p.brEl + '">' + SP.BR[p.branch] + "</span> · " + EL_KO[p.brEl] + "</div>";
    });
    var rowHidden = cellRow(function (p) {
      return '<div class="hid">' + p.hidden.map(function (h) {
        return '<span class="el-' + h.el + '">' + SPR(h.stem) + "</span><i> " + h.pct + "%</i>";
      }).join("<br>") + "</div>";
    });
    function SPR(stemKo) {
      var i = SP.STEMS.indexOf(stemKo);
      return SP.STEM_H[i] + "(" + stemKo + ")";
    }
    var rowTg = cellRow(function (p, k) {
      var t = k === "d" ? "일간" : p.tenGod;
      var m = p.tenGodMain;
      return '<div class="tg">' + t + "</div>" + (m !== t ? '<div class="ss">' + m + "(지지)</div>" : "") +
        (k === "d" ? '<div class="me">나</div>' : "");
    });
    var rowStage = cellRow(function (p) { return '<div class="stage">' + p.stage.key + '<br><span style="font-size:11px;color:#7C8A80">' + C.stage12[p.stage.key].kw + "</span></div>"; });
    var rowSs = cellRow(function (p, k) {
      var list = ssOf(sj, HAS[k]);
      return list.length ? '<div class="ss">' + list.join("<br>") + "</div>" : '<span class="none">—</span>';
    });

    var table2 = '<div class="won"><table><thead><tr><th>구분</th>' +
      order.map(function (k) { return "<th>" + HAS[k] + "주</th>"; }).join("") + "</tr></thead><tbody>" +
      "<tr><th>천간</th>" + rowStem.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "<tr><th>지지</th>" + rowBranch.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "<tr><th>지장간</th>" + rowHidden.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "<tr><th>십성</th>" + rowTg.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "<tr><th>12운성</th>" + rowStage.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "<tr><th>신살</th>" + rowSs.match(/<td>[\s\S]*?<\/td>/g).join("") + "</tr>" +
      "</tbody></table></div>";

    var legend = '<div class="legend">' +
      "<span>지장간 = 지지 안에 숨은 천간과 비중</span>" +
      "<span>십성 = 일간과의 관계(비견·식상·재성·관성·인성)</span>" +
      "<span>12운성 = 그 자리의 기운 세기</span>" +
      "<span>신살 = 특별한 기운의 표시</span></div>";

    var body = box("사주 원국표 (四柱 原局)", "局", table2 + legend) +
      box("원국을 읽는 법", "讀", prose([
        "천간은 <b>겉으로 드러나는 성향</b>, 지지는 <b>속에 깔린 바탕과 생활의 자리</b>입니다. 일간(日干)이 ‘나’이고, 일지(日支)는 배우자와 가정의 자리입니다.",
        "지장간은 지지 속에 숨은 기운입니다. 겉으로는 보이지 않지만 결정적인 순간에 드러나므로, 비중이 큰 글자부터 읽습니다.",
        "십성은 일간과 다른 글자의 관계를 말합니다. 같은 기운이 <b>비견·겁재</b>, 내가 낳는 기운이 <b>식신·상관</b>, 내가 다스리는 기운이 <b>재성</b>, 나를 다스리는 기운이 <b>관성</b>, 나를 낳아 주는 기운이 <b>인성</b>입니다.",
        "12운성은 그 자리에 기운이 얼마나 실려 있는지를 봅니다. <b>장생·관대·임관·제왕</b>은 기운이 서는 자리, <b>쇠·병·사·묘</b>는 기운이 가라앉는 자리입니다. 여기서 사(死)·묘(墓)는 목숨이 아니라 <b>기운의 흐름</b>을 말하는 이름이니, 글자에 놀라지 않으셔도 됩니다.",
        sj.pillars.h ? "네 기둥이 모두 있어 원국이 온전합니다. 시주는 말년과 자녀, 그리고 숨은 야심을 봅니다." : "태어난 시간을 몰라 시주를 빼고 여섯 글자로 보았습니다. 시주가 빠진 만큼 자녀·말년에 관한 부분은 넓게 읽어 주세요."
      ]));
    return chapter(2, "사주 원국표", "여덟 글자와 그 속의 기운", "원국은 이 사람의 뼈대입니다. 겉으로 보이는 글자보다 <b>그 속에 숨은 지장간</b>과 <b>십성의 배치</b>가 실제 삶을 더 많이 설명합니다.", body);
  }

  /* ---------------- 3장 : 오행 ---------------- */
  function ch3(o, sj) {
    var maxEl = SP.EL_ORDER.reduce(function (a, b) { return sj.pct[b] > sj.pct[a] ? b : a; }, SP.EL_ORDER[0]);
    var minEl = SP.EL_ORDER.reduce(function (a, b) { return sj.pct[b] < sj.pct[a] ? b : a; }, SP.EL_ORDER[0]);
    var body =
      box("겉으로 보이는 오행 (여덟 글자)", "五", elBars(sj.elsRaw, false) +
        '<p class="prose" style="margin-top:12px;font-size:14.5px;color:#6F6A5E">글자 수만 센 거친 분포입니다. 아래의 <b>지장간까지 반영한 비율</b>이 실제 기운에 더 가깝습니다.</p>') +
      box("지장간까지 반영한 오행 비율", "藏", elBars(sj.pct, true) +
        '<p class="prose" style="margin-top:12px">가장 강한 기운은 <b>' + EL_KO[maxEl] + "(" + sj.pct[maxEl] + "%)</b>, 가장 약한 기운은 <b>" + EL_KO[minEl] + "(" + sj.pct[minEl] + "%)</b>입니다. " +
        (sj.pct[maxEl] - sj.pct[minEl] >= 25 ? "한쪽으로 크게 치우쳐 있어, 그 기운을 다스리는 생활이 중요합니다." : "비교적 고르게 퍼져 있어 극단으로 흐르는 일은 적습니다.") + "</p>") +
      box("신강 · 신약 진단", "强", prose([
        "나를 돕는 기운(일간과 인성)이 전체에서 <b>" + sj.supportRatio + "%</b>입니다. 이것을 기준으로 <b>" + sj.strength + "</b>" + (sj.strength === "중화" ? "로" : "으로") + " 봅니다. " +
        (sj.strength === "신강" ? "기운이 넘치는 편이라, 그 힘을 밖으로 펼치고 다스릴 때 균형이 잡힙니다. 혼자 밀어붙이면 주변이 지칩니다." :
          sj.strength === "신약" ? "기운이 여린 편이라, 나를 채워 주는 사람과 환경이 큰 힘이 됩니다. 무리한 확장보다 기반을 다지는 쪽이 맞습니다." :
            "기운이 균형을 이룬 편입니다. 어느 한쪽으로 치우치지 않아, 상황에 따라 유연하게 움직일 수 있습니다."),
        sj.yongWhy
      ])) +
      box("용신 · 희신 · 기신", "用",
        '<div class="elgrid">' +
        '<div class="elcard"><b class="el-' + sj.yong + '">' + EL_H[sj.yong] + " " + EL_KO[sj.yong] + "</b><span>용신 · 가장 필요한 기운</span></div>" +
        '<div class="elcard"><b class="el-' + sj.heui + '">' + EL_H[sj.heui] + " " + EL_KO[sj.heui] + "</b><span>희신 · 용신을 돕는 기운</span></div>" +
        '<div class="elcard"><b class="el-' + sj.gisin + '">' + EL_H[sj.gisin] + " " + EL_KO[sj.gisin] + "</b><span>기신 · 지나치면 해로운 기운</span></div>" +
        "</div>" +
        '<div class="prose" style="margin-top:12px"><p>용신은 사주가 가장 필요로 하는 기운입니다. 이것을 생활 속에서 채우면 판단이 편안해지고 일이 덜 막힙니다. 반대로 기신이 지나친 때는 무리한 결정을 피하는 것이 좋습니다.</p></div>');
    return chapter(3, "오행의 균형", "무엇이 넘치고 무엇이 비었는가", "사주는 다섯 기운의 배합입니다. 넘치는 기운은 다스리고, 빈 기운은 채우는 것이 명리의 기본 처방입니다.", body);
  }

  /* ---------------- 4장 : 기질 ---------------- */
  function ch4(o, sj) {
    var ds = C.dayStem[sj.dayStemName];
    var j60 = C.judge60[sj.ilju];
    var tgList = sj.tgRank.filter(function (g) { return sj.tgCount[g] > 0; });

    var tgHtml = tgList.map(function (g, i) {
      var name = sj.tgName[g] || g;
      var t = C.tenGod[name];
      var cnt = sj.tgCount[g];
      if (i < 2) {
        return '<div style="margin-top:' + (i ? "16px" : "0") + '"><div class="box__t" style="font-size:16px;margin-bottom:6px"><span aria-hidden="true">' + t.hanja + "</span>" + name + " " + cnt + "개 · " + t.kw + "</div>" +
          prose([t.nature, t.money, t.work, t.warn]) + "</div>";
      }
      return '<p class="prose" style="margin-top:10px"><b>' + name + " " + cnt + "개</b> — " + t.kw + ". " + t.nature + "</p>";
    }).join("");

    var ssKeys = Object.keys(sj.shensha);
    var gmHtml = sj.gongmangHit.length
      ? '<div style="margin-top:14px"><div class="box__t" style="font-size:16px;margin-bottom:4px"><span aria-hidden="true">空</span>공망(空亡) · ' + sj.gongmangHit.join("·") + '주 <span style="font-size:12.5px;color:#8A6526;font-weight:800">' + sj.gongmang.join("·") + "</span></div>" +
        prose([C.shensha.공망.body, "<b>활용법</b> — " + C.shensha.공망.advice]) + "</div>"
      : "";
    var ssHtml = (ssKeys.length ? ssKeys.map(function (k) {
      var s = C.shensha[k];
      return '<div style="margin-top:14px"><div class="box__t" style="font-size:16px;margin-bottom:4px"><span aria-hidden="true">' + s.hanja + "</span>" + k + " · " + s.kw + ' <span style="font-size:12.5px;color:#8A6526;font-weight:800">' + sj.shensha[k].join("·") + "주</span></div>" +
        prose([s.body, "<b>활용법</b> — " + s.advice]) + "</div>";
    }).join("") : prose(["이 사주에는 도화·역마·화개·천을귀인 같은 길성·흉성 신살이 두드러지지 않습니다. 신살은 강조점일 뿐이니, 십성과 오행의 흐름으로 읽으시면 됩니다."])) + gmHtml;

    var body =
      box("일간 " + sj.dayStemName + "(" + ds.hanja + ") — " + ds.image, "干",
        prose([ds.nature, "<b>강점</b> — " + ds.strength, "<b>주의할 점</b> — " + ds.caution])) +
      box("일주론 — " + sj.ilju + "일주 · " + j60.title, "柱",
        prose([j60.body, "<b>키워드</b> — " + j60.kw]) +
        '<p class="prose" style="margin-top:10px"><b>일지 ' + sj.dayBranchName + "(" + SP.BR_H[sj.dayBranch] + ") — 배우자·가정의 자리</b><br>" + C.dayBranch[sj.dayBranchName] + "</p>") +
      box("격국 — " + C.gyeok[sj.gyeokKey].name, "格", prose([C.gyeok[sj.gyeokKey].body])) +
      box("십성의 분포 — 어떤 힘이 가장 센가", "星", tgHtml) +
      box("신살 — 타고난 표식", "煞", ssHtml);
    return chapter(4, "타고난 기질과 인생 총평", "이 사람은 어떤 재질로 만들어졌는가", C.dayStem[sj.dayStemName].one + "의 기운, 그리고 " + j60.title + ". 두 가지를 겹쳐 읽으면 이 사람의 결이 보입니다.", body);
  }

  /* ---------------- 5장 : 상품별 심층 ---------------- */
  function ch5(o, sj) {
    var p = productByKey(o.p);
    var conf = C.product[p.key] || C.product.life;
    var html = conf.sections.map(function (s, i) {
      var paras = s.p(sj);
      return box(s.t, ["一", "二", "三", "四", "五", "六", "七"][i] || "·",
        '<p class="prose" style="font-size:13.5px;color:#6F6A5E;margin-bottom:10px">' + s.sub + "</p>" + prose(paras));
    }).join("");

    /* 고민 맞춤 */
    var concern = (o.c || "").trim();
    var topics = [];
    if (concern) {
      C.concern.rules.forEach(function (r) { if (r.re.test(concern) && topics.indexOf(r.topic) < 0) topics.push(r.topic); });
    }
    var advice;
    if (topics.length) {
      advice = topics.slice(0, 2).map(function (t) {
        var fn = C.concern.advice[t] || C.concern.general;
        return '<div style="margin-top:' + (t === topics[0] ? "0" : "18px") + '"><div class="box__t" style="font-size:16px;margin-bottom:6px"><span aria-hidden="true">問</span>' + t + " 고민에 대한 답</div>" + prose(fn(sj)) + "</div>";
      }).join("");
    } else {
      advice = prose(C.concern.general(sj));
    }
    var concernBox = box("적어 주신 고민에 맞춘 조언", "問",
      (concern ? '<p class="prose" style="background:#FBF7EC;border-radius:10px;padding:12px 14px;font-size:15px;margin-bottom:12px">“' + esc(concern) + "”</p>" : "") + advice);

    return chapter(5, p.name + " — 심층 풀이", "이 상품에서 가장 깊게 본 부분", p.desc, html + concernBox);
  }

  /* ---------------- 6장 : 대운 ---------------- */
  function ch6(o, sj) {
    var rows = sj.cycles.map(function (c) {
      var now = c === sj.curCycle;
      return "<tr" + (now ? ' class="now"' : "") + ">" +
        '<td class="age">' + c.ageFrom + "~" + c.ageTo + "세<br>" + c.yearFrom + "~" + c.yearTo + "</td>" +
        '<td class="gz"><span class="el-' + c.el + '">' + c.hanja + "</span>" + (now ? '<span class="badge">지금</span>' : "") + "</td>" +
        '<td class="tg">' + c.tenGod + "</td>" +
        '<td class="stg">' + c.stage + "</td>" +
        "</tr>";
    }).join("");
    var table = '<div class="dw"><table><thead><tr><th>나이 · 연도</th><th>대운</th><th>십성</th><th>12운성</th></tr></thead><tbody>' + rows + "</tbody></table></div>";

    var nx = null;
    for (var i = 0; i < sj.cycles.length; i++) if (sj.cycles[i].ageFrom > sj.ageNow) { nx = sj.cycles[i]; break; }

    var body = box("10년 대운 흐름표", "運", table + '<div class="legend"><span>대운은 10년마다 바뀌는 큰 판</span><span>십성 = 그 10년의 주제</span><span>12운성 = 기운의 세기</span></div>') +
      box("지금의 대운 — " + sj.curCycle.gz + " (" + sj.curCycle.ageFrom + "~" + sj.curCycle.ageTo + "세)", "今",
        prose([
          "지금 " + (sj.input.name ? esc(sj.input.name) + "님" : "고객님") + "은 <b>" + sj.curCycle.tenGod + "</b>의 기운이 10년의 주제인 시기를 지나고 있습니다. " + C.tenGod[sj.curCycle.tenGod].nature,
          C.stage12[sj.curCycle.stage].body,
          "이 대운에서 힘을 내야 할 일 — " + C.tenGod[sj.curCycle.tenGod].work,
          "이 대운에서 조심할 일 — " + C.tenGod[sj.curCycle.tenGod].warn
        ])) +
      (nx ? box("다음 대운 — " + nx.gz + " (" + nx.ageFrom + "~" + nx.ageTo + "세)", "次",
        prose([
          nx.yearFrom + "년부터 시작하는 <b>" + nx.tenGod + "</b>의 10년입니다. " + C.tenGod[nx.tenGod].nature,
          "그 전에 지금 해 두어야 할 일은 ‘" + C.tenGod[sj.curCycle.tenGod].kw + "’의 결을 정리하는 것입니다. " + C.tenGod[nx.tenGod].work
        ])) : "") +
      box("앞으로의 큰 흐름을 쓰는 법", "策", prose([
        sj.cycles.filter(function (c) { return c.ageFrom > sj.ageNow; }).slice(0, 3).map(function (c) {
          return c.ageFrom + "~" + c.ageTo + "세 " + c.gz + "(" + c.tenGod + ")";
        }).join(" → ") || "앞으로의 대운은 이미 흐름이 정해져 있습니다.",
        "대운은 바꿀 수 없지만, 그 안에서 무엇을 준비하느냐는 달라집니다. 좋은 대운이 오기 전에 <b>몸과 사람과 돈</b>을 정리해 두면 같은 운도 두 배로 쓰게 됩니다.",
        "특히 " + EL_KO[sj.yong] + " 기운을 채우는 생활을 10년의 습관으로 두세요. " + C.luckEl[sj.yong].action
      ]));
    return chapter(6, "10년 대운의 흐름", "인생의 판이 바뀌는 시기", "사람의 운은 10년마다 큰 판이 바뀝니다. 지금 어느 판에 서 있는지 알면, 지금 무엇을 준비해야 하는지도 보입니다.", body);
  }

  /* ---------------- 7장 : 1~12월 월별 ---------------- */
  function ch7(o, sj) {
    var top = goodMonths(sj, 3), care = careMonths(sj, 2);
    var topIds = top.map(function (m) { return m.m; });
    var careIds = care.map(function (m) { return m.m; });

    var cards = sj.months2027.map(function (m) {
      var cls = topIds.indexOf(m.m) >= 0 ? " is-top" : (careIds.indexOf(m.m) >= 0 ? " is-care" : "");
      var god = C.monthByGod[m.tenGod] || { title: m.tenGod, body: "" };
      return '<div class="mcard' + cls + '">' +
        '<div class="mcard__head"><span class="mcard__m">' + m.m + "월</span>" +
        '<span class="mcard__gz">' + m.stem + m.branch + "월 · " + m.tenGod + "</span>" +
        '<span class="mcard__score">' + m.score + "점</span></div>" +
        '<div class="mcard__bar"><i style="width:' + m.score + '%"></i></div>' +
        '<div class="mcard__kw">' + m.word + " · " + god.title + "</div>" +
        '<div class="mcard__body">' + god.body + "</div>" +
        '<div class="mcard__days">' +
        (m.good.length ? '<span class="good">좋은 날 ' + m.good.join(" · ") + "일</span>" : "") +
        (m.care.length ? '<span class="care">조심 ' + m.care.join(" · ") + "일</span>" : "") +
        "</div></div>";
    }).join("");

    var body = box("다가오는 한 해는 어떤 해인가", "歲", prose([
      "다가오는 한 해는 <b>정미년(丁未年)</b>. 천간 정(丁)은 따뜻한 불, 지지 미(未)는 마른 흙입니다. " + (sj.input.name ? esc(sj.input.name) + "님" : "고객님") + "의 일간 " + sj.dayStemName + "(" + C.dayStem[sj.dayStemName].hanja + ")에게 이 해의 천간은 <b>" + sj.seun2027.tenGod + "</b>입니다.",
      C.tenGod[sj.seun2027.tenGod].nature,
      "한 해의 기운은 <b>" + C.monthByGod[sj.seun2027.tenGod].title.replace(/달$/, "해") + "</b>입니다. " + C.monthByGod[sj.seun2027.tenGod].body.replace(/달입니다/g, "흐름입니다") + " 아래 12달을 보면 어느 달에 밀고 어느 달에 쉬어야 하는지 분명해집니다."
    ])) +
      box("1월 ~ 12월 상세 운세", "曆", '<div class="months">' + cards + "</div>" +
        '<div class="months__legend"><span>점수는 내 사주와 그 달의 기운을 견준 상대값입니다</span><span>좋은 날 = 내 일지와 합이 되는 날</span><span>조심 = 부딪히는 날</span></div>') +
      box("한 해 사용법", "策", prose([
        "가장 좋은 달은 <b>" + monthTxt(top) + "</b>, 조심할 달은 <b>" + monthTxt(care) + "</b>입니다. 계약·이사·면접·큰 지출은 점수가 높은 달에, 정리와 점검은 낮은 달에 두세요.",
        "한 해의 세운은 " + sj.seun2027.tenGod + "입니다. " + C.tenGod[sj.seun2027.tenGod].money,
        "달의 길일·주의일은 내 일지와 그날 일진의 합·충을 기준으로 골랐습니다. 결혼·이사처럼 큰일은 상담소에 한 번 더 확인하시길 권합니다."
      ]));
    return chapter(7, "1~12월 월별 흐름", "달마다 무엇이 열리고 닫히는가", "한 해의 흐름은 12개의 달로 이루어집니다. 좋은 달에 밀고, 조심할 달에 쉬는 것만으로 한 해가 달라집니다.", body);
  }

  /* ---------------- 8장 : 개운 ---------------- */
  function ch8(o, sj) {
    var L = C.luckEl[sj.yong];
    var H = C.luckEl[sj.heui];
    var items = [
      ["행운의 색", '<span class="swatch" style="background:' + L.hex + '"></span>' + L.color + "<small>보조 색 — " + H.color + "</small>"],
      ["행운의 숫자", L.num + "<small>보조 — " + H.num + "</small>"],
      ["길한 방위", L.dir + "<small>보조 — " + H.dir + "</small>"],
      ["좋은 장소", L.place],
      ["추천 음식", L.food],
      ["매일의 습관", L.habit],
      ["인간관계", L.relation],
      ["몸 돌보기", L.health]
    ];
    var grid = '<div class="luckgrid">' + items.map(function (it) {
      return '<dl class="luckitem"><dt>' + it[0] + "</dt><dd>" + it[1] + "</dd></dl>";
    }).join("") + "</div>";

    var body = box("나에게 맞는 개운(開運) 처방", "開", grid) +
      box("왜 " + EL_KO[sj.yong] + " 기운인가", "由", prose([
        sj.yongWhy,
        "기신인 <b>" + EL_KO[sj.gisin] + "</b> 기운이 " + sj.pct[sj.gisin] + "%로 " + (sj.pct[sj.gisin] > 25 ? "강한 편입니다. 이 기운이 넘치는 때(계절·사람·상황)에는 결정을 미루고 몸을 먼저 살피세요." : "과하지 않습니다. 다만 기분이 오를 때 이 기운이 앞서므로, 그 순간의 지출과 말을 조심하세요."),
        "개운은 거창한 것이 아닙니다. <b>매일 반복하는 작은 선택</b>이 10년의 운을 바꿉니다. " + L.action
      ])) +
      box("한 달 개운 루틴", "行", prose([
        "<b>아침</b> — " + L.habit + ". 창문을 열고 5분 바깥 공기를 쐬세요.",
        "<b>낮</b> — " + L.place + "에서 15분 걷기. 걷는 동안 오늘 결정할 일 하나를 정하세요.",
        "<b>저녁</b> — " + L.food + " 쪽으로 한 끼를 가볍게. 잠들기 전 오늘 고마웠던 일 한 가지를 적으세요.",
        "<b>한 달에 한 번</b> — " + L.relation + "을 만들고, 미뤄 둔 결정 하나를 끝내세요."
      ]));
    return chapter(8, "맞춤 개운 처방전", "부족한 기운을 채우는 생활", "운은 크게 바뀌지 않지만, 매일의 작은 선택이 쌓여 10년을 바꿉니다. 이 사주에 맞는 처방을 생활에 옮겨 보세요.", body);
  }

  /* ---------------- 9장 : 편지 ---------------- */
  function ch9(o, sj) {
    var letter = '<div class="letter">' + C.letter(sj).map(function (p) { return "<p>" + p + "</p>"; }).join("") + "</div>";
    var hasKakao = !!kakaoUrl();
    var askVia = hasKakao ? "카카오톡 오픈채팅(단톡방)이나 상담소 메일" : (CFG.contact.kakaoId ? "카톡 " + CFG.contact.kakaoId : "상담소 연락처");
    var askLink = hasKakao ? '<p class="ask-kakao">' + kakaoLink("kakao-link", KAKAO_LABEL) + "</p>" : "";
    var body = letter + box("다시 상담하실 때", "問", prose([
      "리포트를 읽다가 “이 부분은 내 이야기가 아닌데” 싶은 문장이 있다면, 그 부분을 알려 주세요. 같은 사주라도 사는 환경과 나이에 따라 읽는 각도가 달라집니다. " + askVia + "로 문의하시면 더 깊이 봐 드립니다.",
      "이 리포트는 결제하신 상품(" + productByKey(o.p).name + ") 기준으로 작성되었습니다. 다른 주제(재회·재물·신년)가 궁금하시면 같은 사주 정보로 이어서 볼 수 있습니다.",
      "건강·재산에 관한 결정은 이 리포트만으로 하지 마시고, 전문가와 상의하세요."
    ]) + askLink);
    return chapter(9, "마지막 편지", "사주는 정해진 운명이 아닙니다", "", body);
  }

  /* ---------------- 실행 ---------------- */
  function render(o, sj) {
    $("locked").hidden = true;
    $("sheet").style.display = "";
    renderCover(o, sj);
    var html = [ch1(o, sj), ch2(o, sj), ch3(o, sj), ch4(o, sj), ch5(o, sj), ch6(o, sj), ch7(o, sj), ch8(o, sj), ch9(o, sj)].join("");
    $("reportBody").innerHTML = html;
    renderToc();
    if (o.sample) {
      var s = document.createElement("div");
      s.className = "no-print";
      s.style.cssText = "margin:0;padding:10px 18px;background:#FFF4D9;color:#7A6432;font-size:13.5px;font-weight:700;text-align:center";
      s.textContent = "이 리포트는 화면 확인용 샘플입니다. 실제 고객 리포트에는 고객의 사주 정보가 들어갑니다.";
      $("sheet").insertBefore(s, $("cover"));
    }
  }

  function showLocked() {
    $("sheet").style.display = "none";
    $("locked").hidden = false;
  }

  function bind() {
    $("printBtn").addEventListener("click", function () {
      toast("인쇄 창에서 ‘PDF로 저장’을 고르세요");
      setTimeout(function () { window.print(); }, 420);
    });
    $("tocBtn").addEventListener("click", function () {
      $("toc").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("shareBtn").addEventListener("click", function () {
      var base = location.origin + location.pathname.replace(/report\.html$/, "");
      copyText(base);
    });
  }

  function boot() {
    bind();
    var q = new URLSearchParams(location.search);
    var o;
    if (q.get("s") === "1") o = SAMPLE;
    else o = SP.decodeOrder(q.get("d"));
    if (!o) { showLocked(); return; }
    var sj;
    try {
      sj = SP.compute({
        name: o.n || "", solar: o.cal !== "lunar", leap: !!o.leap,
        y: +o.y, m: +o.m, d: +o.d,
        hourIdx: (o.h === null || o.h === undefined) ? null : +o.h,
        gender: o.g === "f" ? "f" : "m"
      });
    } catch (e) {
      showLocked();
      return;
    }
    try {
      render(o, sj);
    } catch (e) {
      window.__SP_ERR = e;
      if (window.console && console.error) console.error(e);
      var pre = document.createElement("pre");
      pre.id = "spErr";
      pre.style.cssText = "margin:18px auto;max-width:560px;padding:16px;background:#FFF3F0;border:2px solid #EBD0C8;border-radius:12px;font-size:13px;white-space:pre-wrap;color:#A83A2C;line-height:1.6";
      pre.textContent = "리포트를 만드는 중 문제가 생겼습니다.\n" + e.message + "\n\n고객님께는 상담소로 알려 주시면 바로 다시 보내 드립니다.";
      document.body.appendChild(pre);
    }
  }

  boot();
})();
