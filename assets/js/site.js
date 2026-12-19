/* Trịnh Bá Đức — portfolio interactions
   GSAP + ScrollTrigger (self-hosted). Everything is visible without JS. */
(function () {
  "use strict";
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- header state ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- dropdown (click on touch / narrow screens) ---------- */
  document.querySelectorAll(".nav-item.has-drop").forEach(function (item) {
    var link = item.querySelector(".nav-link");
    if (!link) return;
    link.addEventListener("click", function (e) {
      if (window.matchMedia("(max-width: 820px)").matches) {
        e.preventDefault();
        item.classList.toggle("is-open");
        link.setAttribute("aria-expanded", item.classList.contains("is-open") ? "true" : "false");
      }
    });
    item.addEventListener("mouseleave", function () { item.classList.remove("is-open"); });
  });

  /* ---------- mobile menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".mobile-menu");
  function closeMenu() {
    doc.classList.remove("menu-open");
    document.body.style.overflow = "";
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = !doc.classList.contains("menu-open");
      doc.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
      if (open && hasGSAP && !reduce) {
        gsap.fromTo(menu.querySelectorAll(".m-link, .m-sub a"),
          { y: 16, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.34, stagger: 0.035, ease: "power3.out", clearProps: "all" });
      }
    });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && doc.classList.contains("menu-open")) { closeMenu(); toggle.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 820 && doc.classList.contains("menu-open")) closeMenu();
    });
  }

  /* ---------- motion ---------- */
  if (!hasGSAP || reduce) {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("is-in"); });
    return;
  }

  /* hero entrance */
  var hero = document.querySelector(".hero");
  if (hero) {
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    var img = hero.querySelector(".hero-media img");
    if (img) tl.from(img, { scale: 1.07, duration: 0.9, ease: "power2.out" }, 0);
    tl.from(".reveal-up", { y: 26, autoAlpha: 0, duration: 0.6, stagger: 0.06, clearProps: "all" }, 0.12);
    var titleSpans = hero.querySelectorAll(".hero-title .line > span");
    if (titleSpans.length) tl.from(titleSpans, { yPercent: 112, duration: 0.62, stagger: 0.07, clearProps: "all" }, 0.1);
    var heroBits = hero.querySelectorAll(".hero .eyebrow, .hero-sub, .hero-actions, .hero-meta, .hero-scroll");
    if (heroBits.length) tl.from(heroBits, { y: 14, autoAlpha: 0, duration: 0.45, stagger: 0.05, clearProps: "all" }, 0.24);
    /* slow drift under the fold — scroll-linked, not looping */
    if (img && window.ScrollTrigger) {
      gsap.to(img, {
        yPercent: 7, ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true }
      });
    }
  }

  /* inner page header entrance */
  var headBits = document.querySelectorAll("[data-head]");
  if (headBits.length) {
    gsap.from(headBits, { y: 20, autoAlpha: 0, duration: 0.5, stagger: 0.06, delay: 0.05, ease: "power3.out", clearProps: "all" });
  }

  /* scroll reveals — max three per page, key blocks only */
  if (window.ScrollTrigger) {
    gsap.utils.toArray(".reveal").forEach(function (el) {
      gsap.fromTo(el, { y: 20, autoAlpha: 0 }, {
        y: 0, autoAlpha: 1, duration: 0.6, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 86%", once: true },
        onComplete: function () { el.classList.add("is-in"); gsap.set(el, { clearProps: "all" }); }
      });
    });

    /* reading progress on exercise pages */
    var progress = document.querySelector(".progress-line");
    if (progress) {
      gsap.to(progress, {
        scaleX: 1, ease: "none",
        scrollTrigger: { trigger: ".article", start: "top 70%", end: "bottom bottom", scrub: true }
      });
    }

    /* section index highlighting on exercise pages (subtle, no motion) */
    document.querySelectorAll("[data-toc] a").forEach(function (a) {
      var target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      ScrollTrigger.create({
        trigger: target, start: "top 40%", end: "bottom 40%",
        onToggle: function (self) { a.classList.toggle("is-active", self.isActive); }
      });
    });
  }

  /* ---------- quiz (5 câu tự kiểm tra) ---------- */
  var quizDataEl = document.getElementById("quiz-data");
  if (quizDataEl) {
    var questions = [];
    try { questions = JSON.parse(quizDataEl.textContent); } catch (e) { questions = []; }
    var quiz = document.getElementById("quiz");
    if (quiz && questions.length) {
      var qi = 0, score = 0, answered = false;
      var elQ = quiz.querySelector(".q-text");
      var elOpts = quiz.querySelector(".q-opts");
      var elFb = quiz.querySelector(".q-feedback");
      var elNext = quiz.querySelector(".q-next");
      var elBar = quiz.querySelector(".quiz-progress .bar i");
      var elCount = quiz.querySelector(".quiz-progress .count");
      var elCard = quiz.querySelector(".q-card");
      var elResult = quiz.querySelector(".q-result");
      var elScore = quiz.querySelector(".q-result .score");
      var elMsg = quiz.querySelector(".q-result p");
      var elAgain = quiz.querySelector(".q-again");

      function render() {
        answered = false;
        var q = questions[qi];
        elQ.textContent = q.q;
        elOpts.innerHTML = "";
        elFb.textContent = "";
        elNext.hidden = true;
        q.opts.forEach(function (text, i) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "q-opt";
          b.innerHTML = '<span class="key">' + "ABCD"[i] + '</span><span>' + text + "</span>";
          b.addEventListener("click", function () { answer(i, b); });
          elOpts.appendChild(b);
        });
        elCount.textContent = "Câu " + (qi + 1) + " / " + questions.length;
        elBar.style.transform = "scaleX(" + (qi / questions.length) + ")";
      }

      function answer(pick, btn) {
        if (answered) return;
        answered = true;
        var q = questions[qi];
        var opts = elOpts.querySelectorAll(".q-opt");
        opts.forEach(function (o, i) {
          o.disabled = true;
          if (i === q.a) o.classList.add("is-correct");
        });
        if (pick === q.a) {
          score++;
          elFb.innerHTML = "<b>Chính xác.</b> " + q.why;
        } else {
          btn.classList.add("is-wrong");
          elFb.innerHTML = "<b>Chưa đúng.</b> " + q.why;
        }
        elBar.style.transform = "scaleX(" + ((qi + 1) / questions.length) + ")";
        elNext.hidden = false;
        elNext.textContent = qi === questions.length - 1 ? "Xem kết quả" : "Câu tiếp theo";
        elNext.focus();
      }

      function finish() {
        elCard.hidden = true;
        elResult.hidden = false;
        elScore.textContent = score + "/" + questions.length;
        var msg = score === questions.length
          ? "Bạn đã nắm đủ nguyên tắc. Giờ chỉ cần ghi rõ công cụ AI đã dùng ở từng bài và nộp đúng hạn."
          : (score >= questions.length - 1
            ? "Gần đúng hết. Xem lại câu sai rồi kiểm tra lại phần khai báo AI trong bài của mình."
            : "Nên đọc lại 5 nguyên tắc ở Bài 06 trước khi nộp — nhất là nguyên tắc minh bạch.");
        elMsg.textContent = msg;
      }

      elNext.addEventListener("click", function () {
        if (qi === questions.length - 1) { finish(); return; }
        qi++;
        render();
        elQ.focus && elQ.focus();
      });

      elAgain.addEventListener("click", function () {
        qi = 0; score = 0;
        elResult.hidden = true;
        elCard.hidden = false;
        render();
      });

      render();
    }
  }

  /* ---------- footer year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = "2026"; });
})();
