// Pure HTML rendering components for PricePulse BF (zero external assets, crisp inline SVG).

import { computeDealScore, computeDiscountMetrics, formatUsd, VERDICT_META } from './scoring.js';

export function escHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderPriceMeterSvg(deal) {
  const m = computeDiscountMetrics(deal);
  const maxRef = Math.max(m.usual, deal.typicalStreetPrice || m.usual, m.sale, 1);
  const minRef = Math.min(m.sale * 0.85, m.usual * 0.4);
  const span = Math.max(1, maxRef - minRef);
  const pos = (v) => Math.max(4, Math.min(96, ((v - minRef) / span) * 100));

  const saleX = pos(m.sale);
  const streetX = pos(deal.typicalStreetPrice || m.usual);
  const usualX = pos(m.usual);

  const dotColor =
    deal.verdict === 'NEW_LOW'
      ? '#0b7a51'
      : deal.verdict === 'STRONG_DEAL'
      ? '#1754b0'
      : deal.verdict === 'ROUTINE_SALE'
      ? '#a86209'
      : '#8f1f32';

  return `
    <div class="meter-block" aria-label="Price position vs street and MSRP">
      <div class="meter-labels">
        <span>Sale ${formatUsd(m.sale)}</span>
        <span>Street ${formatUsd(deal.typicalStreetPrice)}</span>
        <span>List ${formatUsd(m.usual)}</span>
      </div>
      <svg viewBox="0 0 220 18" width="100%" height="18" role="img" aria-label="Sale price position bar">
        <rect x="6" y="7" width="208" height="4" rx="2" fill="#ddd7ca" />
        <rect x="${(6 + (Math.min(saleX, streetX) / 100) * 208).toFixed(1)}" y="7" width="${Math.max(4, (Math.abs(streetX - saleX) / 100) * 208).toFixed(1)}" height="4" rx="2" fill="${dotColor}" opacity="0.45" />
        <line x1="${(6 + (streetX / 100) * 208).toFixed(1)}" y1="3" x2="${(6 + (streetX / 100) * 208).toFixed(1)}" y2="15" stroke="#555962" stroke-width="1.5" stroke-dasharray="2 1" />
        <line x1="${(6 + (usualX / 100) * 208).toFixed(1)}" y1="4" x2="${(6 + (usualX / 100) * 208).toFixed(1)}" y2="14" stroke="#9b9484" stroke-width="1.5" />
        <circle cx="${(6 + (saleX / 100) * 208).toFixed(1)}" cy="9" r="5" fill="${dotColor}" stroke="#ffffff" stroke-width="1.5" />
      </svg>
    </div>
  `;
}

export function renderHeroStrip(stats) {
  return `
    <section class="hero-strip" aria-label="Market overview">
      <div class="hero-copy">
        <h1>Real Black Friday &amp; Cyber Monday Deals — Without the Hype</h1>
        <p>Every price verified on Nov 28, 2026 (15:00 UTC) against live retailer roundups &amp; typical 2026 street prices. Inflated MSRPs and 0% stock alerts are flagged openly.</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi-box">
          <span class="kpi-label">Checked Deals</span>
          <span class="kpi-val">${stats.totalDeals}</span>
          <span class="kpi-sub">${stats.stores.length} stores · ${stats.categories.length} cats</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">All-Time Lows</span>
          <span class="kpi-val low">${stats.newLows}</span>
          <span class="kpi-sub">+${stats.strongDeals} strong buys</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Avg Real Cut</span>
          <span class="kpi-val accent">${stats.avgDiscountPct}%</span>
          <span class="kpi-sub">verified off usual</span>
        </div>
        <div class="kpi-box">
          <span class="kpi-label">Honest Flags</span>
          <span class="kpi-val watch">${stats.watchFlags}</span>
          <span class="kpi-sub">inflated / 0% cut</span>
        </div>
      </div>
    </section>
  `;
}

export function renderFilterBar(filters, stats, matchCount) {
  const catOptions = stats.categories
    .map((c) => `<option value="${escHtml(c)}" ${filters.category === c ? 'selected' : ''}>${escHtml(c)}</option>`)
    .join('');
  const storeOptions = stats.stores
    .map((s) => `<option value="${escHtml(s)}" ${filters.store === s ? 'selected' : ''}>${escHtml(s)}</option>`)
    .join('');

  const discountChoices = [
    { val: '0', label: 'Any Discount' },
    { val: '20', label: '20%+ Off' },
    { val: '30', label: '30%+ Off' },
    { val: '40', label: '40%+ Off' },
  ]
    .map((d) => `<option value="${d.val}" ${String(filters.minDiscount) === d.val ? 'selected' : ''}>${d.label}</option>`)
    .join('');

  const sortChoices = [
    { val: 'verdict_best', label: 'Sort: Best Verdict First' },
    { val: 'discount_desc', label: 'Sort: Highest % Off' },
    { val: 'savings_desc', label: 'Sort: Biggest $ Saved' },
    { val: 'price_asc', label: 'Sort: Lowest Price' },
  ]
    .map((s) => `<option value="${s.val}" ${filters.sort === s.val ? 'selected' : ''}>${s.label}</option>`)
    .join('');

  const chips = [
    { key: 'ALL', label: `All (${stats.totalDeals})`, cls: '' },
    { key: 'NEW_LOW', label: `All-Time Low (${stats.newLows})`, cls: 'low' },
    { key: 'STRONG_DEAL', label: `Strong Deal (${stats.strongDeals})`, cls: 'strong' },
    { key: 'ROUTINE_SALE', label: `Routine (${stats.routineSales})`, cls: 'routine' },
    { key: 'WATCH_MSRP', label: `Inflated / Skip (${stats.watchFlags})`, cls: 'watch' },
  ]
    .map(
      (c) =>
        `<button type="button" class="verdict-chip ${c.cls} ${filters.verdict === c.key ? 'active' : ''}" data-verdict="${c.key}">${c.label}</button>`,
    )
    .join('');

  const hasActiveFilter =
    filters.query ||
    filters.category !== 'ALL' ||
    filters.store !== 'ALL' ||
    filters.verdict !== 'ALL' ||
    Number(filters.minDiscount) > 0 ||
    filters.savedOnly;

  return `
    <section class="controls-panel" aria-label="Search and filter deals">
      <div class="controls-row">
        <div class="search-wrap">
          <input
            type="search"
            id="searchInput"
            class="search-input"
            placeholder="Search product, brand, store, or source (e.g. OLED, AirPods, Best Buy)…"
            value="${escHtml(filters.query)}"
            aria-label="Search deals"
          />
        </div>
        <select id="categorySelect" class="select-input" aria-label="Filter by category">
          <option value="ALL">All Categories</option>
          ${catOptions}
        </select>
        <select id="storeSelect" class="select-input" aria-label="Filter by store">
          <option value="ALL">All Stores</option>
          ${storeOptions}
        </select>
        <select id="discountSelect" class="select-input" aria-label="Filter by minimum discount">
          ${discountChoices}
        </select>
        <select id="sortSelect" class="select-input" aria-label="Sort deals">
          ${sortChoices}
        </select>
      </div>
      <div class="chip-bar">
        <div class="chip-group" role="group" aria-label="Filter by deal verdict">${chips}</div>
        <div class="results-meta">
          <span>Showing <strong>${matchCount}</strong> of ${stats.totalDeals} verified deals</span>
          ${hasActiveFilter ? '<button type="button" class="reset-link" id="resetFiltersBtn">Reset filters</button>' : ''}
        </div>
      </div>
    </section>
  `;
}

export function renderDealCard(deal, isSaved) {
  const m = computeDiscountMetrics(deal);
  const score = computeDealScore(deal);
  const offerCount = deal.storeOffers?.length || 1;
  const discountLabel =
    m.discountPct > 0 ? `-${m.discountPct}% · Save ${formatUsd(m.savings)}` : '0% Off · MSRP Only';

  return `
    <article class="deal-card ${m.verdictMeta.cardClass}" data-deal-id="${escHtml(deal.id)}">
      <div class="card-top">
        <span class="badge ${m.verdictMeta.badgeClass}">${escHtml(m.verdictMeta.shortLabel)} · ${score}/99</span>
        <span class="cat-tag">${escHtml(deal.category)}</span>
      </div>

      <h2 class="deal-title">
        <a href="#/deal/${encodeURIComponent(deal.id)}">${escHtml(deal.product)}</a>
      </h2>

      <div class="price-row">
        <div class="price-main">
          <span class="sale-price">${formatUsd(m.sale)}</span>
          ${m.savings > 0 ? `<span class="usual-price">${formatUsd(m.usual)}</span>` : ''}
        </div>
        <span class="discount-pill ${m.discountPct === 0 ? 'zero' : ''}">${discountLabel}</span>
      </div>

      ${renderPriceMeterSvg(deal)}

      <p class="evidence-line">${escHtml(deal.evidence)}</p>

      <div class="store-meta">
        <span>
          <span class="store-name">${escHtml(deal.store)}</span>
          ${offerCount > 1 ? ` <span class="multi-store-pill">${offerCount} stores compared</span>` : ''}
        </span>
        <span class="mono" title="Source: ${escHtml(deal.sourceName)}">${escHtml(deal.sourceName.split('/')[0].trim())} · Nov 28 15:00Z</span>
      </div>

      <div class="card-actions">
        <a class="btn btn-primary" href="${escHtml(deal.storeUrl)}" target="_blank" rel="noopener noreferrer">
          Shop ${escHtml(deal.store)} ↗
        </a>
        <a class="btn btn-secondary" href="#/deal/${encodeURIComponent(deal.id)}">Audit</a>
        <button type="button" class="btn btn-save ${isSaved ? 'saved' : ''}" data-save-id="${escHtml(deal.id)}" aria-label="Save deal">
          ${isSaved ? '★' : '☆'}
        </button>
      </div>
    </article>
  `;
}

export function renderDealDetail(deal, allDeals, isSaved) {
  const m = computeDiscountMetrics(deal);
  const score = computeDealScore(deal);
  const peers = allDeals.filter((d) => d.category === deal.category && d.id !== deal.id).slice(0, 3);

  const offerRows = (deal.storeOffers || [])
    .map((o, idx) => {
      const diff = Number((o.price - m.sale).toFixed(2));
      const tag = idx === 0 || diff <= 0 ? '<span class="badge badge-low">Best Checked</span>' : `<span class="mono">+${formatUsd(diff)}</span>`;
      return `
        <tr>
          <td><strong>${escHtml(o.store)}</strong></td>
          <td class="mono"><strong>${formatUsd(o.price)}</strong></td>
          <td>${tag}</td>
          <td>${escHtml(o.note)}</td>
          <td><a class="btn btn-primary" href="${escHtml(o.url)}" target="_blank" rel="noopener noreferrer">Open Store ↗</a></td>
        </tr>
      `;
    })
    .join('');

  return `
    <div class="back-bar">
      <a class="btn btn-secondary" href="#/">← Back to All Verified Deals</a>
      <button type="button" class="btn btn-save ${isSaved ? 'saved' : ''}" data-save-id="${escHtml(deal.id)}">
        ${isSaved ? '★ Saved to Shortlist' : '☆ Save Deal'}
      </button>
    </div>

    <div class="detail-layout">
      <section class="panel">
        <div class="card-top">
          <span class="badge ${m.verdictMeta.badgeClass}">${escHtml(m.verdictMeta.label)} · Deal Score ${score}/99</span>
          <span class="cat-tag">${escHtml(deal.category)}</span>
        </div>
        <h1 class="detail-title">${escHtml(deal.product)}</h1>
        <p class="evidence-line">${escHtml(m.verdictMeta.summary)}</p>

        <div class="detail-price-box">
          <div>
            <div class="price-main">
              <span class="detail-sale">${formatUsd(m.sale)}</span>
              ${m.savings > 0 ? `<span class="usual-price">${formatUsd(m.usual)}</span>` : ''}
            </div>
            <div class="results-meta" style="margin-top:4px;">
              <span>${m.discountPct > 0 ? `Verified ${m.discountPct}% off (${formatUsd(m.savings)} savings)` : 'No discount off MSRP (0% off)'}</span>
              <span>·</span>
              <span>${m.streetGapPct >= 0 ? `${m.streetGapPct}% below typical street` : `${Math.abs(m.streetGapPct)}% above typical street`}</span>
            </div>
          </div>
          <a class="btn btn-primary" href="${escHtml(deal.storeUrl)}" target="_blank" rel="noopener noreferrer">
            Shop at ${escHtml(deal.store)} ↗
          </a>
        </div>

        ${renderPriceMeterSvg(deal)}

        <h3 style="margin-top:16px;">Cross-Store Price Comparison (${deal.storeOffers.length} checked)</h3>
        <div style="overflow-x:auto;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Retailer</th>
                <th>Checked Price</th>
                <th>Position</th>
                <th>Offer Notes</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>${offerRows}</tbody>
          </table>
        </div>
      </section>

      <aside class="panel">
        <h3>Deal Quality &amp; Verification Audit</h3>
        <p class="evidence-line" style="margin-bottom:12px;"><strong>Verdict Evidence:</strong> ${escHtml(deal.evidence)}</p>
        <dl class="kv-list">
          <dt>Primary Store</dt><dd>${escHtml(deal.store)}</dd>
          <dt>Sale Price</dt><dd class="mono">${formatUsd(m.sale)}</dd>
          <dt>Usual / List</dt><dd class="mono">${formatUsd(m.usual)}</dd>
          <dt>Typical Street</dt><dd class="mono">${formatUsd(deal.typicalStreetPrice)}</dd>
          <dt>Exact Discount</dt><dd class="mono">${m.discountPct}% (${formatUsd(m.savings)})</dd>
          <dt>Checked Time</dt><dd class="mono">${escHtml(deal.checkedAt)}</dd>
          <dt>Source Read</dt><dd>${escHtml(deal.sourceName)}</dd>
          <dt>Conditions</dt><dd>${escHtml(deal.promoCondition)}</dd>
        </dl>

        <h3 style="margin-top:18px;">More in ${escHtml(deal.category)}</h3>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${peers
            .map((p) => {
              const pm = computeDiscountMetrics(p);
              return `
                <a href="#/deal/${encodeURIComponent(p.id)}" class="meter-block" style="text-decoration:none;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <span>
                    <strong style="font-size:13px;display:block;">${escHtml(p.product)}</strong>
                    <span style="font-size:11.5px;color:#555962;">${escHtml(p.store)} · ${escHtml(pm.verdictMeta.shortLabel)}</span>
                  </span>
                  <span class="mono" style="font-weight:800;white-space:nowrap;">${formatUsd(pm.sale)} <small style="color:#d9381e;">-${pm.discountPct}%</small></span>
                </a>
              `;
            })
            .join('')}
        </div>
      </aside>
    </div>
  `;
}

export function renderCompareView(deals) {
  const multiStore = deals.filter((d) => (d.storeOffers?.length || 0) >= 2);
  const rows = multiStore
    .map((d) => {
      const m = computeDiscountMetrics(d);
      const storesText = d.storeOffers.map((o) => `${o.store}: ${formatUsd(o.price)}`).join(' · ');
      return `
        <tr>
          <td>
            <a href="#/deal/${encodeURIComponent(d.id)}" style="font-weight:750;text-decoration:none;">${escHtml(d.product)}</a>
            <div style="font-size:11.5px;color:#555962;">${escHtml(d.category)} · Checked ${escHtml(d.checkedAt)}</div>
          </td>
          <td><span class="badge ${m.verdictMeta.badgeClass}">${escHtml(m.verdictMeta.shortLabel)}</span></td>
          <td class="mono"><strong>${formatUsd(m.sale)}</strong> <span class="usual-price">${formatUsd(m.usual)}</span></td>
          <td class="mono" style="color:${m.discountPct > 0 ? '#d9381e' : '#8f1f32'};font-weight:800;">-${m.discountPct}%</td>
          <td style="font-size:12px;">${escHtml(storesText)}</td>
          <td><a class="btn btn-primary" href="${escHtml(d.storeUrl)}" target="_blank" rel="noopener noreferrer">Best ↗</a></td>
        </tr>
      `;
    })
    .join('');

  return `
    <section class="panel">
      <div class="back-bar">
        <div>
          <h2 style="margin-bottom:4px;">Cross-Store Price Comparison Matrix</h2>
          <p class="evidence-line">${multiStore.length} products verified across 2–3 competing retailers on Nov 28, 2026 (15:00 UTC), showing where prices match vs. where one store beats the field.</p>
        </div>
        <a class="btn btn-secondary" href="#/">← All Deals</a>
      </div>
      <div style="overflow-x:auto;">
        <table class="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Verdict</th>
              <th>Best Checked</th>
              <th>Off</th>
              <th>Retailer Breakdown</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderAuditView(deals) {
  const lows = deals.filter((d) => d.verdict === 'NEW_LOW');
  const flags = deals.filter((d) => d.verdict === 'WATCH_MSRP' || d.verdict === 'ROUTINE_SALE');

  return `
    <section class="audit-grid">
      <div class="panel">
        <h2>How We Tell Real Deals from Inflated Sales</h2>
        <p class="evidence-line" style="margin-bottom:12px;">Every listing is checked against both the retailer reference MSRP and typical 2026 street pricing before earning a verdict badge:</p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${Object.values(VERDICT_META)
            .map(
              (v) => `
                <div class="meter-block">
                  <span class="badge ${v.badgeClass}">${escHtml(v.label)}</span>
                  <p class="evidence-line" style="margin-top:4px;">${escHtml(v.summary)}</p>
                </div>
              `,
            )
            .join('')}
        </div>
        <h3 style="margin-top:16px;">Top Verified All-Time Lows (${lows.length})</h3>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${lows
            .slice(0, 6)
            .map((d) => {
              const m = computeDiscountMetrics(d);
              return `<a href="#/deal/${encodeURIComponent(d.id)}" class="meter-block" style="text-decoration:none;display:flex;justify-content:space-between;gap:8px;"><span><strong>${escHtml(d.product)}</strong> <small>(${escHtml(d.store)})</small></span><span class="mono" style="color:#0b7a51;font-weight:800;">${formatUsd(m.sale)} (-${m.discountPct}%)</span></a>`;
            })
            .join('')}
        </div>
      </div>

      <div class="panel">
        <h2>Honest Warnings: Inflated MSRPs &amp; Routine Cuts (${flags.length})</h2>
        <p class="evidence-line" style="margin-bottom:12px;">Deals we deliberately flagged so shoppers do not overpay on marketing list prices or buy older hardware when a better cut exists:</p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${flags
            .map((d) => {
              const m = computeDiscountMetrics(d);
              return `
                <div class="meter-block">
                  <div class="card-top" style="margin-bottom:4px;">
                    <a href="#/deal/${encodeURIComponent(d.id)}" style="font-weight:750;text-decoration:none;">${escHtml(d.product)}</a>
                    <span class="badge ${m.verdictMeta.badgeClass}">${escHtml(m.verdictMeta.shortLabel)}</span>
                  </div>
                  <div class="mono" style="font-size:12px;margin-bottom:3px;">${formatUsd(m.sale)} vs ${formatUsd(m.usual)} (-${m.discountPct}%) · ${escHtml(d.store)} · ${escHtml(d.sourceName)}</div>
                  <p class="evidence-line">${escHtml(d.evidence)}</p>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    </section>
  `;
}
