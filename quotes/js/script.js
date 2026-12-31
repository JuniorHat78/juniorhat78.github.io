(function () {
  let quotes = [];
  let current = 0;
  let currentModeIdx = 0;
  let isExpanded = false;
  const plotter = new window.QuotePlotter(document.getElementById("art-canvas"));

  const elText = document.getElementById("quote-text");
  const elAuthor = document.getElementById("quote-author");
  const elIndex = document.getElementById("plate-index");
  const elMode = document.getElementById("plate-mode");
  const elSeed = document.getElementById("plate-seed");
  const elExpand = document.getElementById("expand-btn");
  const elTheme = document.getElementById("theme-btn");
  const elOverlay = document.getElementById("index-overlay");
  const elList = document.getElementById("index-list");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getUrlIndex() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("q") ?? params.get("fact");
    if (raw === null) return null;
    const n = parseInt(raw, 10);
    return Number.isNaN(n) || n < 0 ? null : n;
  }

  function setUrlIndex(idx) {
    const url = new URL(window.location.href);
    url.searchParams.delete("fact");
    url.searchParams.set("q", String(idx));
    history.replaceState({}, "", url.pathname + url.search);
  }

  function setQuoteBody(q) {
    elText.innerHTML = "";
    if (isExpanded && Array.isArray(q.extended) && q.extended.length) {
      elText.classList.remove("is-long");
      elText.classList.add("is-expanded");
      q.extended.forEach((para) => {
        const p = document.createElement("p");
        p.textContent = para;
        elText.appendChild(p);
      });
      elExpand.textContent = "collapse";
    } else {
      elText.classList.remove("is-expanded");
      elText.classList.toggle("is-long", q.content.length > 220);
      elText.textContent = q.content;
      elExpand.textContent = "read full";
    }
  }

  function toggleExpand() {
    const q = quotes[current];
    if (!q || !Array.isArray(q.extended) || !q.extended.length) return;
    isExpanded = !isExpanded;
    elText.classList.add("is-fading");
    window.setTimeout(() => {
      setQuoteBody(q);
      elText.classList.remove("is-fading");
    }, 90);
  }

  function renderQuote(idx, updateUrl = true) {
    if (!quotes.length) return;
    current = ((idx % quotes.length) + quotes.length) % quotes.length;
    const q = quotes[current];
    isExpanded = false;
    if (updateUrl) setUrlIndex(current);

    const hasExtended = Array.isArray(q.extended) && q.extended.length > 0;
    elExpand.hidden = !hasExtended;

    elText.classList.add("is-fading");
    window.setTimeout(() => {
      setQuoteBody(q);
      elAuthor.textContent = "— " + q.author;
      elIndex.textContent = `${pad2(current + 1)} / ${pad2(quotes.length)}`;
      elText.classList.remove("is-fading");
    }, 90);

    const meta = plotter.plot(`${q.author}::${q.content}`, current);
    currentModeIdx = meta.modeIdx;
    elMode.textContent = meta.mode;
    elSeed.textContent = meta.hex;
    updateActiveIndexItem();
  }

  function randomQuote() {
    if (quotes.length <= 1) return;
    let next = current;
    while (next === current) {
      next = Math.floor(Math.random() * quotes.length);
    }
    renderQuote(next);
  }

  function buildIndex() {
    elList.innerHTML = "";
    quotes.forEach((q, i) => {
      const li = document.createElement("li");
      li.className = "index-item";
      li.dataset.idx = String(i);

      const num = document.createElement("span");
      num.className = "index-num";
      num.textContent = pad2(i + 1);

      const txt = document.createElement("span");
      txt.className = "index-quote";
      txt.textContent =
        q.content.length > 120 ? q.content.slice(0, 120).trimEnd() + "…" : q.content;

      const auth = document.createElement("span");
      auth.className = "index-author";
      auth.textContent = q.author;

      li.append(num, txt, auth);
      li.addEventListener("click", () => {
        closeIndex();
        renderQuote(i);
      });
      elList.appendChild(li);
    });
    updateActiveIndexItem();
  }

  function updateActiveIndexItem() {
    for (const item of elList.children) {
      item.classList.toggle("is-active", Number(item.dataset.idx) === current);
    }
  }

  function openIndex() {
    elOverlay.hidden = false;
  }

  function closeIndex() {
    elOverlay.hidden = true;
  }

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    elTheme.textContent = next === "dark" ? "paper" : "ink";
    try {
      localStorage.setItem("commonplace_theme", next);
    } catch (_) {}
    if (quotes[current]) {
      plotter.plot(`${quotes[current].author}::${quotes[current].content}`, current, currentModeIdx);
    }
  }

  async function init() {
    try {
      const saved = localStorage.getItem("commonplace_theme");
      if (saved === "light" || saved === "dark") {
        document.documentElement.dataset.theme = saved;
        elTheme.textContent = saved === "dark" ? "paper" : "ink";
      }
    } catch (_) {}

    const res = await fetch("facts/facts.json");
    const data = await res.json();
    quotes = data.facts || [];
    buildIndex();

    const initial = getUrlIndex();
    if (initial !== null && initial < quotes.length) {
      renderQuote(initial, false);
    } else {
      renderQuote(Math.floor(Math.random() * quotes.length), false);
    }

    document.getElementById("prev").addEventListener("click", () => renderQuote(current - 1));
    document.getElementById("next").addEventListener("click", () => renderQuote(current + 1));
    document.getElementById("rand").addEventListener("click", randomQuote);
    document.getElementById("replot-btn").addEventListener("click", () => {
      if (quotes[current]) {
        const meta = plotter.plot(
          `${quotes[current].author}::${quotes[current].content}`,
          current,
          currentModeIdx + 1
        );
        currentModeIdx = meta.modeIdx;
        elMode.textContent = meta.mode;
      }
    });
    document.getElementById("index-btn").addEventListener("click", openIndex);
    document.getElementById("index-close").addEventListener("click", closeIndex);
    elTheme.addEventListener("click", toggleTheme);
    elExpand.addEventListener("click", toggleExpand);

    window.addEventListener("keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!elOverlay.hidden) {
        if (e.key === "Escape" || e.key === "i" || e.key === "I") closeIndex();
        return;
      }
      if (e.key === "ArrowRight" || e.key === "j") renderQuote(current + 1);
      else if (e.key === "ArrowLeft" || e.key === "k") renderQuote(current - 1);
      else if (e.key === " ") {
        e.preventDefault();
        randomQuote();
      } else if (e.key === "i" || e.key === "I") openIndex();
      else if (e.key === "t" || e.key === "T") toggleTheme();
      else if (e.key === "r" || e.key === "R") {
        if (quotes[current]) {
          plotter.plot(`${quotes[current].author}::${quotes[current].content}`, current, currentModeIdx);
        }
      } else if (e.key === "e" || e.key === "E") toggleExpand();
    });

    // Touch swipe navigation on mobile
    let touchStartX = null;
    let touchStartY = null;
    window.addEventListener("touchstart", (e) => {
      if (!elOverlay.hidden || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener("touchend", (e) => {
      if (touchStartX === null || !elOverlay.hidden) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        renderQuote(dx < 0 ? current + 1 : current - 1);
      }
    }, { passive: true });
  }

  init();
})();
