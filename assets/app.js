(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Live GitHub stars fetch (no fabricated fallback count)
  const starNodes = document.querySelectorAll('[data-github-stars]');
  if (starNodes.length > 0) {
    fetch('https://api.github.com/repos/dwip-the-dev/unloved', {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || typeof data.stargazers_count !== 'number') return;
        const formatted = data.stargazers_count.toLocaleString('en-US');
        starNodes.forEach((node) => {
          node.textContent = `star (${formatted})`;
        });
      })
      .catch(() => {
        // Keep honest "star on github" fallback label when offline or rate-limited
      });
  }

  // 2. Copy buttons (1.4s tick confirmation)
  const COPY_ICON =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><rect x="5" y="5" width="8" height="8"/><path d="M3 11V3h8"/></svg>';
  const TICK_ICON =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg>';

  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.innerHTML = COPY_ICON;
    btn.addEventListener('click', () => {
      const well = btn.closest('[data-well]');
      const activePanel = well
        ? well.querySelector('[role="tabpanel"]:not([hidden]) code')
        : null;
      const text = activePanel
        ? activePanel.textContent.trim()
        : (btn.getAttribute('data-copy-target') || '').trim();
      if (!text) return;

      const markCopied = () => {
        btn.setAttribute('data-copied', 'true');
        btn.setAttribute('aria-label', 'Copied');
        btn.innerHTML = TICK_ICON;
        window.setTimeout(() => {
          btn.removeAttribute('data-copied');
          btn.setAttribute('aria-label', 'Copy command');
          btn.innerHTML = COPY_ICON;
        }, 1400);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(() => {});
      } else {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          markCopied();
        } finally {
          area.remove();
        }
      }
    });
  });

  // 3. Tabbed command well with keyboard navigation
  document.querySelectorAll('[data-well]').forEach((well) => {
    const tabs = Array.from(well.querySelectorAll('[role="tab"]'));
    const panels = Array.from(well.querySelectorAll('[role="tabpanel"]'));
    const selectTab = (index) => {
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.setAttribute('tabindex', on ? '0' : '-1');
      });
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
      });
    };
    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectTab(idx));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = (idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          selectTab(next);
          tabs[next].focus();
        }
      });
    });
  });

  // 4. Compatibility matrix filter buttons
  const filterGroup = document.querySelector('[data-filter-group]');
  if (filterGroup) {
    const buttons = Array.from(filterGroup.querySelectorAll('[data-filter]'));
    const rows = Array.from(document.querySelectorAll('[data-app-row]'));
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-filter');
        buttons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        rows.forEach((row) => {
          const status = row.getAttribute('data-status') || '';
          const arch = row.getAttribute('data-arch') || '';
          const show =
            key === 'all' ||
            status === key ||
            arch === key;
          row.hidden = !show;
        });
      });
    });
  }

  // 4b. App list search + tier filter + max 5 per category ("view all") + pagination + pre-filled GitHub issue
  const appSearch = document.querySelector('[data-app-search]');
  const tierGroup = document.querySelector('[data-tier-group]');
  if (appSearch || tierGroup) {
    const MAX_PER_CATEGORY = 5;
    const PAGE_SIZE = 10;
    let activeTier = 'all';
    let currentPage = 1;

    const items = Array.from(document.querySelectorAll('[data-app-item]'));
    const sections = Array.from(document.querySelectorAll('[data-tier-section]'));
    const countEl = document.querySelector('[data-search-count]');
    const emptyBox = document.querySelector('[data-empty-request]');
    const queryLabel = document.querySelector('[data-query-label]');
    const issueLink = document.querySelector('[data-issue-link]');
    const pager = document.querySelector('[data-pager]');
    const pagePrev = document.querySelector('[data-page-prev]');
    const pageNext = document.querySelector('[data-page-next]');
    const pageInfo = document.querySelector('[data-page-info]');
    const tierBtns = tierGroup ? Array.from(tierGroup.querySelectorAll('[data-tier]')) : [];

    // Lazily attach a "view all (<n>)" button per tier section (shown when > MAX_PER_CATEGORY in "all" view)
    const moreButtons = new Map();
    sections.forEach((sec) => {
      const tier = sec.getAttribute('data-tier-section') || '';
      const wrap = document.createElement('div');
      wrap.className = 'tier-more';
      wrap.hidden = true;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn';
      btn.addEventListener('click', () => {
        activeTier = tier;
        currentPage = 1;
        tierBtns.forEach((b) =>
          b.setAttribute('aria-pressed', b.getAttribute('data-tier') === tier ? 'true' : 'false')
        );
        applyFilter();
        sec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      });
      wrap.appendChild(btn);
      sec.appendChild(wrap);
      moreButtons.set(tier, { wrap, btn });
    });

    const buildIssueUrl = (rawName) => {
      const clean = rawName.trim();
      const title = clean ? `App request: ${clean}` : 'App request: [App Name]';
      const body = [
        `**App name:** ${clean || '[App Name]'}`,
        '**Version / download link:** ',
        '**Architecture:** x86_64 / universal / arm64',
        '**What happens on Unloved:** Not tested yet',
        '',
        'Submitted from unloved-web app list.',
      ].join('\n');
      return `https://github.com/dwip-the-dev/unloved/issues/new?labels=app-request&title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    };

    const applyFilter = () => {
      const rawQuery = appSearch ? appSearch.value.trim() : '';
      const q = rawQuery.toLowerCase();
      const groupedMode = activeTier === 'all' && !q;

      // Reset all items hidden first
      items.forEach((item) => {
        item.hidden = true;
      });

      const matched = items.filter((item) => {
        const tier = item.getAttribute('data-tier') || '';
        const hay = `${item.getAttribute('data-search') || ''} ${item.textContent || ''}`.toLowerCase();
        const matchTier = activeTier === 'all' || tier === activeTier;
        const matchQuery = !q || hay.includes(q);
        return matchTier && matchQuery;
      });

      let totalPages = 1;

      if (groupedMode) {
        // Grouped overview: cap each tier at MAX_PER_CATEGORY and offer "view all (N)" when overflowed
        sections.forEach((sec) => {
          const tier = sec.getAttribute('data-tier-section') || '';
          const tierMatches = matched.filter((it) => (it.getAttribute('data-tier') || '') === tier);
          tierMatches.slice(0, MAX_PER_CATEGORY).forEach((it) => {
            it.hidden = false;
          });
          sec.hidden = tierMatches.length === 0;
          const more = moreButtons.get(tier);
          if (more) {
            const overflow = tierMatches.length > MAX_PER_CATEGORY;
            more.wrap.hidden = !overflow;
            if (overflow) {
              more.btn.textContent = `view all ${tier} (${tierMatches.length})`;
            }
          }
        });
        if (pager) pager.hidden = true;
      } else {
        // Filtered or search mode: hide "view all" buttons and paginate across matching results
        moreButtons.forEach(({ wrap }) => {
          wrap.hidden = true;
        });
        totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
        currentPage = Math.min(Math.max(1, currentPage), totalPages);
        const start = (currentPage - 1) * PAGE_SIZE;
        matched.slice(start, start + PAGE_SIZE).forEach((it) => {
          it.hidden = false;
        });
        sections.forEach((sec) => {
          sec.hidden = sec.querySelector('[data-app-item]:not([hidden])') === null;
        });
        if (pager) {
          pager.hidden = matched.length <= PAGE_SIZE;
          if (pageInfo) pageInfo.textContent = `page ${currentPage} of ${totalPages}`;
          if (pagePrev) pagePrev.disabled = currentPage <= 1;
          if (pageNext) pageNext.disabled = currentPage >= totalPages;
        }
      }

      if (countEl) {
        const base =
          matched.length === 1 ? '1 verified entry' : `${matched.length} verified entries`;
        countEl.textContent =
          !groupedMode && totalPages > 1
            ? `${base} (page ${currentPage} of ${totalPages})`
            : groupedMode
            ? `${base} (up to ${MAX_PER_CATEGORY} per tier)`
            : base;
      }

      if (emptyBox) {
        emptyBox.hidden = matched.length > 0;
        if (matched.length === 0) {
          if (queryLabel) queryLabel.textContent = rawQuery || 'this app';
          if (issueLink) issueLink.setAttribute('href', buildIssueUrl(rawQuery));
        }
      }
    };

    if (appSearch) {
      appSearch.addEventListener('input', () => {
        currentPage = 1;
        applyFilter();
      });
    }
    tierBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTier = btn.getAttribute('data-tier') || 'all';
        currentPage = 1;
        tierBtns.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
        applyFilter();
      });
    });
    if (pagePrev) {
      pagePrev.addEventListener('click', () => {
        if (currentPage > 1) {
          currentPage -= 1;
          applyFilter();
        }
      });
    }
    if (pageNext) {
      pageNext.addEventListener('click', () => {
        currentPage += 1;
        applyFilter();
      });
    }

    applyFilter();
  }

  // 5. One reveal observer (visible without JS via .js scoping)
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length > 0 && 'IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  // 6. Terminal session one-shot typer on view
  const sessions = document.querySelectorAll('[data-type-session]');
  sessions.forEach((pre) => {
    if (reduced || !('IntersectionObserver' in window)) return;
    const fullHTML = pre.innerHTML;
    const lines = fullHTML.split('\n');
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started) return;
        started = true;
        io.disconnect();
        let i = 0;
        pre.innerHTML = '';
        const tick = () => {
          i += 1;
          pre.innerHTML = lines.slice(0, i).join('\n') + (i < lines.length ? '\n<span class="caret" aria-hidden="true"></span>' : '');
          if (i < lines.length) {
            window.setTimeout(tick, i < 3 ? 110 : 48);
          }
        };
        tick();
      },
      { threshold: 0.25 }
    );
    io.observe(pre);
  });

  // 7. Fractured-heart glyph mosaic canvas (row-by-row resolve + cursor flare)
  const canvas = document.querySelector('[data-glyph-canvas]');
  if (canvas && Array.isArray(window.UNLOVED_GLYPH_ROWS)) {
    const ctx = canvas.getContext('2d');
    const rows = window.UNLOVED_GLYPH_ROWS;
    const phrase = window.UNLOVED_GLYPH_TEXT || 'unloved macos linux rust ';
    const numRows = rows.length;
    const numCols = rows[0].length;
    const cs = getComputedStyle(document.documentElement);
    const glyphPalette = [
      cs.getPropertyValue('--glyph-0').trim(),
      cs.getPropertyValue('--glyph-1').trim(),
      cs.getPropertyValue('--glyph-2').trim(),
      cs.getPropertyValue('--glyph-3').trim(),
      cs.getPropertyValue('--glyph-4').trim(),
      cs.getPropertyValue('--glyph-5').trim(),
      cs.getPropertyValue('--glyph-6').trim(),
      cs.getPropertyValue('--glyph-7').trim(),
    ];
    const accentColor = cs.getPropertyValue('--color-accent').trim();
    const paperColor = cs.getPropertyValue('--color-paper').trim();
    const fontFamily = cs.getPropertyValue('--font-display').trim() || '"Martian Mono", monospace';
    const noiseChars = '0123456789abcdef.:-+=*#';

    // Pre-assign stable symbol characters to every lit cell
    const cells = [];
    let pi = 0;
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < numCols; c++) {
        const level = Number(rows[r][c]);
        if (level <= 0) continue;
        const ch = phrase[pi % phrase.length];
        cells.push({
          r,
          c,
          level,
          ch: ch === ' ' ? '.' : ch,
          flare: 0,
        });
        pi++;
      }
    }

    let pointer = { x: -9999, y: -9999, active: false };
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cellW = 8;
    let cellH = 14;
    let startTime = performance.now();
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      cellW = width / numCols;
      cellH = height / numRows;
    };

      const draw = (now) => {
      const elapsed = now - startTime;
      const settleWave = reduced ? numRows + 10 : (elapsed / 650) * (numRows + 8);
      let needsMore = elapsed < 820 && !reduced;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = paperColor;
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const baseSize = Math.max(7.5, cellH * 0.64);
      const dimSize = Math.max(5.5, baseSize * 0.72);
      const flareRadius = Math.max(48, width * 0.14);

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];

        const cx = (cell.c + 0.5) * cellW;
        const cy = (cell.r + 0.5) * cellH;

        if (pointer.active && !reduced) {
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < flareRadius) {
            const target = 1 - dist / flareRadius;
            cell.flare = Math.max(cell.flare, target);
          }
        }
        if (cell.flare > 0.01) {
          cell.flare *= 0.91;
          needsMore = true;
        } else {
          cell.flare = 0;
        }

        const scanning = !reduced && Math.abs(cell.r - settleWave) < 1.8 && elapsed < 780;
        const isDim = cell.level <= 2 && cell.flare < 0.2 && !scanning;
        const fontSize =
          cell.flare > 0.25 || scanning
            ? baseSize * (1 + Math.max(cell.flare * 0.16, scanning ? 0.08 : 0))
            : isDim
            ? dimSize
            : baseSize;
        ctx.font = `${cell.flare > 0.35 || scanning || cell.level >= 7 ? 600 : 400} ${fontSize.toFixed(1)}px ${fontFamily}`;
        ctx.fillStyle = cell.flare > 0.32 || scanning ? accentColor : glyphPalette[cell.level - 1];
        ctx.fillText(cell.ch, cx, cy);
      }

      if (needsMore || pointer.active) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(draw);
    };

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      schedule();
    });

    canvas.addEventListener('pointerleave', () => {
      pointer.active = false;
      schedule();
    });

    window.addEventListener('resize', () => {
      resize();
      draw(performance.now());
    });

    resize();
    draw(performance.now());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        resize();
        schedule();
      });
    } else {
      schedule();
    }
  }
})();
