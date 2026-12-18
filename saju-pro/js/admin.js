/* ============================================================
   명리도가 사주 상담소 — 관리·리포트 발급기
   ============================================================ */
(function () {
  "use strict";
  var CFG = window.SAJU_PRO_CONFIG;
  var SP = window.SP;
  var C = window.SAJU_PRO_CONTENT;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "sajupro.orders.v1";
  var cur = null;      /* 현재 발급 중인 주문 */
  var curSj = null;

  function won(n) { return SP.won(n) + "원"; }
  function priceOf(p) { return p.price === null || p.price === undefined ? CFG.defaultPrice : p.price; }
  function productByKey(k) {
    for (var i = 0; i < CFG.products.length; i++) if (CFG.products[i].key === k) return CFG.products[i];
    return CFG.products[0];
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("on"); }, 2600);
  }
  function copyText(text) {
    function done() { toast("복사했어요"); }
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("길게 눌러 복사해 주세요"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fb);
    else fb();
  }

  /* ---------------- 저장소 ---------------- */
  function loadOrders() {
    try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; }
  }
  function saveOrders(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 300))); } catch (e) { toast("저장 공간이 부족합니다"); }
  }
  function upsert(o, status) {
    var list = loadOrders();
    var found = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i].o === o.o) {
        list[i] = Object.assign({}, list[i], o);
        if (status) list[i].st = status;
        found = true; break;
      }
    }
    if (!found) { var rec = Object.assign({}, o); rec.st = status || "wait"; list.unshift(rec); }
    saveOrders(list);
  }
  function setStatus(code, st) {
    var list = loadOrders();
    for (var i = 0; i < list.length; i++) if (list[i].o === code) list[i].st = st;
    saveOrders(list);
    renderList();
    toast({ wait: "결제대기", paid: "입금확인", sent: "발송완료" }[st] + "로 바꿨습니다");
  }
  function delOrder(code) {
    var list = loadOrders().filter(function (x) { return x.o !== code; });
    saveOrders(list);
    renderList();
    toast("목록에서 지웠습니다");
  }

  /* ---------------- 설정 점검 ---------------- */
  function setupCheck() {
    var bad = [];
    var bank = CFG.bank || {};
    if (!bank.account || !bank.holder) bad.push("<b>입금 계좌</b> — <code>bank.bankName · bank.account · bank.holder</code>가 비어 있어 고객 화면에 ‘설정 자리’로 보입니다.");
    var hasKakao = !!(CFG.contact.kakaoId || (CFG.contact.kakaoUrl && String(CFG.contact.kakaoUrl).trim()));
    if (!hasKakao) bad.push("<b>카톡 연결</b> — <code>contact.kakaoId</code>(카톡 1:1 아이디) 또는 <code>contact.kakaoUrl</code>(카카오톡 오픈채팅 단톡방 링크)이 비어 있어 카톡 문의 안내가 나오지 않습니다(이메일로는 안내됩니다).");
    if (!(CFG.business || {}).regNo) bad.push("<b>사업자 정보</b> — <code>business</code> 항목을 채우면 페이지 하단에 표시됩니다. (아직 사업자가 없으면 비워 두셔도 됩니다)");
    if ((CFG.reviews || []).some(function (r) { return r.sample; })) bad.push("<b>후기</b> — 아직 「예시 후기」가 표시됩니다. 실제 후기가 들어오면 <code>reviews</code>에서 바꿔 주세요.");
    var el = $("setupCheck");
    if (!bad.length) { el.innerHTML = "<b style='color:#2F6B4F'>✓ 모든 항목이 설정되어 있습니다.</b>"; return; }
    el.innerHTML = "<ul style='display:grid;gap:6px'>" + bad.map(function (b) { return "<li>· " + b + "</li>"; }).join("") + "</ul>";
  }

  /* ---------------- 셀렉트 ---------------- */
  var HOURS = ["자시 (23:30~01:30)", "축시 (01:30~03:30)", "인시 (03:30~05:30)", "묘시 (05:30~07:30)",
    "진시 (07:30~09:30)", "사시 (09:30~11:30)", "오시 (11:30~13:30)", "미시 (13:30~15:30)",
    "신시 (15:30~17:30)", "유시 (17:30~19:30)", "술시 (19:30~21:30)", "해시 (21:30~23:30)"];
  function initSelects() {
    var h = $("aHour"), i;
    h.insertAdjacentHTML("beforeend", '<option value="">태어난 시간 모름</option>');
    for (i = 0; i < 12; i++) h.insertAdjacentHTML("beforeend", '<option value="' + i + '">' + HOURS[i] + "</option>");
    var p = $("aProduct");
    p.innerHTML = CFG.products.map(function (x) {
      return '<option value="' + x.key + '">' + x.name + " · " + won(priceOf(x)) + "</option>";
    }).join("");
  }

  /* ---------------- 메시지 ---------------- */
  function payMsg(o) {
    var p = productByKey(o.p);
    var bank = CFG.bank || {};
    var acc = (bank.account && bank.holder)
      ? (bank.bankName ? bank.bankName + " " : "") + bank.account + " (예금주 " + bank.holder + ")"
      : "[계좌 미설정 — js/config.js의 bank 항목을 채워 주세요]";
    return [
      "[" + CFG.brand.name + "] 주문이 접수되었습니다.",
      "",
      "주문번호 : " + o.o,
      "상품 : " + p.name,
      "금액 : " + won(priceOf(p)),
      "입금 계좌 : " + acc,
      "",
      "입금하신 뒤 이 대화에 ‘입금했습니다’라고 한 줄만 남겨 주세요.",
      CFG.delivery.turnaround + "에 정밀 사주 PDF 파일을 보내 드립니다.",
      "",
      CFG.contact.hours
    ].join("\n");
  }
  function sendMsg(o, url) {
    var p = productByKey(o.p);
    var nm = o.n ? o.n + "님" : "고객님";
    return [
      "[" + CFG.brand.name + "] " + nm + ", 기다리셨습니다.",
      p.name + " 리포트가 완성되었습니다.",
      "",
      "▶ 리포트 열기",
      url,
      "",
      "PDF로 소장하시려면 리포트 위쪽 [PDF 저장] 버튼을 누르고, 인쇄 창에서 대상을 ‘PDF로 저장’으로 고르세요.",
      "",
      "이 링크에는 " + nm + "의 사주 정보가 담겨 있습니다. 가족 외에는 공유하지 마세요.",
      "읽으시다가 궁금한 점이 있으면 이 대화로 알려 주세요.",
      "",
      CFG.contact.hours
    ].join("\n");
  }
  function afterMsg(o) {
    var nm = o.n ? o.n + "님" : "고객님";
    return [
      nm + ", 리포트는 잘 읽어 보셨나요?",
      "",
      "· 더 궁금한 주제(재회·재물·신년운세)는 같은 사주 정보로 이어서 볼 수 있습니다.",
      "· 내용 중 이해가 안 되는 부분은 그 문장을 그대로 보내 주시면 풀어 드립니다.",
      "· 생년월일시가 잘못 들어갔다면 추가 비용 없이 다시 만들어 드립니다.",
      "",
      "좋게 보셨다면 짧은 후기 한 줄이 큰 힘이 됩니다. 감사합니다.",
      "",
      CFG.contact.hours
    ].join("\n");
  }

  /* ---------------- 발급 ---------------- */
  function reportBase() {
    return location.href.replace(/[^\/]*$/, "");
  }
  function reportUrl(o) {
    return reportBase() + "report.html?d=" + SP.encodeOrder(o);
  }

  function showResult(o, sj) {
    cur = o; curSj = sj;
    var p = productByKey(o.p);
    var url = reportUrl(o);
    $("resultCard").hidden = false;
    $("resultSummary").innerHTML = "<b>" + (o.n ? SP.esc(o.n) : "이름 없음") + "</b> · " +
      SP.esc(SP.birthText(sj)) + " · " + sj.ilju + "일주 · <b>" + SP.esc(p.name) + "</b> (" + won(priceOf(p)) + ")" +
      (o.o ? " · 주문 " + SP.esc(o.o) : "");
    $("reportUrl").value = url;
    $("openUrlBtn").href = url;
    $("msgPay").value = payMsg(o);
    $("msgSend").value = sendMsg(o, url);
    $("msgAfter").value = afterMsg(o);
    upsert(o, o.st || "wait");
    renderList();
    $("resultCard").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function fromCode() {
    var raw = $("codeInput").value.trim();
    $("codeErr").textContent = "";
    if (!raw) { $("codeErr").textContent = "주문 코드를 붙여넣어 주세요."; return; }
    var o = SP.decodeOrder(raw);
    if (!o || !o.y || !o.m || !o.d) {
      $("codeErr").textContent = "코드를 읽지 못했습니다. 주문 정보 전체를 다시 복사해 붙여넣어 주세요.";
      return;
    }
    var sj;
    try {
      sj = SP.compute({ name: o.n || "", solar: o.cal !== "lunar", leap: !!o.leap, y: +o.y, m: +o.m, d: +o.d, hourIdx: (o.h === null || o.h === undefined) ? null : +o.h, gender: o.g === "f" ? "f" : "m" });
    } catch (e) { $("codeErr").textContent = "사주 계산에 실패했습니다: " + e.message; return; }
    if (!o.o) o.o = "SP-" + (o.t ? String(o.t).slice(-6) : "000000");
    showResult(o, sj);
    toast("리포트 주소를 만들었습니다");
  }

  function fromManual() {
    $("manualErr").textContent = "";
    var y = +$("aYear").value, m = +$("aMonth").value, d = +$("aDay").value;
    if (!$("aYear").value || y < 1920 || y > 2020) { $("manualErr").textContent = "연도를 1920~2020 사이로 넣어 주세요."; return; }
    if (!m || m < 1 || m > 12) { $("manualErr").textContent = "월을 1~12 사이로 넣어 주세요."; return; }
    if (!d || d < 1 || d > 31) { $("manualErr").textContent = "일을 넣어 주세요."; return; }
    var cal = $("aCal").value;
    var dp = new Date();
    var o = {
      v: 1,
      n: $("aName").value.trim(),
      g: $("aGender").value,
      cal: cal,
      leap: $("aLeap").checked,
      y: y, m: m, d: d,
      h: $("aHour").value === "" ? null : +$("aHour").value,
      p: $("aProduct").value,
      c: $("aConcern").value.trim().slice(0, 300),
      e: $("aEmail").value.trim(),
      k: $("aKakao").value.trim(),
      o: "SP-" + String(dp.getFullYear()).slice(2) + SP.pad2(dp.getMonth() + 1) + SP.pad2(dp.getDate()) + "-" + (Math.floor(Math.random() * 9000) + 1000),
      t: Date.now()
    };
    var sj;
    try {
      sj = SP.compute({ name: o.n, solar: cal !== "lunar", leap: o.leap, y: o.y, m: o.m, d: o.d, hourIdx: o.h, gender: o.g });
    } catch (e) { $("manualErr").textContent = e.message; return; }
    showResult(o, sj);
    toast("리포트 주소를 만들었습니다");
  }

  /* ---------------- 목록 ---------------- */
  var ST = { wait: ["결제대기", "status--wait"], paid: ["입금확인", "status--paid"], sent: ["발송완료", "status--sent"] };
  function renderList() {
    var list = loadOrders();
    var el = $("orderList");
    if (!list.length) {
      el.innerHTML = '<div class="empty">아직 기록이 없습니다. 위에서 리포트를 만들면 여기에 쌓입니다.</div>';
      return;
    }
    el.innerHTML = list.map(function (o) {
      var st = o.st || "wait";
      var p = productByKey(o.p);
      var when = o.t ? new Date(o.t) : null;
      var wstr = when ? (when.getMonth() + 1) + "/" + when.getDate() + " " + SP.pad2(when.getHours()) + ":" + SP.pad2(when.getMinutes()) : "";
      return '<div class="order-row">' +
        '<div class="order-row__top"><span class="order-row__name">' + SP.esc(o.n || "이름 없음") + " · " + SP.esc(p.name) + "</span>" +
        '<span class="status ' + ST[st][1] + '">' + ST[st][0] + "</span></div>" +
        '<div class="order-row__meta">' + SP.esc((o.cal === "lunar" ? "음 " : "양 ") + o.y + "." + o.m + "." + o.d +
          (o.h === null || o.h === undefined ? " · 시간모름" : " · " + SP.BR[o.h] + "시") + " · " + wstr + (o.k ? " · 카톡 " + SP.esc(o.k) : "")) + "</div>" +
        '<div class="order-row__code">' + SP.esc(o.o) + "</div>" +
        '<div class="order-row__acts">' +
        '<button class="btn btn--sm btn--ghost" data-act="open" data-code="' + SP.esc(o.o) + '">열기</button>' +
        '<button class="btn btn--sm btn--ghost" data-act="copy" data-code="' + SP.esc(o.o) + '">주소 복사</button>' +
        '<button class="btn btn--sm btn--ghost" data-act="paid" data-code="' + SP.esc(o.o) + '">입금확인</button>' +
        '<button class="btn btn--sm btn--ghost" data-act="sent" data-code="' + SP.esc(o.o) + '">발송완료</button>' +
        '<button class="btn btn--sm btn--ghost" data-act="del" data-code="' + SP.esc(o.o) + '">삭제</button>' +
        "</div></div>";
    }).join("");
    el.querySelectorAll("[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.getAttribute("data-code");
        var act = btn.getAttribute("data-act");
        var list2 = loadOrders();
        var o = null;
        for (var i = 0; i < list2.length; i++) if (list2[i].o === code) o = list2[i];
        if (!o) return;
        if (act === "open") {
          window.open(reportUrl(o), "_blank", "noopener");
        } else if (act === "copy") {
          copyText(reportUrl(o));
        } else if (act === "del") {
          if (confirm("이 주문 기록을 목록에서 지울까요? (리포트 링크는 그대로 열립니다)")) delOrder(code);
        } else {
          setStatus(code, act);
        }
      });
    });
  }

  /* ---------------- 이벤트 ---------------- */
  function bind() {
    $("codeBtn").addEventListener("click", fromCode);
    $("manualBtn").addEventListener("click", fromManual);
    $("copyUrlBtn").addEventListener("click", function () {
      if ($("reportUrl").value) copyText($("reportUrl").value);
    });
    $("printHelpBtn").addEventListener("click", function () {
      toast("리포트를 연 뒤 [PDF 저장] → 인쇄 창에서 ‘PDF로 저장’을 고르세요");
      if ($("openUrlBtn").href) window.open($("openUrlBtn").href, "_blank", "noopener");
    });
    document.querySelectorAll("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () { copyText($(b.getAttribute("data-copy")).value); });
    });
    document.querySelectorAll("[data-status]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!cur) return;
        setStatus(cur.o, b.getAttribute("data-status"));
      });
    });
    $("sampleBtn").addEventListener("click", function () {
      window.open(reportBase() + "report.html?s=1", "_blank", "noopener");
    });
    $("refreshBtn").addEventListener("click", function () { renderList(); toast("새로 고쳤습니다"); });
    $("exportBtn").addEventListener("click", function () {
      var list = loadOrders();
      if (!list.length) { toast("복사할 기록이 없습니다"); return; }
      copyText(JSON.stringify(list, null, 2));
    });
  }

  setupCheck();
  initSelects();
  renderList();
  bind();
})();
