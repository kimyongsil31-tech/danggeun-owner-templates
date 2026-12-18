/* ============================================================
   명리도가 사주 상담소 — 대표 페이지 동작
   ============================================================ */
(function () {
  "use strict";
  var CFG = window.SAJU_PRO_CONFIG;
  var SP = window.SP;
  var C = window.SAJU_PRO_CONTENT;

  var $ = function (id) { return document.getElementById(id); };
  var EL_H = { 목: "木", 화: "火", 토: "土", 금: "金", 수: "水" };
  var EL_KO = { 목: "나무", 화: "불", 토: "흙", 금: "쇠", 수: "물" };
  var state = { sj: null, product: null, order: null };

  /* ---------------- 공통 ---------------- */
  function won(n) { return SP.won(n) + "원"; }
  function priceOf(p) { return p.price === null || p.price === undefined ? CFG.defaultPrice : p.price; }
  function productByKey(k) {
    for (var i = 0; i < CFG.products.length; i++) if (CFG.products[i].key === k) return CFG.products[i];
    return CFG.products[0];
  }
  /* 카카오톡 오픈채팅(단톡방) 링크 — 주소는 config.js의 contact.kakaoUrl 한 곳에서만 관리 */
  var KAKAO_LABEL = "카카오톡 오픈채팅(단톡방) 바로가기";
  function kakaoUrl() {
    var u = (CFG.contact && CFG.contact.kakaoUrl) ? String(CFG.contact.kakaoUrl).trim() : "";
    return /^https?:\/\//i.test(u) ? u : "";
  }
  function kakaoLink(cls, label) {
    var u = kakaoUrl();
    if (!u) return "";
    return '<a class="' + (cls || "kakao-link") + '" href="' + SP.esc(u) + '" target="_blank" rel="noopener">' + SP.esc(label || KAKAO_LABEL) + "</a>";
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
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("복사가 안 되면 길게 눌러 복사해 주세요"); }
      document.body.removeChild(ta);
    }
  }

  /* ---------------- 설정 반영 ---------------- */
  function applyConfig() {
    try { CFG._ownerView = new URLSearchParams(location.search).get("owner") === "1"; } catch (e) { CFG._ownerView = false; }
    $("brandName").textContent = CFG.brand.name;
    $("brandSeal").textContent = CFG.brand.name.slice(0, 2);
    $("brandSub").textContent = CFG.brand.tagline;
    $("masterName").textContent = CFG.brand.master;
    $("masterIntro").textContent = CFG.brand.intro;
    $("footBrand").textContent = CFG.brand.name + " · 사주명리 상담소";

    var note = $("priceNote");
    note.textContent = won(CFG.defaultPrice) + " · " + CFG.priceNote;

    var b = CFG.business || {};
    if (b.name || b.regNo) {
      var el = $("footBusiness");
      el.classList.remove("hidden");
      el.innerHTML = [b.name, b.owner ? "대표 " + b.owner : "", b.regNo ? "사업자등록 " + b.regNo : "",
        b.mailOrderNo ? "통신판매신고 " + b.mailOrderNo : "", b.address, b.tel].filter(Boolean).join(" · ");
    }
    var ct = $("footContact");
    var bits = [];
    if (CFG.contact.email) bits.push(SP.esc("문의 " + CFG.contact.email));
    if (CFG.contact.kakaoId) bits.push(SP.esc("카톡 " + CFG.contact.kakaoId));
    if (CFG.contact.phone) bits.push(SP.esc("전화 " + CFG.contact.phone));
    if (CFG.contact.hours) bits.push(SP.esc(CFG.contact.hours));
    var kk = kakaoLink("kakao-link", KAKAO_LABEL);
    ct.innerHTML = bits.join(" · ") + (kk ? (bits.length ? "<br>" : "") + kk : "");
  }

  /* ---------------- 상담사 전문 분야 탭 ---------------- */
  var FOCUS = {
    young: {
      a: "연애 · 재회 · 취업",
      b: "재물 집중 풀이",
      desc: "연애와 재회, 취업·이직부터 재물운까지 지금 움직여야 할 때와 멈춰야 할 때를 명리학으로 짚어 드립니다."
    },
    senior: {
      a: "재물 · 사업 · 가족",
      b: "인생 후반 집중 풀이",
      desc: "사업과 재물의 흐름, 가족과의 인연, 인생 후반의 큰 결정을 전통 명리학으로 차분하게 짚어 드립니다."
    }
  };

  function initMasterFocus() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".focus-chip"));
    var panel = $("focusPanel"), ta = $("focusTitleA"), tb = $("focusTitleB"), descEl = $("focusDesc");
    if (!tabs.length || !panel || !ta || !tb || !descEl) return;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timer = null;

    function paint(key) {
      var data = FOCUS[key];
      if (!data) return;
      tabs.forEach(function (btn) {
        var on = btn.getAttribute("data-focus") === key;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
        btn.tabIndex = on ? 0 : -1;
        if (on) panel.setAttribute("aria-labelledby", btn.id);
      });
      function swap() {
        ta.textContent = data.a;
        tb.textContent = data.b;
        descEl.textContent = data.desc;
        panel.classList.remove("is-swap");
      }
      clearTimeout(timer);
      if (reduce) { swap(); return; }
      panel.classList.add("is-swap");
      timer = setTimeout(swap, 150);
    }

    tabs.forEach(function (btn, i) {
      btn.addEventListener("click", function () { paint(btn.getAttribute("data-focus")); });
      btn.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0);
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        paint(next.getAttribute("data-focus"));
      });
    });
  }

  /* ---------------- 입력 폼 ---------------- */
  var HOURS = ["자시 (23:30~01:30)", "축시 (01:30~03:30)", "인시 (03:30~05:30)", "묘시 (05:30~07:30)",
    "진시 (07:30~09:30)", "사시 (09:30~11:30)", "오시 (11:30~13:30)", "미시 (13:30~15:30)",
    "신시 (15:30~17:30)", "유시 (17:30~19:30)", "술시 (19:30~21:30)", "해시 (21:30~23:30)"];

  function initSelects() {
    var m = $("month"), d = $("day"), h = $("hour"), i;
    for (i = 1; i <= 12; i++) m.insertAdjacentHTML("beforeend", '<option value="' + i + '">' + i + "월</option>");
    for (i = 1; i <= 31; i++) d.insertAdjacentHTML("beforeend", '<option value="' + i + '">' + i + "일</option>");
    h.insertAdjacentHTML("beforeend", '<option value="">태어난 시간 모름</option>');
    for (i = 0; i < 12; i++) h.insertAdjacentHTML("beforeend", '<option value="' + i + '">' + HOURS[i] + "</option>");
    m.value = "5";
    d.value = "2";
  }

  function isLunar() {
    var r = document.querySelector('input[name="cal"]:checked');
    return r && r.value === "lunar";
  }
  function syncDays() {
    var y = +$("year").value || 2000;
    var m = +$("month").value;
    var lunar = isLunar();
    var leapOn = $("leap").checked;
    $("leapWrap").hidden = !(lunar && y >= 1900 && SP.hasLeap(y, m));
    if ($("leapWrap").hidden) $("leap").checked = false;
    var lim = SP.dayLimit(y, m, lunar, $("leap").checked);
    if (lim < 1) lim = 31;
    var d = $("day"), cur = +d.value;
    d.innerHTML = "";
    for (var i = 1; i <= lim; i++) d.insertAdjacentHTML("beforeend", '<option value="' + i + '">' + i + "일</option>");
    d.value = String(Math.min(cur || 1, lim));
  }
  function showErr(el, msg) { el.textContent = msg; el.classList.add("on"); }
  function clearErr(el) { el.textContent = ""; el.classList.remove("on"); }

  function readInput() {
    var y = +$("year").value;
    if (!$("year").value.trim() || !y || y < 1920 || y > 2020) throw new Error("태어난 연도를 1920~2020 사이로 넣어 주세요.");
    var m = +$("month").value, d = +$("day").value;
    var r = document.querySelector('input[name="gender"]:checked');
    var h = $("hour").value;
    return {
      name: $("name").value.trim(),
      solar: !isLunar(),
      leap: $("leap").checked,
      y: y, m: m, d: d,
      hourIdx: h === "" ? null : +h,
      gender: r && r.value === "f" ? "f" : "m"
    };
  }

  /* ---------------- 미리보기 ---------------- */
  function renderPreview(inp, sj) {
    state.sj = sj;
    state.input = inp;
    var ds = C.dayStem[sj.dayStemName];
    var who = sj.input.name ? SP.esc(sj.input.name) + "님" : "고객님";

    $("pvHero").innerHTML =
      '<span class="tag">사주 원국 미리보기</span>' +
      "<h3>" + who + "은 <em>" + sj.ilju + "일주</em></h3>" +
      '<p class="who">' + SP.birthText(sj) + "</p>" +
      '<div class="pv-chips"><span>' + ds.image + "</span><span>일간 " + ds.hanja + "(" + EL_KO[sj.dayEl] + ")</span><span>" + sj.strength + "</span><span>" + C.judge60[sj.ilju].title + "</span></div>";

    /* 원국 8글자 */
    var cells = [
      { cap: "년주", p: sj.pillars.y }, { cap: "월주", p: sj.pillars.m },
      { cap: "일주", p: sj.pillars.d, me: true }, { cap: "시주", p: sj.pillars.h }
    ];
    $("pvPillars").innerHTML = '<div class="pillars">' + cells.map(function (c) {
      if (!c.p) {
        return '<div class="pillar"><div class="pillar__cap">시주</div><div class="pillar__gz" style="color:#B5AE9C">?</div><div class="pillar__ko">시간 모름</div><div class="pillar__tg">시주 없음</div></div>';
      }
      var stem = SP.STEMS[c.p.stem], br = SP.BR[c.p.branch];
      return '<div class="pillar' + (c.me ? " is-me" : "") + '">' +
        '<div class="pillar__cap">' + c.cap + "</div>" +
        '<div class="pillar__gz"><span class="el-' + SP.STEM_EL[c.p.stem] + '">' + SP.STEM_H[c.p.stem] + "</span><span class=\"el-" + SP.BR_EL[c.p.branch] + '">' + SP.BR_H[c.p.branch] + "</span></div>" +
        '<div class="pillar__ko">' + stem + br + "</div>" +
        (c.me ? '<div class="pillar__me">나</div>' : '<div class="pillar__tg">' + (c.p.tenGod) + "</div>") +
        "</div>";
    }).join("") + "</div>";

    /* 일간 성향 (한 단락) */
    var firstPara = ds.nature;

    /* 오행 */
    var raw = sj.elsRaw;
    var max = 1;
    SP.EL_ORDER.forEach(function (e) { if (raw[e] > max) max = raw[e]; });
    var rows = SP.EL_ORDER.map(function (e) {
      var w = Math.round(raw[e] / max * 100);
      return '<div class="elrow"><span class="elrow__nm el-' + e + '">' + EL_H[e] + "</span>" +
        '<span class="elrow__bar"><i class="bar-' + e + '" style="width:' + (raw[e] ? Math.max(w, 8) : 0) + '%"></i></span>' +
        '<span class="elrow__cnt">' + raw[e] + "개</span></div>";
    }).join("");
    $("pvEl").innerHTML = '<div class="pv-el"><h4>일간 성향 · 오행의 균형</h4>' +
      '<p class="pv-el__note" style="margin-top:8px">' + firstPara + "</p>" +
      '<div class="pv-el__rows">' + rows + "</div>" +
      '<p class="pv-el__note">글자 수로만 본 거친 균형입니다. 정확한 비율과 용신·희신 분석은 리포트에서 이어집니다.</p></div>';

    /* 잠금 영역 — 실제 값이 흐리게 보이도록 */
    var ss = Object.keys(sj.shensha);
    var locks = [
      { t: "십성 · 12운성 · 신살 정밀표", ic: "十",
        b: "십성 분포 — " + sj.tgRank.filter(function (g) { return sj.tgCount[g] > 0; }).map(function (g) { return (sj.tgName[g] || "") + " " + sj.tgCount[g]; }).join(" · ") +
          ". 년주 " + (sj.pillars.y.tenGod) + " · 월주 " + sj.pillars.m.tenGod + " · 일지 " + sj.pillars.d.tenGodMain + ". 12운성 — 일지 " + sj.pillars.d.stage.key + ", 월지 " + sj.pillars.m.stage.key + ". 신살 — " + (ss.length ? ss.join(", ") : "두드러진 신살 없음") + "." },
      { t: "60갑자 일주론 — " + sj.ilju + "일주", ic: "柱", b: C.judge60[sj.ilju].body },
      { t: "용신 · 희신과 개운 처방", ic: "運", b: "이 사주의 용신은 " + EL_KO[sj.yong] + " 기운입니다. " + sj.yongWhy + " 행운의 색 " + C.luckEl[sj.yong].color + ", 숫자 " + C.luckEl[sj.yong].num + ", 방위 " + C.luckEl[sj.yong].dir + "." },
      { t: "10년 대운과 12달 월별 흐름", ic: "曆", b: "지금 " + sj.ageNow + "세, " + sj.curCycle.gz + " 대운(" + sj.curCycle.tenGod + "). 다가오는 한 해는 " + sj.seun2027.tenGod + "의 해. 좋은 달 " + sj.months2027.slice().sort(function (a, b) { return b.score - a.score; }).slice(0, 3).sort(function (a, b) { return a.m - b.m; }).map(function (m) { return m.m + "월"; }).join("·") + ". 달마다 점수와 길일·주의일까지 리포트에 담깁니다." }
    ];
    $("pvLocks").innerHTML = locks.map(function (l) {
      return '<div class="lock-card"><div class="lock-card__t"><span aria-hidden="true">' + l.ic + "</span>" + l.t + '</div><span class="lock-card__badge">리포트에서</span><div class="lock-card__blur">' + l.b + "</div></div>";
    }).join("");

    $("pvResult").hidden = false;
    setTimeout(function () { $("pvResult").scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  }

  /* ---------------- 상품 ---------------- */
  function renderProducts() {
    var wrap = $("productList");
    wrap.innerHTML = CFG.products.map(function (p) {
      var price = priceOf(p);
      return '<article class="prod' + (p.recommend ? " is-rec" : "") + '" data-key="' + p.key + '">' +
        (p.recommend ? '<span class="prod__rec">' + (p.badge || "추천") + "</span>" : "") +
        '<div class="prod__top"><span class="prod__glyph" aria-hidden="true">' + p.emoji + "</span>" +
        '<div><div class="prod__name">' + p.name + "</div>" +
        '<div class="prod__sub">' + p.sub + "</div></div></div>" +
        '<div class="prod__price"><b>' + won(price) + "</b>" + (p.pages ? '<span class="prod__pages">' + p.pages + "</span>" : "") + "</div>" +
        '<p class="prod__desc">' + p.desc + "</p>" +
        "<ul class=\"prod__bullets\">" + p.bullets.map(function (b) { return "<li>" + b + "</li>"; }).join("") + "</ul>" +
        '<button class="btn ' + (p.recommend ? "btn--red" : "btn--ghost") + ' prod__btn" type="button" data-order="' + p.key + '">이 상품으로 신청하기</button>' +
        "</article>";
    }).join("");
    wrap.querySelectorAll("[data-order]").forEach(function (btn) {
      btn.addEventListener("click", function () { openOrder(btn.getAttribute("data-order")); });
    });
  }

  /* ---------------- 후기 ---------------- */
  function renderReviews() {
    var list = $("reviewList");
    var rs = CFG.reviews || [];
    if (!rs.length) {
      list.innerHTML = '<div class="review__empty">아직 등록된 후기가 없습니다.<br>리포트를 받으신 뒤 남겨 주시면 여기에 보입니다.</div>';
      $("reviewFine").textContent = "";
      return;
    }
    var hasSample = rs.some(function (r) { return r.sample; });
    list.innerHTML = rs.map(function (r) {
      var stars = "";
      for (var i = 0; i < 5; i++) stars += i < r.stars ? "★" : "☆";
      return '<div class="review"><div class="review__top">' +
        '<div class="review__who">' + SP.esc(r.name) + "<span>" + (r.age || "") + "</span>" + (r.sample ? '<span class="review__sample">예시</span>' : "") + "</div>" +
        '<div class="review__stars" aria-label="별점 ' + r.stars + '점">' + stars + "</div></div>" +
        '<div class="review__body">' + SP.esc(r.body) + "</div>" +
        (r.product ? '<span class="review__prod">' + r.product + "</span>" : "") + "</div>";
    }).join("");
    $("reviewFine").textContent = hasSample
      ? "「예시」 표시가 붙은 후기는 화면 확인용 예시이며, 실제 고객 후기가 들어오면 교체합니다."
      : "리포트를 받으신 고객님이 남긴 후기입니다.";
  }

  /* ---------------- FAQ ---------------- */
  function renderFaq() {
    $("faqList").innerHTML = (CFG.faq || []).map(function (f, i) {
      return '<div class="faq__item"><button class="faq__q" type="button" aria-expanded="false" data-faq="' + i + '">' + f.q + "</button>" +
        '<div class="faq__a">' + f.a + "</div></div>";
    }).join("");
    $("faqList").querySelectorAll("[data-faq]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.parentNode;
        var on = item.classList.toggle("on");
        btn.setAttribute("aria-expanded", on ? "true" : "false");
      });
    });
  }

  /* ---------------- 주문 ---------------- */
  function openOrder(key) {
    if (!state.sj) {
      toast("먼저 위에서 내 사주를 확인해 주세요");
      document.getElementById("preview").scrollIntoView({ behavior: "smooth", block: "start" });
      $("year").focus();
      return;
    }
    state.product = key || (state.product && state.product.key) || CFG.products[0].key;
    renderPick();
    $("orderForm").hidden = false;
    $("orderWait").hidden = true;
    $("orderModal").hidden = false;
    requestAnimationFrame(function () { $("orderModal").classList.add("on"); });
    document.body.style.overflow = "hidden";
    $("orderErr").textContent = "";
  }
  function closeOrder() {
    $("orderModal").classList.remove("on");
    document.body.style.overflow = "";
    setTimeout(function () { $("orderModal").hidden = true; }, 200);
  }
  function renderPick() {
    $("orderPick").innerHTML = CFG.products.map(function (p) {
      return '<label class="' + (p.key === state.product ? "on" : "") + '"><input type="radio" name="opick" value="' + p.key + '"' + (p.key === state.product ? " checked" : "") + ">" +
        "<span>" + p.name + "</span><span class=\"p-price\">" + won(priceOf(p)) + "</span></label>";
    }).join("");
    $("orderPick").querySelectorAll("input").forEach(function (r) {
      r.addEventListener("change", function () {
        state.product = r.value;
        $("orderPick").querySelectorAll("label").forEach(function (l) {
          l.classList.toggle("on", l.querySelector("input").checked);
        });
      });
    });
  }

  function orderNumber() {
    var d = new Date();
    var y = String(d.getFullYear()).slice(2);
    var mo = SP.pad2(d.getMonth() + 1), dd = SP.pad2(d.getDate());
    var rnd = String(Math.floor(Math.random() * 9000) + 1000);
    return "SP-" + y + mo + dd + "-" + rnd;
  }

  function orderInfoText(o) {
    var p = productByKey(o.p);
    var inp = {
      name: o.n, solar: o.cal === "solar", leap: !!o.leap,
      y: o.y, m: o.m, d: o.d, hourIdx: o.h, gender: o.g
    };
    var sj = SP.compute(inp);
    var lines = [
      "[명리도가 사주 상담소 주문]",
      "주문번호 : " + o.o,
      "상품 : " + p.name + " (" + won(priceOf(p)) + ")",
      "이름 : " + (o.n || "(이름 없음)") + " (" + (o.g === "f" ? "여성" : "남성") + ")",
      "생년월일 : " + SP.birthText(sj).replace(" · " + sj.animal + "띠", "").replace(" · 여성", "").replace(" · 남성", ""),
      "입금자명 : ",
      "",
      "주문코드 : " + SP.encodeOrder(o)
    ];
    return lines.join("\n");
  }

  /* ---------------- 주문 자동 접수 (대표님 메일) ----------------
     고객이 '신청하고 결제하기'를 누르면 주문 내역을 백그라운드에서
     대표님 메일로 보냅니다(web3forms 무료 중계). 실패해도 주문 완료
     모달·복사·수동 메일 버튼은 그대로 동작합니다. */
  function mailConfig() {
    var om = CFG.orderMail || {};
    if (om.enabled === false) return null;
    var url = om.endpoint || "https://api.web3forms.com/submit";
    var key = om.accessKey || "";
    if (!url || !key) return null;
    return { url: url, key: key, from: om.fromName || (CFG.brand && CFG.brand.name) || "주문 접수" };
  }

  function mailNote(msg, kind, detail) {
    var el = $("autoMailNote");
    if (!el) return;
    el.textContent = msg + (CFG._ownerView && detail ? " (" + detail + ")" : "");
    el.className = "wait__auto" + (kind ? " is-" + kind : "");
  }

  function orderMailFields(o, mc) {
    var p = productByKey(o.p);
    var inp = {
      name: o.n, solar: o.cal === "solar", leap: !!o.leap,
      y: o.y, m: o.m, d: o.d, hourIdx: o.h, gender: o.g
    };
    var sj = SP.compute(inp);
    var dt = new Date(o.t || Date.now());
    var when = dt.getFullYear() + "년 " + (dt.getMonth() + 1) + "월 " + dt.getDate() + "일 " +
      SP.pad2(dt.getHours()) + ":" + SP.pad2(dt.getMinutes());
    var code = SP.encodeOrder(o);
    return {
      access_key: mc.key,
      subject: "[주문] " + o.o + " · " + p.name + " · " + (o.n || "이름 없음"),
      from_name: mc.from,
      replyto: o.e,
      email: o.e,
      name: (o.n || "(이름 없음)") + " · " + (o.g === "f" ? "여성" : "남성"),
      "주문번호": o.o,
      "상품": p.name + " · " + won(priceOf(p)),
      "생년월일시": SP.birthText(sj),
      "받는 이메일": o.e,
      "카톡 닉네임": o.k || "(비어 있음 · 이메일로 전달)",
      "가장 궁금한 고민": o.c || "(적지 않음)",
      "주문 시각": when,
      "주문 코드 (admin.html 에 붙여넣기)": code,
      botcheck: ""
    };
  }

  function sendOrderMail(o) {
    var mc = mailConfig();
    if (!mc) {
      mailNote("주문 내역을 아래 [메일로 보내기]로 한 번 보내 주세요.", "fail");
      return;
    }
    mailNote("주문 내역을 대표님께 전달하고 있습니다…", "");
    var fields, payload;
    try { fields = orderMailFields(o, mc); payload = JSON.stringify(fields); } catch (e) {
      mailNote("자동 전달이 되지 않았습니다. 아래 [메일로 보내기]를 한 번 눌러 주세요.", "fail");
      return;
    }
    function ok() {
      mailNote("주문 내역이 대표님께 전달되었습니다. 입금을 확인하는 대로 정밀 사주 PDF 파일을 보내 드립니다.", "ok");
    }
    function fail(detail) {
      mailNote("자동 전달이 지연되고 있습니다. 아래 [메일로 보내기]를 한 번 눌러 주세요. (주문 정보를 복사해 카톡으로 보내셔도 됩니다)", "fail", detail);
    }
    var ctrl = null, timer = null;
    try { ctrl = new AbortController(); } catch (e) { ctrl = null; }
    if (ctrl) timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 12000);
    var opts = {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: payload
    };
    if (ctrl) opts.signal = ctrl.signal;
    fetch(mc.url, opts).then(function (r) {
      return r.text().then(function (t) { return { status: r.status, httpOk: r.ok, text: t }; });
    }).then(function (res) {
      clearTimeout(timer);
      var j = null;
      try { j = JSON.parse(res.text); } catch (e) { /* JSON 아님 */ }
      if (res.httpOk && j && (j.success === true || String(j.success) === "true")) { ok(); return; }
      fail("HTTP " + res.status + (j && j.message ? " · " + String(j.message).slice(0, 80) : ""));
    }).catch(function (err) {
      clearTimeout(timer);
      fail("전송 오류: " + (err && err.name === "AbortError" ? "응답 없음(12초)" : (err && err.message ? String(err.message).slice(0, 60) : "network")));
    });
  }

  function submitOrder() {
    clearErr($("orderErr"));
    if (!state.sj) { toast("사주를 먼저 확인해 주세요"); return; }
    var email = $("oEmail").value.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showErr($("orderErr"), "리포트를 받으실 이메일을 정확히 넣어 주세요.");
      $("oEmail").focus();
      return;
    }
    if (!$("oAgree").checked) {
      showErr($("orderErr"), "개인정보 수집·이용에 동의해 주세요. (리포트 작성과 전달에만 씁니다)");
      return;
    }
    var inp = state.input;
    var o = {
      v: 1,
      n: inp.name || "",
      g: inp.gender,
      cal: inp.solar ? "solar" : "lunar",
      leap: !!inp.leap,
      y: inp.y, m: inp.m, d: inp.d,
      h: inp.hourIdx,
      p: state.product || CFG.products[0].key,
      c: $("oConcern").value.trim().slice(0, 300),
      e: email,
      k: $("oKakao").value.trim(),
      o: orderNumber(),
      t: Date.now()
    };
    state.order = o;
    try {
      var arr = JSON.parse(localStorage.getItem("sajupro.orders.v1") || "[]");
      arr.unshift(o);
      localStorage.setItem("sajupro.orders.v1", JSON.stringify(arr.slice(0, 200)));
    } catch (e) { /* 저장 실패해도 주문은 계속 */ }

    renderWait(o);
    sendOrderMail(o);
  }

  function renderWait(o) {
    var p = productByKey(o.p);
    var price = priceOf(p);
    var bank = CFG.bank || {};
    var hasBank = !!(bank.account && bank.holder);
    var info = orderInfoText(o);
    var esc = SP.esc;

    var bankHtml = hasBank
      ? '<div class="bank-slot"><b>입금 계좌 · ' + esc(bank.bankName || "") + "</b>" +
        '<div class="acc">' + esc(bank.account) + "</div>" +
        "<small>예금주 " + esc(bank.holder) + " · " + esc(bank.note || "") + "</small></div>"
      : '<div class="bank-slot"><b>입금 계좌 — 아직 설정 전입니다</b>' +
        '<div class="acc" style="font-size:15px;font-family:var(--sans);font-weight:800;color:#A83A2C">예금주 · 계좌번호 설정 자리</div>' +
        "<small>입금 계좌는 주문 접수 후 카톡·메일로 안내드립니다. <b>주문 정보 복사</b>를 눌러 그대로 보내 주세요.</small>" +
        (CFG._ownerView ? '<small style="margin-top:8px;color:#8A6526">※ 대표님: js/config.js 의 bank(은행·계좌번호·예금주)를 채우면 이 자리에 계좌가 표시됩니다.</small>' : "") + "</div>";

    var mailTo = "";
    if (CFG.contact.email) {
      mailTo = "mailto:" + CFG.contact.email +
        "?subject=" + encodeURIComponent("[주문] " + o.o + " · " + p.name) +
        "&body=" + encodeURIComponent(info + "\n\n입금자명: \n입금 예정 시각: ");
    }

    $("orderWait").innerHTML =
      '<div class="wait">' +
      '<div class="wait__ok" aria-hidden="true">✓</div>' +
      "<h2>주문이 접수되었습니다</h2>" +
      '<p class="lead">아래 계좌로 입금해 주시면, 입금을 확인한 뒤 정밀 사주 PDF 파일을 보내 드립니다.</p>' +
      '<p class="wait__auto" id="autoMailNote">주문 내역을 대표님께 전달하고 있습니다…</p>' +
      '<div class="pay-card"><dl>' +
      '<div class="pay-card__row"><dt>주문번호</dt><dd>' + esc(o.o) + "</dd></div>" +
      '<div class="pay-card__row"><dt>상품</dt><dd>' + esc(p.name) + "</dd></div>" +
      '<div class="pay-card__row"><dt>받는 곳</dt><dd>' + esc(o.k ? "카톡 " + o.k + " / " + o.e : o.e) + "</dd></div>" +
      '<div class="pay-card__row"><dt>결제 금액</dt><dd class="pay-card__amount">' + won(price) + "</dd></div>" +
      "</dl>" + bankHtml + "</div>" +
      '<div class="copy-box"><div class="copy-box__t"><span>주문 정보 (붙여넣기용)</span><button class="btn btn--sm btn--ghost" type="button" id="copyOrder">복사</button></div>' +
      "<pre id=\"orderInfoText\">" + esc(info) + "</pre></div>" +
      '<div class="wait__btns">' +
      (mailTo ? '<a class="btn btn--gold" href="' + mailTo + '">메일로 보내기</a>' : "") +
      kakaoLink("kakao-link kakao-link--block", KAKAO_LABEL) +
      '<button class="btn btn--ghost" type="button" id="waitClose">닫기</button>' +
      "</div>" +
      '<p class="wait__fine">' + esc(CFG.delivery.turnaround) + "<br>" + esc(CFG.delivery.channel) + "</p>" +
      "</div>";

    $("orderForm").hidden = true;
    $("orderWait").hidden = false;
    $("orderWait").scrollTop = 0;
    $("orderModal").querySelector(".modal__panel").scrollTop = 0;

    var cb = $("copyOrder");
    if (cb) cb.addEventListener("click", function () { copyText(info); });
    var wc = $("waitClose");
    if (wc) wc.addEventListener("click", closeOrder);
  }

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    $("year").addEventListener("input", syncDays);
    $("month").addEventListener("change", syncDays);
    document.querySelectorAll('input[name="cal"]').forEach(function (r) { r.addEventListener("change", syncDays); });
    $("leap").addEventListener("change", syncDays);

    $("sajuForm").addEventListener("submit", function (e) {
      e.preventDefault();
      clearErr($("formErr"));
      try {
        var inp = readInput();
        var sj = SP.compute(inp);
        renderPreview(inp, sj);
        $("pvOrderBtn").textContent = "이 사주로 리포트 받기";
      } catch (err) {
        showErr($("formErr"), err.message || "입력한 정보를 다시 확인해 주세요.");
      }
    });

    $("pvAgain").addEventListener("click", function () {
      $("pvResult").hidden = true;
      state.sj = null;
      $("name").value = "";
      $("year").value = "";
      $("year").focus();
      $("preview").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    $("pvOrderBtn").addEventListener("click", function () {
      if (!state.sj) { toast("먼저 사주를 확인해 주세요"); return; }
      openOrder(state.product || "life");
    });
    $("orderOpenBtn2").addEventListener("click", function () {
      openOrder(state.product || "life");
    });
    $("orderClose").addEventListener("click", closeOrder);
    $("orderModal").addEventListener("click", function (e) {
      if (e.target === $("orderModal")) closeOrder();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !$("orderModal").hidden) closeOrder();
    });
    $("orderSubmit").addEventListener("click", submitOrder);
  }

  /* ---------------- 시작 ---------------- */
  applyConfig();
  initMasterFocus();
  initSelects();
  syncDays();
  renderProducts();
  renderReviews();
  renderFaq();
  bind();
})();
