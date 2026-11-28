// Pure pricing math, honest verdict scoring, filtering, and market aggregation.

export const VERDICT_META = {
  NEW_LOW: {
    key: 'NEW_LOW',
    label: 'All-Time Low',
    shortLabel: 'All-Time Low',
    rankWeight: 4,
    badgeClass: 'badge-low',
    cardClass: 'verdict-new-low',
    summary: 'Matches or beats the lowest verified 2026 street price across major retailers.',
  },
  STRONG_DEAL: {
    key: 'STRONG_DEAL',
    label: 'Strong Deal',
    shortLabel: 'Strong Deal',
    rankWeight: 3,
    badgeClass: 'badge-strong',
    cardClass: 'verdict-strong',
    summary: 'Meaningfully below typical street pricing; worthwhile buy for Cyber Weekend.',
  },
  ROUTINE_SALE: {
    key: 'ROUTINE_SALE',
    label: 'Routine Sale',
    shortLabel: 'Routine',
    rankWeight: 2,
    badgeClass: 'badge-routine',
    cardClass: 'verdict-routine',
    summary: 'Real discount, but this price tier repeats during Prime Day and seasonal promos.',
  },
  WATCH_MSRP: {
    key: 'WATCH_MSRP',
    label: 'Inflated / No Cut',
    shortLabel: 'Inflated / Skip',
    rankWeight: 1,
    badgeClass: 'badge-watch',
    cardClass: 'verdict-watch',
    summary: 'Inflated reference MSRP or 0% hardware discount; buy only if you need stock now.',
  },
};

export function computeDiscountMetrics(deal) {
  const sale = Number(deal.salePrice);
  const usual = Number(deal.usualPrice);
  const savings = Math.max(0, Number((usual - sale).toFixed(2)));
  const discountPct = usual > 0 ? Math.round((savings / usual) * 100) : 0;
  const streetGapPct =
    deal.typicalStreetPrice > 0
      ? Math.round(((deal.typicalStreetPrice - sale) / deal.typicalStreetPrice) * 100)
      : 0;
  return {
    sale,
    usual,
    savings,
    discountPct,
    streetGapPct,
    verdictMeta: VERDICT_META[deal.verdict] || VERDICT_META.ROUTINE_SALE,
  };
}

export function formatUsd(amount) {
  const num = Number(amount);
  const hasCents = Math.abs(num - Math.round(num)) > 0.001;
  return '$' + num.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
}

export function computeDealScore(deal) {
  const m = computeDiscountMetrics(deal);
  const tierBase = { 4: 80, 3: 68, 2: 52, 1: 24 }[m.verdictMeta.rankWeight] ?? 50;
  const streetBonus = Math.max(-8, Math.min(10, Math.round(m.streetGapPct * 0.26)));
  const pctBonus = Math.min(8, Math.round(m.discountPct * 0.13));
  const crossStoreBonus = (deal.storeOffers?.length || 1) >= 3 ? 3 : (deal.storeOffers?.length || 1) === 2 ? 1 : 0;
  return Math.max(12, Math.min(98, tierBase + streetBonus + pctBonus + crossStoreBonus));
}

export function filterAndSortDeals(deals, filters, savedSet) {
  const query = (filters.query || '').trim().toLowerCase();
  const minDiscount = Number(filters.minDiscount || 0);

  const filtered = deals.filter((deal) => {
    const m = computeDiscountMetrics(deal);
    if (filters.savedOnly && !savedSet.has(deal.id)) return false;
    if (filters.category && filters.category !== 'ALL' && deal.category !== filters.category) return false;
    if (filters.store && filters.store !== 'ALL') {
      const hasStore =
        deal.store === filters.store ||
        (deal.storeOffers || []).some((o) => o.store === filters.store);
      if (!hasStore) return false;
    }
    if (filters.verdict && filters.verdict !== 'ALL' && deal.verdict !== filters.verdict) return false;
    if (m.discountPct < minDiscount) return false;
    if (query) {
      const haystack = [
        deal.product,
        deal.brand,
        deal.store,
        deal.category,
        deal.sourceName,
        deal.evidence,
        ...(deal.storeOffers || []).map((o) => o.store),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const ma = computeDiscountMetrics(a);
    const mb = computeDiscountMetrics(b);
    switch (filters.sort) {
      case 'discount_desc':
        return mb.discountPct - ma.discountPct || mb.savings - ma.savings;
      case 'savings_desc':
        return mb.savings - ma.savings || mb.discountPct - ma.discountPct;
      case 'price_asc':
        return ma.sale - mb.sale;
      case 'verdict_best':
      default:
        return (
          computeDealScore(b) - computeDealScore(a) ||
          mb.discountPct - ma.discountPct ||
          mb.savings - ma.savings
        );
    }
  });

  return sorted;
}

export function summarizeMarket(deals) {
  const categories = [...new Set(deals.map((d) => d.category))].sort();
  const storeSet = new Set();
  for (const d of deals) {
    storeSet.add(d.store);
    for (const o of d.storeOffers || []) storeSet.add(o.store);
  }
  const stores = [...storeSet].sort();

  let newLows = 0;
  let strongDeals = 0;
  let routineSales = 0;
  let watchFlags = 0;
  let pctSum = 0;
  let realCutCount = 0;

  for (const d of deals) {
    const m = computeDiscountMetrics(d);
    if (d.verdict === 'NEW_LOW') newLows++;
    else if (d.verdict === 'STRONG_DEAL') strongDeals++;
    else if (d.verdict === 'ROUTINE_SALE') routineSales++;
    else if (d.verdict === 'WATCH_MSRP') watchFlags++;
    if (m.discountPct > 0) {
      pctSum += m.discountPct;
      realCutCount++;
    }
  }

  return {
    totalDeals: deals.length,
    categories,
    stores,
    newLows,
    strongDeals,
    routineSales,
    watchFlags,
    avgDiscountPct: realCutCount ? Math.round(pctSum / realCutCount) : 0,
  };
}
