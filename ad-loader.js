(() => {
  'use strict';

  const DEFAULT_BASE_URL = 'https://aw-anonymous-writer.github.io/ad/';
  const PRIORITY_WEIGHT = 3; // priorityIds に含まれる広告の出現倍率
  const DEFAULT_SIZE = '300x250';
  const STYLE_ID = 'aw-ad-injected-styles';

  // スクリプト自身の配置場所からベースURLを自動判定
  const BASE_URL = (() => {
    const currentScript = document.currentScript;
    if (currentScript && currentScript.src) {
      return currentScript.src.replace(/\/[^/]*$/, '/');
    }
    return DEFAULT_BASE_URL;
  })();

  // 広告用CSSを<head>に1度だけ注入
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .aw-ad {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
        max-width: 100%;
        box-sizing: border-box;
        margin: 0 auto;
      }

      .aw-ad *,
      .aw-ad *::before,
      .aw-ad *::after {
        box-sizing: border-box;
      }

      .aw-ad-slot {
        position: relative;
        display: inline-block;
        max-width: 100%;
        line-height: 0;
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 4px 16px rgba(2, 6, 23, 0.28);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }

      .aw-ad-slot:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 24px rgba(2, 6, 23, 0.38);
      }

      .aw-ad-link {
        display: block;
        text-decoration: none;
        color: inherit;
        max-width: 100%;
      }

      .aw-ad-link:focus-visible {
        outline: 2px solid #38bdf8;
        outline-offset: 2px;
        border-radius: 10px;
      }

      .aw-ad-img {
        display: block;
        max-width: 100%;
        height: auto;
        border: 0;
      }

      /* PRバッジ */
      .aw-ad-pr-badge {
        position: absolute;
        top: 6px;
        right: 6px;
        z-index: 3;
        pointer-events: none;
        padding: 2px 6px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Sans", sans-serif;
        font-size: 10px;
        font-weight: 700;
        line-height: 1.2;
        letter-spacing: 0.08em;
        color: rgba(248, 250, 252, 0.92);
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 4px;
        backdrop-filter: blur(4px);
      }

      /* 画像未用意時のCSSデザイン仮バナー */
      .aw-ad-fallback {
        position: relative;
        display: flex;
        width: 100%;
        max-width: 100%;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif;
        line-height: 1.45;
        color: #f8fafc;
        background:
          radial-gradient(circle at 12% 18%, rgba(56, 189, 248, 0.22), transparent 45%),
          radial-gradient(circle at 90% 85%, rgba(129, 140, 248, 0.22), transparent 50%),
          linear-gradient(135deg, #0f172a 0%, #1e293b 52%, #172554 100%);
        border: 1px solid rgba(148, 163, 184, 0.26);
        border-radius: 10px;
        overflow: hidden;
      }

      .aw-ad-fallback::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(120deg, transparent 30%, rgba(255, 255, 255, 0.05) 50%, transparent 70%);
        pointer-events: none;
      }

      .aw-ad-fallback-accent {
        flex-shrink: 0;
        background: linear-gradient(180deg, #38bdf8 0%, #818cf8 100%);
      }

      .aw-ad-fallback-body {
        position: relative;
        z-index: 1;
        display: flex;
        flex: 1;
        min-width: 0;
      }

      .aw-ad-fallback-text {
        min-width: 0;
        flex: 1;
      }

      .aw-ad-fallback-kicker {
        display: inline-block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #7dd3fc;
        margin-bottom: 3px;
      }

      .aw-ad-fallback-title {
        margin: 0;
        font-weight: 700;
        color: #ffffff;
        letter-spacing: 0.02em;
      }

      .aw-ad-fallback-copy {
        margin: 0;
        color: #cbd5e1;
      }

      .aw-ad-fallback-cta {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        flex-shrink: 0;
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 700;
        color: #0f172a;
        background: linear-gradient(135deg, #38bdf8 0%, #7dd3fc 100%);
        border-radius: 9999px;
        white-space: nowrap;
        box-shadow: 0 2px 10px rgba(56, 189, 248, 0.35);
        transition: filter 0.2s ease;
      }

      .aw-ad-slot:hover .aw-ad-fallback-cta {
        filter: brightness(1.08);
      }

      /* 仮バナー：728x90（PC横長バナー / スマホ自動適応） */
      .aw-ad-fallback--728x90 {
        width: 728px;
        min-height: 90px;
        flex-direction: row;
        align-items: stretch;
      }

      .aw-ad-fallback--728x90 .aw-ad-fallback-accent {
        width: 5px;
      }

      .aw-ad-fallback--728x90 .aw-ad-fallback-body {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 12px 22px 12px 18px;
      }

      .aw-ad-fallback--728x90 .aw-ad-fallback-title {
        font-size: 16px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .aw-ad-fallback--728x90 .aw-ad-fallback-copy {
        margin-top: 2px;
        font-size: 12px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* 仮バナー：320x100（スマホ横長バナー） */
      .aw-ad-fallback--320x100 {
        width: 320px;
        min-height: 100px;
        flex-direction: row;
        align-items: stretch;
      }

      .aw-ad-fallback--320x100 .aw-ad-fallback-accent {
        width: 4px;
      }

      .aw-ad-fallback--320x100 .aw-ad-fallback-body {
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        padding: 10px 36px 10px 14px;
      }

      .aw-ad-fallback--320x100 .aw-ad-fallback-title {
        font-size: 13px;
        display: -webkit-box;
        -webkit-line-clamp: 1;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .aw-ad-fallback--320x100 .aw-ad-fallback-copy {
        margin-top: 2px;
        font-size: 11px;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .aw-ad-fallback--320x100 .aw-ad-fallback-cta {
        display: none;
      }

      /* 仮バナー：300x250（汎用レクタングル） */
      .aw-ad-fallback--300x250 {
        width: 300px;
        min-height: 250px;
        flex-direction: column;
      }

      .aw-ad-fallback--300x250 .aw-ad-fallback-accent {
        width: 100%;
        height: 4px;
        background: linear-gradient(90deg, #38bdf8 0%, #818cf8 100%);
      }

      .aw-ad-fallback--300x250 .aw-ad-fallback-body {
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
        padding: 20px 18px 18px;
      }

      .aw-ad-fallback--300x250 .aw-ad-fallback-title {
        font-size: 17px;
        line-height: 1.4;
        margin-bottom: 8px;
      }

      .aw-ad-fallback--300x250 .aw-ad-fallback-copy {
        font-size: 13px;
        line-height: 1.6;
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .aw-ad-fallback--300x250 .aw-ad-fallback-cta {
        align-self: flex-start;
        padding: 8px 16px;
      }

      /* スマホ幅で728x90仮バナーが表示された場合の自動調整 */
      @media (max-width: 600px) {
        .aw-ad-fallback--728x90 {
          width: 100%;
        }

        .aw-ad-fallback--728x90 .aw-ad-fallback-body {
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
          padding: 12px 38px 12px 14px;
        }

        .aw-ad-fallback--728x90 .aw-ad-fallback-title,
        .aw-ad-fallback--728x90 .aw-ad-fallback-copy {
          white-space: normal;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .aw-ad-fallback--728x90 .aw-ad-fallback-title {
          font-size: 14px;
          -webkit-line-clamp: 2;
        }

        .aw-ad-fallback--728x90 .aw-ad-fallback-copy {
          font-size: 11px;
          -webkit-line-clamp: 2;
        }

        .aw-ad-fallback--728x90 .aw-ad-fallback-cta {
          padding: 5px 12px;
          font-size: 11px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // URLの安全性を検証（http / https のみ許可）
  function sanitizeUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '#';
    try {
      const parsed = new URL(rawUrl.trim(), window.location.href);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch (_) {
      // 不正なURLは無視
    }
    return '#';
  }

  // data-size 属性を解析（不正時はデフォルトサイズへ）
  function parseSize(rawSize) {
    const cleaned = typeof rawSize === 'string' ? rawSize.trim() : '';
    const match = cleaned.match(/^(\d+)x(\d+)$/);
    if (!match) {
      const [w, h] = DEFAULT_SIZE.split('x').map(Number);
      return { key: DEFAULT_SIZE, width: w, height: h };
    }
    return {
      key: cleaned,
      width: Number(match[1]),
      height: Number(match[2])
    };
  }

  // 抽選用の重み付き候補リストを生成
  function buildCandidatePool(meta) {
    const totalCount = Number(meta && meta.totalCount) || 0;
    const disabledSet = new Set(
      Array.isArray(meta && meta.disabledIds) ? meta.disabledIds.map(Number) : []
    );
    const prioritySet = new Set(
      Array.isArray(meta && meta.priorityIds) ? meta.priorityIds.map(Number) : []
    );

    const pool = [];
    for (let id = 1; id <= totalCount; id++) {
      if (disabledSet.has(id)) continue;
      pool.push({
        id,
        weight: prioritySet.has(id) ? PRIORITY_WEIGHT : 1
      });
    }
    return pool;
  }

  // 重み付きランダム抽選（同ページ内で重複しないIDを優先）
  function pickWeightedId(pool, usedIds) {
    let candidates = pool.filter((item) => !usedIds.has(item.id));
    if (candidates.length === 0) {
      candidates = pool;
    }
    if (candidates.length === 0) return null;

    const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const item of candidates) {
      rand -= item.weight;
      if (rand <= 0) {
        return item.id;
      }
    }
    return candidates[candidates.length - 1].id;
  }

  // CSSデザイン仮バナーのDOMを生成
  function createFallbackBanner(info, size) {
    const supportedModifier = ['728x90', '300x250', '320x100'].includes(size.key)
      ? size.key
      : DEFAULT_SIZE;

    const banner = document.createElement('div');
    banner.className = `aw-ad-fallback aw-ad-fallback--${supportedModifier}`;
    if (!['728x90', '300x250', '320x100'].includes(size.key)) {
      banner.style.width = `${size.width}px`;
      banner.style.minHeight = `${size.height}px`;
    }

    const accent = document.createElement('div');
    accent.className = 'aw-ad-fallback-accent';
    accent.setAttribute('aria-hidden', 'true');

    const body = document.createElement('div');
    body.className = 'aw-ad-fallback-body';

    const textWrap = document.createElement('div');
    textWrap.className = 'aw-ad-fallback-text';

    const kicker = document.createElement('span');
    kicker.className = 'aw-ad-fallback-kicker';
    kicker.textContent = 'PICK UP';

    const title = document.createElement('p');
    title.className = 'aw-ad-fallback-title';
    title.textContent = info.title || 'おすすめ作品';

    textWrap.appendChild(kicker);
    textWrap.appendChild(title);

    if (info.copy) {
      const copy = document.createElement('p');
      copy.className = 'aw-ad-fallback-copy';
      copy.textContent = info.copy;
      textWrap.appendChild(copy);
    }

    const cta = document.createElement('span');
    cta.className = 'aw-ad-fallback-cta';
    cta.textContent = '詳細を見る →';

    body.appendChild(textWrap);
    body.appendChild(cta);

    banner.appendChild(accent);
    banner.appendChild(body);

    return banner;
  }

  // 1つの広告枠を描画
  function renderAd(container, adId, info, size, showPrBadge) {
    const slot = document.createElement('div');
    slot.className = 'aw-ad-slot';

    if (showPrBadge) {
      const badge = document.createElement('span');
      badge.className = 'aw-ad-pr-badge';
      badge.textContent = 'PR';
      badge.setAttribute('aria-label', '広告');
      slot.appendChild(badge);
    }

    const link = document.createElement('a');
    link.className = 'aw-ad-link';
    link.href = sanitizeUrl(info.url);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', info.title ? `${info.title}（新しいタブで開く）` : '広告リンク（新しいタブで開く）');

    const img = document.createElement('img');
    img.className = 'aw-ad-img';
    img.alt = info.title || '広告バナー';
    img.width = size.width;
    img.height = size.height;
    img.loading = 'lazy';
    img.decoding = 'async';

    // 画像が存在しない・読み込み失敗時はCSS仮バナーへ自動フォールバック
    img.onerror = () => {
      img.onerror = null;
      const fallback = createFallbackBanner(info, size);
      link.replaceChild(fallback, img);
    };

    img.src = `${BASE_URL}items/${adId}/${size.key}.png`;

    link.appendChild(img);
    slot.appendChild(link);

    container.textContent = '';
    container.appendChild(slot);
    container.dataset.awAdLoaded = 'true';
  }

  // メイン初期化処理
  async function initAds() {
    const containers = Array.from(document.querySelectorAll('.aw-ad')).filter(
      (el) => el.dataset.awAdLoaded !== 'true'
    );
    if (containers.length === 0) return;

    injectStyles();

    let meta;
    try {
      const metaRes = await fetch(`${BASE_URL}meta.json`, { cache: 'no-cache' });
      if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status}`);
      meta = await metaRes.json();
    } catch (err) {
      console.warn('[AW-Ad] meta.json の読み込みに失敗しました:', err);
      return;
    }

    const pool = buildCandidatePool(meta);
    if (pool.length === 0) return;

    const showPrBadge = Boolean(meta.showPrBadge);
    const usedIds = new Set();
    const infoCache = new Map();

    const fetchInfo = (id) => {
      if (!infoCache.has(id)) {
        const promise = fetch(`${BASE_URL}items/${id}/info.json`, { cache: 'no-cache' })
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .catch((err) => {
            console.warn(`[AW-Ad] items/${id}/info.json の読み込みに失敗しました:`, err);
            return null;
          });
        infoCache.set(id, promise);
      }
      return infoCache.get(id);
    };

    await Promise.all(
      containers.map(async (container) => {
        const adId = pickWeightedId(pool, usedIds);
        if (adId === null) return;
        usedIds.add(adId);

        const info = await fetchInfo(adId);
        if (!info) return;

        const size = parseSize(container.dataset.size);
        renderAd(container, adId, info, size, showPrBadge);
      })
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAds, { once: true });
  } else {
    initAds();
  }
})();