/* Page motion for every Finance Tracker page, built on GSAP.
   Load order at the end of <body>: page script, gsap.min.js (+ ScrollTrigger on the
   landing page), then this file. finance/theme.js adds html.ft-intro in <head> so the
   page stays hidden until the entrance is set up; this file always removes it, even
   when GSAP did not load, and theme.js removes it after 1.5s as a last resort.

   Motion plan
   - Entrance: headings rise word by word out of a mask, headline money counts up to
     its value, then the page's blocks settle in order. The sidebar only animates on
     the first app page of a visit, so moving between pages feels like one app.
   - State changes: re-rendered areas (chart, lists, tabs) settle or crossfade in about
     0.3s; they never replay the entrance.
   - Leaving: app content fades out before the next page loads.
   - Reduced motion (device setting or Settings > Appearance): short fades only. */
(() => {
  "use strict";

  const root = document.documentElement;
  const reveal = () => root.classList.remove("ft-intro");
  const gsap = window.gsap;
  if (!gsap) {
    reveal(); // GSAP failed to load: show the page as it is
    return;
  }

  // Write each animation's start values right away instead of at the next tick, so a
  // newly shown panel can't paint one frame at full opacity before its fade begins.
  gsap.defaults({ lazy: false });

  // Settings > Appearance > Animations: "full" (default) plays everything, "reduce" fades only,
  // "device" follows the reduce-motion setting
  const reduced = () => {
    if (root.dataset.motion === "full") return false;
    if (root.dataset.motion === "reduce") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
  const EASE = "expo.out";
  const vw = (n) => (window.innerWidth / 100) * n; // GSAP takes px; sizes stay tied to the viewport
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const shown = (node) => node.getClientRects().length > 0;
  const unique = (nodes) => [...new Set(nodes)].filter(shown);
  const isLanding = Boolean(document.querySelector(".site-header"));
  const ScrollTrigger = window.ScrollTrigger;
  if (ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    // Same as theme.js: refreshes start at the top, so every trigger is measured from a clean start
    ScrollTrigger.clearScrollMemory("manual");
    // Fonts that finish loading late change text heights: measure the triggers again
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  // Starts below the first screen, so it should animate when scrolled to, not on load
  const belowFold = (node) => Boolean(ScrollTrigger) && node.getBoundingClientRect().top > window.innerHeight * 0.9;

  /* ---------- Text ---------- */

  // Wrap each word (or letter) in a masked span so it can rise into view.
  // Screen readers get the original text once from a visually hidden copy.
  function split(heading, byLetter) {
    if (!heading || heading.children.length) return [];
    const text = heading.textContent.trim().replace(/\s+/g, " ");
    if (!text) return [];
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    const pieces = byLetter ? [...text] : text.split(" ");
    const inners = [];
    pieces.forEach((piece, i) => {
      if (!byLetter && i) visual.append(" ");
      const mask = document.createElement("span");
      mask.className = "split-mask";
      const inner = document.createElement("span");
      inner.textContent = piece; // textContent only: never parse markup
      mask.append(inner);
      visual.append(mask);
      inners.push(inner);
    });
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = text;
    heading.replaceChildren(label, visual);
    return inners;
  }

  // Wrap each word in a span that can fade in from a blur. Keeps line spans (and their
  // classes, like the grey first line) so two-tone headings stay two-tone.
  // Screen readers get the original text once from a visually hidden copy.
  function blurWords(heading) {
    if (!heading || heading.dataset.split) return [];
    const text = heading.textContent.trim().replace(/\s+/g, " ");
    if (!text) return [];
    heading.dataset.split = "1";
    const words = [];
    const wrap = (target, content) => {
      content.trim().split(/\s+/).forEach((word, i) => {
        if (i) target.append(" ");
        const span = document.createElement("span");
        span.className = "blur-word";
        span.textContent = word; // textContent only: never parse markup
        target.append(span);
        words.push(span);
      });
    };
    const visual = document.createElement("span");
    visual.setAttribute("aria-hidden", "true");
    [...heading.childNodes].forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const line = node.cloneNode(false); // same tag and classes, no content
        wrap(line, node.textContent);
        visual.append(line, " ");
      } else if (node.textContent.trim()) {
        wrap(visual, node.textContent);
        visual.append(" ");
      }
    });
    const label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = text;
    heading.replaceChildren(label, visual);
    return words;
  }
  const BLUR_FROM = () => ({ autoAlpha: 0, y: vw(0.8), filter: "blur(" + vw(0.9) + "px)" });

  // Count a single amount up from zero ("RM 15,636" or "+RM 498.30 (35%)" is skipped:
  // only text with exactly one number counts). Stops if the page rewrites the text.
  const NUMBER = /\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?/g;
  function countUp(node, delay = 0) {
    // Only plain text: rewriting an amount that holds a second line ("RM 125.00" + "6 Dec")
    // would flatten the two into one string
    if (node.children.length) return;
    const text = node.textContent;
    const found = text.match(NUMBER);
    if (!found || found.length !== 1) return;
    const raw = found[0];
    const target = Number.parseFloat(raw.replace(/,/g, ""));
    if (!Number.isFinite(target) || target === 0) return;
    const decimals = (raw.split(".")[1] || "").length;
    const format = new Intl.NumberFormat("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const at = text.indexOf(raw);
    const before = text.slice(0, at);
    const after = text.slice(at + raw.length);
    const counter = { value: 0 };
    // Show zero straight away, so the final amount never flashes before the count starts
    let written = before + format.format(0) + after;
    node.textContent = written;
    gsap.to(counter, {
      value: target,
      duration: 0.8,
      delay,
      ease: "power3.out",
      onUpdate() {
        if (node.textContent !== written) return this.kill(); // the page re-rendered it
        written = before + format.format(counter.value) + after;
        node.textContent = written;
      },
      onComplete() {
        if (node.textContent === written) node.textContent = text; // exact original text
      },
    });
  }

  /* ---------- Charts ---------- */

  // Entrance only: state changes crossfade instead of replaying this (see watchChanges)
  function drawChart() {
    // Dashboard line chart: wipe in from the left
    $$("#chart svg").forEach((svg) =>
      gsap.fromTo(svg, { clipPath: "inset(0% 100% 0% 0%)" }, {
        clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power3.inOut", clearProps: "clipPath",
      }));
    // The "so far" marker and its tooltip appear once the line reaches them
    const marker = $$("#chart .guide, #chart .dot, #chart .tooltip");
    if (marker.length) gsap.fromTo(marker, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35, delay: 0.75, ease: "power2.out", clearProps: CLEAR });
    // Dashboard spending columns rise from the baseline
    const cols = $$(".col-fill");
    if (cols.length) gsap.fromTo(cols, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.9, ease: EASE, stagger: 0.06, delay: 0.15, clearProps: CLEAR });
    // Monthly review: bars grow from the baseline
    const bars = $$(".year-fill");
    if (bars.length) {
      gsap.fromTo(bars, { scaleY: 0, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.8, ease: EASE, stagger: 0.03, clearProps: CLEAR });
      gsap.fromTo($$(".year-value"), { autoAlpha: 0, y: vw(0.4) }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.03, delay: 0.3, clearProps: CLEAR });
    }
  }

  /* ---------- Entrances ---------- */

  const COUNT_TARGETS = [".headline data.num", ".tiles data.num", ".stats data.num", ".totals data.num", ".hero data.num", ".net data.num", ".kpis data.num"].join(",");

  // Every entrance goes from a stated start to an explicit, fully visible end and then
  // clears its inline styles, so a skipped or throttled frame can never leave content hidden.
  const AT_REST = { autoAlpha: 1, x: 0, y: 0, xPercent: 0, yPercent: 0, rotate: 0, scale: 1, filter: "blur(0px)" };
  const CLEAR = "opacity,visibility,transform,translate,rotate,scale,filter";
  function enter(tl, targets, from, vars, position) {
    const list = (typeof targets === "string" ? $$(targets) : targets).filter(Boolean);
    if (!list.length) return tl;
    const to = {};
    Object.keys(from).forEach((key) => { to[key] = AT_REST[key]; });
    return tl.fromTo(list, from, { ...to, ...vars, clearProps: CLEAR }, position);
  }

  /* ---------- Scroll ---------- */

  // Blocks below the first screen rise in as they scroll into view, a few at a time.
  function revealOnScroll(nodes) {
    if (!nodes.length) return;
    gsap.set(nodes, { autoAlpha: 0, y: vw(2) });
    ScrollTrigger.batch(nodes, {
      start: "top 96%",
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.08, overwrite: true, clearProps: CLEAR });
        // Money in a block counts up as the block arrives
        batch.forEach((block, i) =>
          $$("data, .num", block).slice(0, 20).forEach((node) => countUp(node, 0.15 + i * 0.08)));
      },
    });
  }

  // Headings like "Overdue <span>1</span>" or "Thursday 3 Dec <span>+RM 131.50</span>":
  // wrap only the leading words, in one group so flex layouts keep their spacing. The
  // words stay real text, so screen readers read the heading as before.
  function splitLeadingWords(heading) {
    const first = heading.firstChild;
    if (!first || !first.textContent.trim()) return [];
    // "<span>Thursday 3 Dec</span><span>+RM 131.50</span>": split inside the plain first span
    const isPlainSpan = first.nodeType === Node.ELEMENT_NODE && first.tagName === "SPAN" && !first.children.length;
    if (first.nodeType !== Node.TEXT_NODE && !isPlainSpan) return [];
    const group = document.createElement("span");
    const inners = [];
    first.textContent.trim().split(/\s+/).forEach((word, i) => {
      if (i) group.append(" ");
      const mask = document.createElement("span");
      mask.className = "split-mask";
      const inner = document.createElement("span");
      inner.textContent = word; // textContent only: never parse markup
      mask.append(inner);
      group.append(mask);
      inners.push(inner);
    });
    if (isPlainSpan) {
      first.replaceChildren(...group.childNodes); // keep the span and its classes
    } else {
      if (/\s$/.test(first.textContent)) group.append(" ");
      heading.replaceChild(group, first);
    }
    return inners;
  }

  // Section and card headings rise word by word as each one scrolls into view (on load
  // for the ones already on screen). Any the page entrance already animates are skipped.
  const SCROLL_HEADINGS = "main h2, main h3";
  function headingsOnScroll() {
    $$(SCROLL_HEADINGS)
      .filter((heading) => shown(heading) && !heading.matches(".sr-only") &&
        !heading.closest("dialog, .top, .verdict, .features-header, [data-blur], [hidden]"))
      .forEach((heading) => {
        const words = heading.children.length ? splitLeadingWords(heading) : split(heading);
        if (!words.length) return;
        gsap.fromTo(words, { yPercent: 110 }, {
          yPercent: 0, duration: 0.8, ease: EASE, stagger: 0.05, clearProps: CLEAR,
          scrollTrigger: { trigger: heading, start: "top 94%", once: true },
        });
      });
  }

  function appIntro() {
    let firstVisit = true;
    try {
      firstVisit = !sessionStorage.getItem("ft-app-seen");
      sessionStorage.setItem("ft-app-seen", "1");
    } catch {
      /* storage blocked: animate the sidebar every time */
    }

    const tl = gsap.timeline({ defaults: { ease: EASE } });
    if (firstVisit) {
      enter(tl, unique([document.querySelector(".sidebar .logo"), ...$$(".nav-list li"), document.querySelector(".bar-tools")].filter(Boolean)),
        { autoAlpha: 0, y: -vw(0.8) }, { duration: 0.7, stagger: 0.04 }, 0);
    }
    enter(tl, $$("main"), { autoAlpha: 0, y: vw(0.8) }, { duration: 0.6 }, 0);
    enter(tl, split(document.querySelector("main h1")), { yPercent: 110 }, { duration: 0.9, stagger: 0.06 }, 0.08);
    enter(tl, unique($$(".top > :not(h1)")), { autoAlpha: 0, y: -vw(0.5) }, { duration: 0.6, stagger: 0.05 }, 0.15);

    const allBlocks = unique($$([
      ".notice:not([hidden])", ".month-tabs", ".compare", ".filters", ".outside", ".net", ".verdict",
      ".stats > li", ".totals > li", ".hero > li", ".kpis > li", ".card", ".envelopes > li",
      ".days > *", ".timeline > *", ".settings .tabs", ".panel:not([hidden]) > *",
    ].join(",")));
    const later = allBlocks.filter(belowFold);
    const blocks = allBlocks.filter((node) => !later.includes(node));
    const isLater = (node) => later.some((block) => block.contains(node));
    enter(tl, blocks, { autoAlpha: 0, y: vw(1.4) }, { duration: 0.8, stagger: Math.min(0.06, 0.6 / (blocks.length || 1)) }, 0.2);
    enter(tl, unique($$(".card tbody tr")).filter((row) => !isLater(row)), { autoAlpha: 0, x: -vw(0.6) }, { duration: 0.6, stagger: 0.03 }, 0.45);
    enter(tl, split(document.querySelector(".verdict h2"), true), { yPercent: 105, rotate: 6 }, { duration: 1, stagger: 0.05 }, 0.35);

    $$(COUNT_TARGETS).filter((node) => shown(node) && !isLater(node))
      .forEach((node, i) => countUp(node, 0.3 + Math.min(i * 0.05, 0.25)));

    revealOnScroll(later);
    const chart = document.getElementById("chart");
    if (chart && isLater(chart)) {
      // Below the fold (phones): draw the chart when its card scrolls in
      ScrollTrigger.create({ trigger: chart, start: "top 96%", once: true, onEnter: () => drawChart() });
    } else {
      tl.add(() => drawChart(), 0.3);
    }
  }

  function landingIntro() {
    const tl = gsap.timeline({ defaults: { ease: EASE } });
    enter(tl, ".site-header", { autoAlpha: 0, y: -vw(1) }, { duration: 0.8 }, 0);
    // The misty photo settles from a slow zoom while the headline comes into focus
    enter(tl, ".stage-photo", { autoAlpha: 0, scale: 1.12 }, { duration: 2.4, ease: "power2.out" }, 0);
    enter(tl, blurWords(document.querySelector(".hero h1")), BLUR_FROM(), { duration: 1.2, stagger: 0.08 }, 0.2);
    enter(tl, ".hero-lead", { autoAlpha: 0, y: vw(1) }, { duration: 0.9 }, 0.7);
    enter(tl, ".hero-actions > *", { autoAlpha: 0, y: vw(1) }, { duration: 0.8, stagger: 0.08 }, 0.8);
    enter(tl, ".hero-points li", { autoAlpha: 0, y: vw(0.6) }, { duration: 0.7, stagger: 0.07 }, 0.95);

    // Focal moment: the product window rises into focus over the rocks, then its sheet
    // fills in. On short screens it waits until it is scrolled to, so it isn't missed.
    const appWindow = document.querySelector(".app-window");
    const onScroll = Boolean(appWindow) && belowFold(appWindow);
    const pt = onScroll
      ? gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: appWindow, start: "top 88%", once: true } })
      : tl;
    const at = onScroll ? 0 : 0.95;
    enter(pt, ".product .tabs", { autoAlpha: 0, y: vw(1) }, { duration: 0.8 }, at);
    // No blur here: blurring the whole window (which has its own backdrop blur) over a photo is too heavy
    enter(pt, ".app-window", { autoAlpha: 0, y: vw(6), scale: 0.94 }, { duration: 1.4 }, at + 0.05);
    fillSheet(pt, at + 0.5); // rows start hidden, so the blurred window never shows a full sheet first

    if (!ScrollTrigger) return;
    // The photo (with its fade) drifts slower than the page and fades out as the hero
    // scrolls away, so the pinned product slider always sits on plain mist
    const backdrop = document.querySelector(".stage-backdrop");
    if (backdrop) {
      gsap.fromTo(backdrop, { yPercent: 0, autoAlpha: 1 }, {
        yPercent: 12, autoAlpha: 0, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
      });
    }
    productSlider();
    blurHeadingsOnScroll();
    featureCards();
    spotlight();
    networkMap();
    currencyArc();
    closingScene();
    revealOnScroll(unique($$(".features-header p, .feature-list > li, .net-facts > li, .arc-pill, .cur-text, .closing .btn, .site-footer")));
  }

  // Section headlines come into focus word by word as they scroll into view
  function blurHeadingsOnScroll() {
    $$("main [data-blur]").filter((heading) => !heading.closest(".hero") && shown(heading)).forEach((heading) => {
      const words = blurWords(heading);
      if (!words.length) return;
      gsap.fromTo(words, BLUR_FROM(), {
        ...AT_REST, duration: 1.1, ease: EASE, stagger: 0.07, clearProps: CLEAR,
        scrollTrigger: { trigger: heading, start: "top 85%", once: true },
      });
    });
  }

  // Feature cards: the blurred photo settles, the glass card rises and its bars fill
  function featureCards() {
    $$(".feature").forEach((feature) => {
      const tl = gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: feature, start: "top 82%", once: true } });
      tl.fromTo($$(".glass-photo", feature), { scale: 1.35, filter: "blur(" + vw(1.4) + "px) saturate(1.1)" },
        { scale: 1.12, filter: "blur(" + vw(0.45) + "px) saturate(1.1)", duration: 1.6, ease: "power3.out", clearProps: "transform,filter" }, 0);
      enter(tl, $$(".glass-card", feature), { autoAlpha: 0, y: vw(3) }, { duration: 1.1 }, 0.25);
      tl.fromTo($$(".glass-fill", feature), { scaleX: 0 }, { scaleX: 1, duration: 1.1, stagger: 0.08, clearProps: "transform" }, 0.55);
    });
  }

  // Pinned scene: the card sharpens out of the blur, its chart draws, and two chips fly in
  function spotlight() {
    const section = document.querySelector(".spotlight");
    const stage = section && section.querySelector(".spot-stage");
    if (!stage) return;
    const header = document.querySelector(".site-header");
    const headerHeight = () => (header ? header.offsetHeight : 0);
    // Pin the whole section (heading included) centred under the header when it fits;
    // on short screens centre the stage instead and let the heading sit above the fold
    function pinStart() {
      const top = headerHeight();
      const room = window.innerHeight - top;
      const height = section.offsetHeight;
      if (height <= room) return "top " + (top + (room - height) / 2) + "px";
      const stageMiddle = stage.offsetTop - section.offsetTop + stage.offsetHeight / 2;
      return "top " + (top + room / 2 - stageMiddle) + "px";
    }
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: section,
        pin: true,
        start: pinStart,
        end: () => "+=" + window.innerHeight * 1.1,
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });
    tl.fromTo(".spot-wood", { scale: 1.25, xPercent: -4 }, { scale: 1, xPercent: 0, duration: 1 }, 0)
      .fromTo(".spot-card", { scale: 0.86 }, { scale: 1, duration: 0.55 }, 0)
      // Only the photo inside blurs (one small image), not the whole card
      .fromTo(".spot-moss", { scale: 1.35, filter: "blur(" + vw(1.6) + "px) brightness(0.85)" },
        { scale: 1.08, filter: "blur(" + vw(0.3) + "px) brightness(0.85)", duration: 0.8 }, 0)
      .fromTo(".spot-ui > :not(.spot-list)", { autoAlpha: 0, y: vw(1.5) }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.06 }, 0.2)
      .fromTo(".spot-line path", { strokeDashoffset: 1, strokeDasharray: 1 }, { strokeDashoffset: 0, duration: 0.4 }, 0.3)
      .fromTo(".spot-list li", { autoAlpha: 0, x: -vw(1) }, { autoAlpha: 1, x: 0, duration: 0.2, stagger: 0.07 }, 0.4)
      .fromTo(".spot-chip-a", { autoAlpha: 0, x: -vw(6), y: vw(2) }, { autoAlpha: 1, x: 0, y: 0, duration: 0.35, ease: "power2.out" }, 0.55)
      .fromTo(".spot-chip-b", { autoAlpha: 0, x: vw(6), y: -vw(2) }, { autoAlpha: 1, x: 0, y: 0, duration: 0.35, ease: "power2.out" }, 0.65)
      .to({}, { duration: 0.25 }); // a short hold before the page moves on
    // The month's total counts up as the card arrives
    ScrollTrigger.create({
      trigger: stage, start: "top 80%", once: true,
      onEnter: () => $$(".spot-total data, .spot-chip data").forEach((node) => countUp(node, 0.2)),
    });
  }

  // Network map: lines draw out from the core as you scroll, then the pages appear
  function networkMap() {
    const map = document.querySelector(".net-map");
    if (!map) return;
    gsap.fromTo(".net-lines", { "--drawn": 0 }, {
      "--drawn": 1, ease: "none",
      scrollTrigger: { trigger: map, start: "top 80%", end: "center 55%", scrub: 0.6 },
    });
    const tl = gsap.timeline({ defaults: { ease: EASE }, scrollTrigger: { trigger: map, start: "top 75%", once: true } });
    // Children only: the core and nodes keep their own centring transform
    enter(tl, $$(".net-core > *"), { autoAlpha: 0, y: vw(0.8) }, { duration: 0.8, stagger: 0.06 }, 0);
    enter(tl, $$(".net-node"), { autoAlpha: 0 }, { duration: 0.6, stagger: 0.08 }, 0.3);
    enter(tl, $$(".net-node .icon"), { scale: 0.4 }, { duration: 0.9, stagger: 0.08, ease: "back.out(1.8)" }, 0.3);
  }

  // Currency arc turns with the scroll; the symbols counter-turn to stay upright
  function currencyArc() {
    const ring = document.querySelector(".arc-ring");
    if (!ring) return;
    gsap.fromTo(ring, { "--spin": "-40deg" }, {
      "--spin": "40deg", ease: "none",
      scrollTrigger: { trigger: ".currencies", start: "top bottom", end: "bottom top", scrub: 0.5 },
    });
  }

  // Closing: the foggy stones ease back as the section scrolls into place
  function closingScene() {
    const photo = document.querySelector(".closing-photo");
    if (!photo) return;
    gsap.fromTo(photo, { scale: 1.18 }, {
      scale: 1, ease: "none",
      scrollTrigger: { trigger: ".closing", start: "top bottom", end: "bottom bottom", scrub: true },
    });
  }

  // Landing product tabs as a scroll slider, on every screen size: the section pins under
  // the header, each tab's line fills as you scroll through its slide, and a full line moves
  // on to the next slide. Picking a tab scrolls to its slide, so tabs and scroll always agree.
  function productSlider() {
    const section = document.querySelector(".product");
    const tabList = section && section.querySelector(".tabs");
    const appWindow = section && section.querySelector(".app-window");
    const tabs = tabList ? $$(".tab", tabList) : [];
    if (tabs.length < 2 || !appWindow) return;
    const header = document.querySelector(".site-header");
    const headerHeight = () => (header ? header.offsetHeight : 0);
    const room = () => window.innerHeight - headerHeight();

    // Sizes are in vw, so on wide or short screens the window can be taller than the space
    // under the header. Rather than turning the slider off there, shrink the window (CSS zoom)
    // until the tabs and the whole window fit. `needed` is the height they take once fitted.
    // Distance from the top of the section, adding up offsets through any positioned wrappers
    // (offsets, not screen positions, so the entrance's transforms don't skew them)
    const topIn = (node) => {
      let top = 0;
      for (let el = node; el && el !== section; el = el.offsetParent) top += el.offsetTop;
      return top;
    };
    let needed = 0;
    function fit() {
      appWindow.style.zoom = "";
      const above = topIn(appWindow) - topIn(tabList); // the tabs and the gap under them
      const height = appWindow.offsetHeight;
      const space = room() - vw(2) - above; // keep a little air below the window
      const scale = Math.min(1, Math.max(0.5, space / height));
      if (scale < 1) appWindow.style.zoom = scale.toFixed(3);
      needed = above + height * scale;
    }

    // Phones: the tab row scrolls sideways, so keep the current tab in view
    function showTab(tab) {
      if (tabList.scrollWidth <= tabList.clientWidth) return;
      const left = tab.offsetLeft - tabList.offsetLeft - (tabList.clientWidth - tab.offsetWidth) / 2;
      tabList.scrollTo({ left, behavior: reduced() ? "auto" : "smooth" });
    }

    const selectedIndex = () => tabs.findIndex((tab) => tab.getAttribute("aria-selected") === "true");
    let current = Math.max(selectedIndex(), 0);
    tabList.classList.add("is-scrubbed");
    fit();
    ScrollTrigger.addEventListener("refreshInit", fit); // re-fit before every re-measure (resize, fonts)

    const trigger = ScrollTrigger.create({
      trigger: section,
      pin: true,
      refreshPriority: 1, // measure the pin first, so triggers further down account for its space
      invalidateOnRefresh: true,
      // Centre the tabs and window in the space under the sticky header
      start: () => "top " + (headerHeight() + Math.max(0, (room() - needed) / 2) - topIn(tabList)) + "px",
      end: () => "+=" + window.innerHeight * 0.6 * tabs.length,
      onUpdate(self) {
        const position = self.progress * tabs.length;
        tabs.forEach((tab, i) => tab.style.setProperty("--progress", String(Math.min(1, Math.max(0, position - i)))));
        const index = Math.min(tabs.length - 1, Math.floor(position));
        if (index !== current) {
          current = index;
          tabs[index].click(); // the page's own tab code swaps the slide
          fit(); // slides differ in height
          showTab(tabs[index]);
        }
      },
    });

    // A click or arrow key picked another tab: scroll to the start of its slide
    const observer = new MutationObserver(() => {
      const picked = selectedIndex();
      if (picked < 0 || picked === current) return;
      current = picked;
      fit();
      showTab(tabs[picked]);
      const top = trigger.start + ((trigger.end - trigger.start) * (picked + 0.02)) / tabs.length;
      window.scrollTo({ top, behavior: reduced() ? "auto" : "smooth" });
    });
    observer.observe(tabList, { subtree: true, attributes: true, attributeFilter: ["aria-selected"] });
  }

  // Landing product sheet: rows cascade in and their amounts count up.
  // On the intro it joins the main timeline at `at`; on a tab change it plays at once.
  function fillSheet(tl = gsap.timeline({ defaults: { ease: EASE } }), at = 0) {
    const panel = document.getElementById("product-panel");
    if (!panel) return;
    const rows = unique($$("tr, li, .sheet-meta > *", panel));
    enter(tl, rows, { autoAlpha: 0, y: vw(0.5) }, { duration: 0.5, stagger: Math.min(0.04, 0.4 / (rows.length || 1)) }, at);
    // Start counting when the timeline reaches the rows (it may be waiting for a scroll)
    tl.add(() => $$("td", panel).forEach((cell, i) => countUp(cell, 0.1 + Math.min(i * 0.01, 0.2))), at);
  }

  /* ---------- State changes ---------- */

  // Areas a page re-renders on clicks (tabs, filters, month pickers, toggles)
  const LIVE_AREAS = [
    "#chart", "#ring-body", "#stats", "#tx-body", "#debts-body", "#days", "#totals", "#envelopes", "#hero",
    "#timeline", "#net", "#balances", "#verdict", "#kpis", "#budget-body", "#year", "#counts", "#product-panel",
  ];

  function watchChanges() {
    const pending = new Set();
    let frame = 0;
    // Routine state changes stay short (about 0.3s) and never replay the entrance:
    // no wipe, no counting from zero, and the old content is never blanked first.
    const flush = () => {
      frame = 0;
      const calm = reduced(); // the Settings switch can change during a visit
      pending.forEach((area) => {
        const kids = unique([...area.children]);
        gsap.killTweensOf(kids);
        if (calm) return; // the new content is already in place
        if (area.id === "product-panel") return fillSheet();
        const typing = document.activeElement && document.activeElement.matches("input, textarea");
        if (typing || area.id === "chart" || area.id === "year") {
          // Charts and live search results crossfade in place, without movement
          gsap.fromTo(kids, { autoAlpha: 0.35 }, { autoAlpha: 1, duration: 0.3, ease: "power2.out", overwrite: true, clearProps: CLEAR });
          return;
        }
        gsap.fromTo(kids, { autoAlpha: 0, y: vw(0.5) }, {
          autoAlpha: 1, y: 0, duration: 0.3, ease: EASE, stagger: Math.min(0.03, 0.15 / (kids.length || 1)), overwrite: true, clearProps: CLEAR,
        });
      });
      pending.clear();
    };
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        const area = record.target.closest ? record.target.closest(LIVE_AREAS.join(",")) : null;
        if (area && record.target === area) pending.add(area);
      });
      if (pending.size && !frame) frame = requestAnimationFrame(flush);
    });
    LIVE_AREAS.forEach((selector) => {
      const area = document.querySelector(selector);
      if (area) observer.observe(area, { childList: true });
    });

    // Settings tabs: the newly shown panel settles in
    $$(".panel").forEach((panel) =>
      new MutationObserver(() => {
        if (panel.hidden || reduced()) return;
        gsap.fromTo(unique([...panel.children]), { autoAlpha: 0, y: vw(0.5) }, {
          autoAlpha: 1, y: 0, duration: 0.3, ease: EASE, stagger: 0.03, overwrite: true, clearProps: CLEAR,
        });
      }).observe(panel, { attributes: true, attributeFilter: ["hidden"] }));
  }

  /* ---------- Leaving ---------- */

  function fadeOutOnLeave() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (!link || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !url.pathname.endsWith(".html") || url.pathname === location.pathname) return;
      if (reduced()) return; // turned on during this visit: leave straight away
      event.preventDefault();
      const go = () => location.assign(url.href);
      const leaving = isLanding ? $$("body > header, body > main, body > footer") : $$("main");
      gsap.to(leaving, { autoAlpha: 0, y: -vw(0.6), duration: 0.22, ease: "power2.in", onComplete: go });
      setTimeout(go, 500); // never get stuck if the tween is interrupted
    });
    // Back/forward cache restores the faded page: put it back
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) gsap.set($$("body > header, body > main, main"), { clearProps: "opacity,visibility,transform" });
    });
  }

  /* ---------- Start ---------- */

  try {
    if (reduced()) {
      // Fewer, gentler animations: a short fade, no movement or counting
      gsap.fromTo(isLanding ? $$("body > header, body > main") : $$("main"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "power1.out", clearProps: CLEAR });
    } else {
      if (isLanding) landingIntro();
      else appIntro();
      if (ScrollTrigger) headingsOnScroll();
      watchChanges();
      fadeOutOnLeave();
    }
  } catch (error) {
    console.error(error); // motion is optional: never block the page
  } finally {
    reveal();
  }
})();
