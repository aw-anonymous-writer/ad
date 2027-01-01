(() => {
  'use strict';

  const currentScript = document.currentScript;
  const BASE_URL = (() => {
    if (currentScript && currentScript.src) {
      return currentScript.src.replace(/\/[^/?#]+(\?.*)?(#.*)?$/, '/');
    }
    return 'https://aw-anonymous-writer.github.io/ad/';
  })();

  const SUPPORTED_EXTS = ['png', 'jpg', 'jpeg', 'webp'];
  const PRIORITY_WEIGHT = 3;
  const MOBILE_MEDIA_QUERY = '(max-width: 767px)';

  function injectStyles() {
    if (document.getElementById('aw-ad-styles')) return;
    const style = document.createElement('style');
    style.id = 'aw-ad-styles';
    style.textContent = `
      .aw-ad {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        box-sizing: border-box;
      }
      .aw-ad-link {
        position: relative;
        display: block;
        max-width: 100%;
        text-decoration: none;
        color: inherit;
        border-radius: 8px;
        overflow: hidden;
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        box-sizing: border-box;
      }
      .aw-ad-link:hover {
        transform: translateY(-1px);
        box-shadow: 0 8px 24px rgba(2, 6, 23, 0.45);
      }
      .aw-ad-img {
        display: block;
        width: 100%;
        max-width: 100%;
        height: auto;
        object-fit: cover;
      }
      .aw-ad-pr {
        position: absolute;
        top: 6px;
        right: 6px;
        padding: 2px 6px;
        font-family: "Inter", "Noto Sans JP", sans-serif;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.2;
        letter-spacing: 0.06em;
        color: rgba(241, 245, 249, 0.92);
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 4px;
        pointer-events: none;
        z-index: 2;
      }
      .aw-ad-fallback {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        width: 100%;
        height: 100%;
        padding: 12px 16px;
        box-sizing: border-box;
        font-family: "Noto Sans JP", "Inter", sans-serif;
        color: #f1f5f9;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #172554 100%);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 8px;
      }
      .aw-ad-fallback--wide {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 10px 44px 10px 18px;
      }
      .aw-ad-fallback-text {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .aw-ad-fallback-title {
        font-size: 14px;
        font-weight: 700;
        color: #f8fafc;
        line-height: 1.35;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .aw-ad-fallback--box .aw-ad-fallback-title {
        font-size: 16px;
        white-space: normal;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
      }
      .aw-ad-fallback-copy {
        font-size: 12px;
        color: #cbd5e1;
        line-height: 1.5;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
      .aw-ad-fallback--box .aw-ad-fallback-copy {
        -webkit-line-clamp: 4;
      }
      .aw-ad-fallback-cta {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        align-self: flex-start;
        flex-shrink: 0;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 700;
        color: #0b1120;
        background: #38bdf8;
        border-radius: 999px;
        white-space: nowrap;
      }
      .aw-ad-fallback--wide .aw-ad-fallback-cta {
        align-self: center;
      }
      @media (max-width: 520px) {
        .aw-ad-fallback--wide {
          padding: 10px 14px;
        }
        .aw-ad-fallback--wide .aw-ad-fallback-cta {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  async function fetchJson(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return res.json();
  }

  // 画面幅に応じて実際に使うサイズを解決（スマホ時は 728x90 → 320x100 に自動切替）
  function resolveTargetSize(slot, isMobile) {
    const baseSize = String(slot.dataset.size || '300x250').trim().toLowerCase();
    const customMobile = (slot.dataset.mobileSize || '').trim().toLowerCase();

    let selected = baseSize;
    if (isMobile) {
      if (customMobile) {
        selected = customMobile;
      } else if (baseSize === '728x90' || baseSize === 'banner' || baseSize === 'auto') {
        selected = '320x100';
      }
    } else if (baseSize === 'banner' || baseSize === 'auto') {
      selected = '728x90';
    }

    const match = selected.match(/^(\d+)x(\d+)$/i);
    if (!match) return { width: 300, height: 250, label: '300x250' };
    return {
      width: Number(match[1]),
      height: Number(match[2]),
      label: `${match[1]}x${match[2]}`
    };
  }

  function buildImageCandidates(itemDir, sizeLabel, info) {
    const candidates = [];

    if (info && info.images && typeof info.images[sizeLabel] === 'string') {
      const custom = info.images[sizeLabel].trim();
      if (custom) {
        candidates.push(/^https?:\/\//i.test(custom) ? custom : `${itemDir}${custom}`);
      }
    }

    let preferredExt = '';
    if (info && typeof info.ext === 'string') {
      preferredExt = info.ext.trim().replace(/^\./, '').toLowerCase();
      if (preferredExt) {
        candidates.push(`${itemDir}${sizeLabel}.${preferredExt}`);
      }
    }

    SUPPORTED_EXTS.forEach((ext) => {
      if (ext !== preferredExt) {
        candidates.push(`${itemDir}${sizeLabel}.${ext}`);
      }
    });

    return Array.from(new Set(candidates));
  }

  function resolveFirstAvailableImage(urls) {
    return new Promise((resolve) => {
      let idx = 0;
      const tryNext = () => {
        if (idx >= urls.length) {
          resolve(null);
          return;
        }
        const url = urls[idx++];
        const img = new Image();
        img.onload = () => resolve(url);
        img.onerror = () => tryNext();
        img.src = url;
      };
      tryNext();
    });
  }

  function pickAdId(candidates, prioritySet, usedSet) {
    const unused = candidates.filter((id) => !usedSet.has(id));
    const pool = unused.length > 0 ? unused : candidates;
    if (pool.length === 0) return null;

    const weighted = [];
    pool.forEach((id) => {
      const weight = prioritySet.has(id) ? PRIORITY_WEIGHT : 1;
      for (let i = 0; i < weight; i++) {
        weighted.push(id);
      }
    });

    const picked = weighted[Math.floor(Math.random() * weighted.length)];
    usedSet.add(picked);
    return picked;
  }

  async function renderSlot(slot, adId, info, showPrBadge, isMobile) {
    const { width, height, label } = resolveTargetSize(slot, isMobile);

    // すでに同じID・同じサイズで描画済みなら再描画しない
    if (slot.dataset.renderedId === String(adId) && slot.dataset.renderedSize === label) {
      return;
    }

    const itemDir = `${BASE_URL}items/${adId}/`;
    const candidates = buildImageCandidates(itemDir, label, info);
    const imageUrl = await resolveFirstAvailableImage(candidates);

    const link = document.createElement('a');
    link.className = 'aw-ad-link';
    link.href = info.url || '#';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.width = `${width}px`;

    if (imageUrl) {
      const img = document.createElement('img');
      img.className = 'aw-ad-img';
      img.src = imageUrl;
      img.alt = info.title || 'おすすめ作品';
      img.width = width;
      img.height = height;
      img.loading = 'lazy';
      link.appendChild(img);
    } else {
      const isWide = width / height >= 2;
      link.style.minHeight = `${height}px`;

      const fallback = document.createElement('div');
      fallback.className = `aw-ad-fallback ${isWide ? 'aw-ad-fallback--wide' : 'aw-ad-fallback--box'}`;
      fallback.style.minHeight = `${height}px`;

      const textWrap = document.createElement('div');
      textWrap.className = 'aw-ad-fallback-text';

      const titleEl = document.createElement('div');
      titleEl.className = 'aw-ad-fallback-title';
      titleEl.textContent = info.title || 'おすすめ作品をチェック';

      const copyEl = document.createElement('div');
      copyEl.className = 'aw-ad-fallback-copy';
      copyEl.textContent = info.copy || '';

      textWrap.appendChild(titleEl);
      if (info.copy) textWrap.appendChild(copyEl);

      const cta = document.createElement('span');
      cta.className = 'aw-ad-fallback-cta';
      cta.textContent = '詳しく見る →';

      fallback.appendChild(textWrap);
      fallback.appendChild(cta);
      link.appendChild(fallback);
    }

    if (showPrBadge) {
      const badge = document.createElement('span');
      badge.className = 'aw-ad-pr';
      badge.textContent = 'PR';
      link.appendChild(badge);
    }

    slot.innerHTML = '';
    slot.appendChild(link);
    slot.dataset.renderedId = String(adId);
    slot.dataset.renderedSize = label;
  }

  async function initAds() {
    const slots = Array.from(document.querySelectorAll('.aw-ad'));
    if (slots.length === 0) return;

    injectStyles();

    let meta;
    try {
      meta = await fetchJson(`${BASE_URL}meta.json`);
    } catch (err) {
      console.error('[AWL Ad] meta.json の読み込みに失敗しました:', err);
      return;
    }

    const totalCount = Number(meta.totalCount) || 0;
    if (totalCount <= 0) return;

    const disabledSet = new Set((meta.disabledIds || []).map(Number));
    const prioritySet = new Set((meta.priorityIds || []).map(Number));
    const showPrBadge = meta.showPrBadge !== false;

    const validIds = [];
    for (let i = 1; i <= totalCount; i++) {
      if (!disabledSet.has(i)) validIds.push(i);
    }
    if (validIds.length === 0) return;

    const usedSet = new Set();
    const infoCache = new Map();
    const assignments = [];

    for (const slot of slots) {
      const pickedId = pickAdId(validIds, prioritySet, usedSet);
      if (!pickedId) continue;

      if (!infoCache.has(pickedId)) {
        try {
          infoCache.set(pickedId, await fetchJson(`${BASE_URL}items/${pickedId}/info.json`));
        } catch (err) {
          console.warn(`[AWL Ad] info.json の読み込みに失敗しました (ID: ${pickedId})`, err);
          infoCache.set(pickedId, { url: '#', title: '', copy: '' });
        }
      }
      assignments.push({ slot, adId: pickedId, info: infoCache.get(pickedId) });
    }

    const mq = window.matchMedia(MOBILE_MEDIA_QUERY);
    const renderAll = (isMobile) =>
      Promise.all(
        assignments.map(({ slot, adId, info }) =>
          renderSlot(slot, adId, info, showPrBadge, isMobile)
        )
      );

    await renderAll(mq.matches);

    // 画面幅がPC⇄スマホの境界をまたいだら同じ広告IDのままサイズだけ自動切替
    const handleChange = (e) => renderAll(e.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(handleChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAds, { once: true });
  } else {
    initAds();
  }
})();