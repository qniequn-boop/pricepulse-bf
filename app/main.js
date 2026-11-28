// PricePulse BF hash router, lazy dataset loader, interactive filters, and saved shortlist.

import { filterAndSortDeals, summarizeMarket } from './scoring.js';
import {
  renderAuditView,
  renderCompareView,
  renderDealCard,
  renderDealDetail,
  renderFilterBar,
  renderHeroStrip,
} from './components.js';

const appRoot = document.getElementById('appRoot');
const savedCountEl = document.getElementById('savedCount');
const savedToggleBtn = document.getElementById('savedToggleBtn');

let allDeals = [];
let marketStats = null;
const savedIds = new Set();

const filters = {
  query: '',
  category: 'ALL',
  store: 'ALL',
  minDiscount: '0',
  verdict: 'ALL',
  sort: 'verdict_best',
  savedOnly: false,
};

function parseRoute() {
  const raw = (window.location.hash || '#/').slice(1);
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart || '/';
  const params = new URLSearchParams(queryPart || '');
  return { path, params };
}

function applyQueryParams(params) {
  if (params.has('q')) filters.query = params.get('q') || '';
  if (params.has('category')) filters.category = params.get('category') || 'ALL';
  if (params.has('store')) filters.store = params.get('store') || 'ALL';
  if (params.has('minDiscount')) filters.minDiscount = params.get('minDiscount') || '0';
  if (params.has('verdict')) filters.verdict = params.get('verdict') || 'ALL';
  if (params.has('sort')) filters.sort = params.get('sort') || 'verdict_best';
}

function updateNavActive(routeKey) {
  for (const link of document.querySelectorAll('.nav-link')) {
    link.classList.toggle('active', link.dataset.route === routeKey);
  }
  savedCountEl.textContent = String(savedIds.size);
  savedToggleBtn.classList.toggle('active', filters.savedOnly);
}

function bindDealEvents() {
  const searchEl = document.getElementById('searchInput');
  const catEl = document.getElementById('categorySelect');
  const storeEl = document.getElementById('storeSelect');
  const discEl = document.getElementById('discountSelect');
  const sortEl = document.getElementById('sortSelect');
  const resetEl = document.getElementById('resetFiltersBtn');

  if (searchEl) {
    searchEl.addEventListener('input', (e) => {
      filters.query = e.target.value;
      renderDealsOnly();
    });
  }
  if (catEl) {
    catEl.addEventListener('change', (e) => {
      filters.category = e.target.value;
      render();
    });
  }
  if (storeEl) {
    storeEl.addEventListener('change', (e) => {
      filters.store = e.target.value;
      render();
    });
  }
  if (discEl) {
    discEl.addEventListener('change', (e) => {
      filters.minDiscount = e.target.value;
      render();
    });
  }
  if (sortEl) {
    sortEl.addEventListener('change', (e) => {
      filters.sort = e.target.value;
      render();
    });
  }
  if (resetEl) {
    resetEl.addEventListener('click', () => {
      filters.query = '';
      filters.category = 'ALL';
      filters.store = 'ALL';
      filters.minDiscount = '0';
      filters.verdict = 'ALL';
      filters.sort = 'verdict_best';
      filters.savedOnly = false;
      if (window.location.hash.includes('?')) {
        window.location.hash = '#/';
      } else {
        render();
      }
    });
  }

  for (const chip of appRoot.querySelectorAll('[data-verdict]')) {
    chip.addEventListener('click', () => {
      filters.verdict = chip.dataset.verdict;
      render();
    });
  }

  bindSaveButtons();
}

function bindSaveButtons() {
  for (const btn of appRoot.querySelectorAll('[data-save-id]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.saveId;
      if (savedIds.has(id)) savedIds.delete(id);
      else savedIds.add(id);
      render();
    });
  }
}

function renderDealsOnly() {
  const grid = document.getElementById('dealsGrid');
  const meta = document.querySelector('.results-meta strong');
  if (!grid) return;
  const matched = filterAndSortDeals(allDeals, filters, savedIds);
  if (meta) meta.textContent = String(matched.length);
  grid.innerHTML = matched.length
    ? matched.map((d) => renderDealCard(d, savedIds.has(d.id))).join('')
    : '<div class="empty-state" style="grid-column:1/-1;">No verified deals match those filters. Try lowering the discount floor or clearing search.</div>';
  bindSaveButtons();
}

function render() {
  if (!allDeals.length) return;
  const { path } = parseRoute();

  if (path.startsWith('/deal/')) {
    const id = decodeURIComponent(path.slice('/deal/'.length));
    const deal = allDeals.find((d) => d.id === id) || allDeals[0];
    updateNavActive('deals');
    appRoot.innerHTML = renderDealDetail(deal, allDeals, savedIds.has(deal.id));
    bindSaveButtons();
    return;
  }

  if (path === '/compare') {
    updateNavActive('compare');
    appRoot.innerHTML = renderHeroStrip(marketStats) + renderCompareView(allDeals);
    return;
  }

  if (path === '/audit') {
    updateNavActive('audit');
    appRoot.innerHTML = renderHeroStrip(marketStats) + renderAuditView(allDeals);
    return;
  }

  updateNavActive('deals');
  const matched = filterAndSortDeals(allDeals, filters, savedIds);
  appRoot.innerHTML =
    renderHeroStrip(marketStats) +
    renderFilterBar(filters, marketStats, matched.length) +
    `<section class="deals-grid" id="dealsGrid" aria-label="Verified deals">${
      matched.length
        ? matched.map((d) => renderDealCard(d, savedIds.has(d.id))).join('')
        : '<div class="empty-state" style="grid-column:1/-1;">No verified deals match those filters. Try resetting filters.</div>'
    }</section>`;
  bindDealEvents();
}

savedToggleBtn.addEventListener('click', () => {
  filters.savedOnly = !filters.savedOnly;
  if (parseRoute().path !== '/') {
    window.location.hash = '#/';
  } else {
    render();
  }
});

window.addEventListener('hashchange', () => {
  const { params } = parseRoute();
  if ([...params.keys()].length > 0) applyQueryParams(params);
  render();
});

async function boot() {
  // Dynamically load verified deal dataset so first-load critical bundle stays tiny.
  const mod = await import('./deals-data.js');
  allDeals = mod.DEALS;
  marketStats = summarizeMarket(allDeals);
  const { params } = parseRoute();
  applyQueryParams(params);
  render();
}

boot();
