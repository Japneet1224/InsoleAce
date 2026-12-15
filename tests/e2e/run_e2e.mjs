import fs from 'node:fs';
import path from 'node:path';
import {
  parseCliArgs,
  launchBrowser,
  createSession,
  ensureDir,
} from './harness.mjs';
import { loadSnapshot } from './snapshot.mjs';
import { runContentParity } from './tier1_content_parity.mjs';
import { runVisualMotionInspection } from './inspector.mjs';
import { runInteractiveJourneys } from './suite_journeys.mjs';

const MATRIX_SPEC = [
  // Tier 1 (80 Cases: 5 x 16 Features)
  { id: 'T1-F01-01', tier: 1, feature: 'F01', match: ['PARITY-ROUTE-/', 'PARITY-TITLE-/', 'PARITY-ROUTE-/products/', 'PARITY-TITLE-/products/', 'PARITY-ROUTE-/about-us/', 'PARITY-ROUTE-/contact-us/', 'PARITY-ROUTE-/privacy-policy/', 'PARITY-ROUTE-/terms-and-conditions/'] },
  { id: 'T1-F01-02', tier: 1, feature: 'F01', match: ['PARITY-PDP-375', 'PARITY-PDP-364', 'PARITY-ARCHIVE-/products/'] },
  { id: 'T1-F01-03', tier: 1, feature: 'F01', match: ['PARITY-CONDITION-/adult-acquired-flat-foot/', 'PARITY-CONDITION-/arthritis-foot-pain/', 'PARITY-CONDITION-/diabetic-foot-pain-sensitive-feet/', 'PARITY-CONDITION-/flat-feet-fallen-arches/', 'PARITY-CONDITION-/heel-pain-plantar-fasciitis/', 'PARITY-CONDITION-/long-standing-hours/', 'PARITY-CONDITION-/mortons-neuroma/'] },
  { id: 'T1-F01-04', tier: 1, feature: 'F01', match: ['PARITY-BLOG-CATEGORIES', 'PARITY-BLOG-48-POSTS'] },
  { id: 'T1-F01-05', tier: 1, feature: 'F01', match: ['PARITY-HYGIENE-/', 'PARITY-CONDITION-/arthritis-foot-pain/', 'PARITY-ABOUT'] },

  { id: 'T1-F02-01', tier: 1, feature: 'F02', match: ['INSPECT-IMAGES-desktop-*', 'INSPECT-IMAGES-mobile-*', 'PARITY-HOME-REVIEWS'] },
  { id: 'T1-F02-02', tier: 1, feature: 'F02', match: ['INSPECT-VIDEOS-desktop-/', 'INSPECT-VIDEOS-mobile-/'] },
  { id: 'T1-F02-03', tier: 1, feature: 'F02', match: ['INSPECT-CANVAS-desktop-/', 'INSPECT-CANVAS-mobile-/'] },
  { id: 'T1-F02-04', tier: 1, feature: 'F02', match: ['FLOW-EVA-GALLERY', 'FLOW-MCR-GALLERY-7', 'INSPECT-IMAGES-desktop-/product/eva-upper-corrective-orthotic-insoles/', 'INSPECT-IMAGES-desktop-/product/mcr-upper-corrective-orthotic-insoles/'] },
  { id: 'T1-F02-05', tier: 1, feature: 'F02', match: ['INSPECT-RUNTIME-desktop-*', 'INSPECT-RUNTIME-mobile-*'] },

  { id: 'T1-F03-01', tier: 1, feature: 'F03', match: ['INSPECT-SMOOTH-desktop-/', 'INSPECT-SMOOTH-mobile-/', 'FLOW-ANCHOR-SCROLL'] },
  { id: 'T1-F03-02', tier: 1, feature: 'F03', match: ['INSPECT-CANVAS-desktop-/', 'INSPECT-CANVAS-mobile-/'] },
  { id: 'T1-F03-03', tier: 1, feature: 'F03', match: ['PARITY-HOME-HERO', 'PARITY-ABOUT-COUNTERS'] },
  { id: 'T1-F03-04', tier: 1, feature: 'F03', match: ['INSPECT-MOTION-DELTAS-desktop-/', 'INSPECT-REVEAL-VISIBLE-desktop-/', 'INSPECT-REVEAL-VISIBLE-desktop-/about-us/'] },
  { id: 'T1-F03-05', tier: 1, feature: 'F03', match: ['INSPECT-TYPOGRAPHY-desktop-/', 'INSPECT-TYPOGRAPHY-mobile-/'] },

  { id: 'T1-F04-01', tier: 1, feature: 'F04', match: ['FLOW-NAV-DESKTOP-LINKS'] },
  { id: 'T1-F04-02', tier: 1, feature: 'F04', match: ['FLOW-NAV-DROPDOWN-7'] },
  { id: 'T1-F04-03', tier: 1, feature: 'F04', match: ['FLOW-CART-DRAWER'] },
  { id: 'T1-F04-04', tier: 1, feature: 'F04', match: ['FLOW-MOBILE-DRAWER'] },
  { id: 'T1-F04-05', tier: 1, feature: 'F04', match: ['PARITY-HOME-FOOTER', 'FLOW-FOOTER-LINKS', 'FLOW-SCROLL-TO-TOP'] },

  { id: 'T1-F05-01', tier: 1, feature: 'F05', match: ['PARITY-HOME-TABLE'] },
  { id: 'T1-F05-02', tier: 1, feature: 'F05', match: ['FLOW-TABLE-DOWNLOAD'] },
  { id: 'T1-F05-03', tier: 1, feature: 'F05', match: ['FLOW-TABLE-FILTER'] },
  { id: 'T1-F05-04', tier: 1, feature: 'F05', match: ['FLOW-FAQ-ACCORDION'] },
  { id: 'T1-F05-05', tier: 1, feature: 'F05', match: ['FLOW-SIZE-GUIDE', 'PARITY-PDP-375', 'PARITY-PDP-364'] },

  { id: 'T1-F06-01', tier: 1, feature: 'F06', match: ['PARITY-HOME-HERO', 'FLOW-HOME-HERO-CTAS'] },
  { id: 'T1-F06-02', tier: 1, feature: 'F06', match: ['PARITY-HOME-MAKERS', 'PARITY-HOME-CARDS'] },
  { id: 'T1-F06-03', tier: 1, feature: 'F06', match: ['PARITY-HOME-CARDS', 'FLOW-HOME-SOLEMATE-LINKS'] },
  { id: 'T1-F06-04', tier: 1, feature: 'F06', match: ['PARITY-HOME-CARDS', 'FLOW-HOME-CONDITION-LINKS'] },
  { id: 'T1-F06-05', tier: 1, feature: 'F06', match: ['PARITY-HOME-REVIEWS', 'FLOW-REVIEW-FORM'] },

  { id: 'T1-F07-01', tier: 1, feature: 'F07', match: ['PARITY-ARCHIVE-/products/', 'FLOW-ARCHIVE-/products/'] },
  { id: 'T1-F07-02', tier: 1, feature: 'F07', match: ['PARITY-ARCHIVE-/product-category/foot-orthotic/', 'PARITY-TITLE-/product-category/foot-orthotic/'] },
  { id: 'T1-F07-03', tier: 1, feature: 'F07', match: ['PARITY-ARCHIVE-/shop/', 'FLOW-ARCHIVE-/shop/'] },
  { id: 'T1-F07-04', tier: 1, feature: 'F07', match: ['FLOW-ARCHIVE-SORT-ASC'] },
  { id: 'T1-F07-05', tier: 1, feature: 'F07', match: ['FLOW-ARCHIVE-SORT-DESC'] },

  { id: 'T1-F08-01', tier: 1, feature: 'F08', match: ['PARITY-PDP-375', 'FLOW-EVA-GALLERY'] },
  { id: 'T1-F08-02', tier: 1, feature: 'F08', match: ['PARITY-PDP-364', 'FLOW-MCR-GALLERY-7'] },
  { id: 'T1-F08-03', tier: 1, feature: 'F08', match: ['FLOW-PDP-VARIANT-ADD', 'FLOW-MCR-DISTINCT-COLOURS-RELOAD'] },
  { id: 'T1-F08-04', tier: 1, feature: 'F08', match: ['PARITY-PDP-375', 'PARITY-PDP-364'] },
  { id: 'T1-F08-05', tier: 1, feature: 'F08', match: ['FLOW-RELATED-PRODUCTS'] },

  { id: 'T1-F09-01', tier: 1, feature: 'F09', match: ['FLOW-CART-EMPTY'] },
  { id: 'T1-F09-02', tier: 1, feature: 'F09', match: ['FLOW-CART-QTY-UPDATE', 'FLOW-MCR-DISTINCT-COLOURS-RELOAD'] },
  { id: 'T1-F09-03', tier: 1, feature: 'F09', match: ['FLOW-CHECKOUT-1907', 'FLOW-CHECKOUT-ALIAS'] },
  { id: 'T1-F09-04', tier: 1, feature: 'F09', match: ['FLOW-CHECKOUT-EMPTY-GUARD'] },
  { id: 'T1-F09-05', tier: 1, feature: 'F09', match: ['FLOW-ACCOUNT-LOST-PW'] },

  { id: 'T1-F10-01', tier: 1, feature: 'F10', match: ['PARITY-CONDITION-/adult-acquired-flat-foot/', 'PARITY-CONDITION-/flat-feet-fallen-arches/'] },
  { id: 'T1-F10-02', tier: 1, feature: 'F10', match: ['PARITY-CONDITION-/arthritis-foot-pain/'] },
  { id: 'T1-F10-03', tier: 1, feature: 'F10', match: ['PARITY-CONDITION-/diabetic-foot-pain-sensitive-feet/', 'PARITY-CONDITION-/heel-pain-plantar-fasciitis/'] },
  { id: 'T1-F10-04', tier: 1, feature: 'F10', match: ['PARITY-CONDITION-/long-standing-hours/', 'INSPECT-IMAGES-desktop-/long-standing-hours/'] },
  { id: 'T1-F10-05', tier: 1, feature: 'F10', match: ['PARITY-CONDITION-/mortons-neuroma/'] },

  { id: 'T1-F11-01', tier: 1, feature: 'F11', match: ['PARITY-ABOUT-HERO'] },
  { id: 'T1-F11-02', tier: 1, feature: 'F11', match: ['PARITY-ABOUT-3LAYER'] },
  { id: 'T1-F11-03', tier: 1, feature: 'F11', match: ['PARITY-ABOUT-INSOLE'] },
  { id: 'T1-F11-04', tier: 1, feature: 'F11', match: ['FLOW-ABOUT-NEWSLETTER'] },
  { id: 'T1-F11-05', tier: 1, feature: 'F11', match: ['INSPECT-IMAGES-desktop-/about-us/'] },

  { id: 'T1-F12-01', tier: 1, feature: 'F12', match: ['PARITY-CONTACT'] },
  { id: 'T1-F12-02', tier: 1, feature: 'F12', match: ['PARITY-CONTACT-LINKS'] },
  { id: 'T1-F12-03', tier: 1, feature: 'F12', match: ['PARITY-CONTACT-MAP'] },
  { id: 'T1-F12-04', tier: 1, feature: 'F12', match: ['FLOW-CONTACT-FORM'] },
  { id: 'T1-F12-05', tier: 1, feature: 'F12', match: ['PARITY-HOME-FOOTER', 'PARITY-CONTACT-LINKS'] },

  { id: 'T1-F13-01', tier: 1, feature: 'F13', match: ['FLOW-BLOG-INDEX'] },
  { id: 'T1-F13-02', tier: 1, feature: 'F13', match: ['FLOW-BLOG-PAGINATION'] },
  { id: 'T1-F13-03', tier: 1, feature: 'F13', match: ['FLOW-BLOG-CAT-FILTER', 'PARITY-BLOG-CATEGORIES'] },
  { id: 'T1-F13-04', tier: 1, feature: 'F13', match: ['PARITY-BLOG-ARTICLE-RENDER'] },
  { id: 'T1-F13-05', tier: 1, feature: 'F13', match: ['PARITY-BLOG-48-POSTS'] },

  { id: 'T1-F14-01', tier: 1, feature: 'F14', match: ['PARITY-PRIVACY'] },
  { id: 'T1-F14-02', tier: 1, feature: 'F14', match: ['PARITY-TERMS'] },
  { id: 'T1-F14-03', tier: 1, feature: 'F14', match: ['PARITY-TERMS-EXCHANGE'] },
  { id: 'T1-F14-04', tier: 1, feature: 'F14', match: ['FLOW-FOOTER-LINKS'] },
  { id: 'T1-F14-05', tier: 1, feature: 'F14', match: ['PARITY-TITLE-/privacy-policy/', 'PARITY-TITLE-/terms-and-conditions/'] },

  { id: 'T1-F15-01', tier: 1, feature: 'F15', match: ['PARITY-HOME-HERO', 'PARITY-BLOG-48-POSTS'] },
  { id: 'T1-F15-02', tier: 1, feature: 'F15', match: ['INSPECT-SCROLL-SWEEP-desktop-/', 'INSPECT-CANVAS-desktop-/'] },
  { id: 'T1-F15-03', tier: 1, feature: 'F15', match: ['INSPECT-SCREENSHOTS-CAPTURED'] },
  { id: 'T1-F15-04', tier: 1, feature: 'F15', match: ['INSPECT-RUNTIME-desktop-*', 'INSPECT-RUNTIME-mobile-*'] },
  { id: 'T1-F15-05', tier: 1, feature: 'F15', match: ['INSPECT-STATUS-desktop-/', 'INSPECT-RUNTIME-desktop-/'] },

  { id: 'T1-F16-01', tier: 1, feature: 'F16', match: ['INSPECT-OVERFLOW-desktop-*'] },
  { id: 'T1-F16-02', tier: 1, feature: 'F16', match: ['INSPECT-OVERFLOW-mobile-*', 'INSPECT-CLIP-OVERLAP-mobile-*'] },
  { id: 'T1-F16-03', tier: 1, feature: 'F16', match: ['FLOW-A11Y-LANDMARKS'] },
  { id: 'T1-F16-04', tier: 1, feature: 'F16', match: ['FLOW-404-RECOVERY'] },
  { id: 'T1-F16-05', tier: 1, feature: 'F16', match: ['FLOW-RAPID-ROUTE-SWITCH'] },

  // Tier 2 (80 Cases: 5 x 16 Features)
  { id: 'T2-F01-01', tier: 2, feature: 'F01', match: ['PARITY-HYGIENE-*'] },
  { id: 'T2-F01-02', tier: 2, feature: 'F01', match: ['PARITY-HYGIENE-*', 'PARITY-BLOG-48-POSTS'] },
  { id: 'T2-F01-03', tier: 2, feature: 'F01', match: ['FLOW-QTY-10-SUBTOTAL'] },
  { id: 'T2-F01-04', tier: 2, feature: 'F01', match: ['FLOW-SIZE-BOUNDARIES', 'FLOW-SIZE-GUIDE'] },
  { id: 'T2-F01-05', tier: 2, feature: 'F01', match: ['PARITY-HYGIENE-*', 'PARITY-CONDITION-/arthritis-foot-pain/', 'PARITY-ABOUT'] },

  { id: 'T2-F02-01', tier: 2, feature: 'F02', match: ['FLOW-VIDEO-FALLBACK'] },
  { id: 'T2-F02-02', tier: 2, feature: 'F02', match: ['FLOW-PDP-ALT-INTEGRITY'] },
  { id: 'T2-F02-03', tier: 2, feature: 'F02', match: ['FLOW-MCR-RAPID-THUMBS'] },
  { id: 'T2-F02-04', tier: 2, feature: 'F02', match: ['INSPECT-CANVAS-RESIZE'] },
  { id: 'T2-F02-05', tier: 2, feature: 'F02', match: ['INSPECT-IMAGES-desktop-*', 'INSPECT-RUNTIME-desktop-*'] },

  { id: 'T2-F03-01', tier: 2, feature: 'F03', match: ['FLOW-REDUCED-MOTION'] },
  { id: 'T2-F03-02', tier: 2, feature: 'F03', match: ['INSPECT-SCROLL-SWEEP-desktop-/', 'INSPECT-CANVAS-desktop-/'] },
  { id: 'T2-F03-03', tier: 2, feature: 'F03', match: ['FLOW-CANVAS-REVERSE-SCROLL'] },
  { id: 'T2-F03-04', tier: 2, feature: 'F03', match: ['FLOW-ANCHOR-DEEPLINK'] },
  { id: 'T2-F03-05', tier: 2, feature: 'F03', match: ['PARITY-HOME-HERO', 'PARITY-ABOUT-COUNTERS', 'FLOW-COUNTERS-SETTLED'] },

  { id: 'T2-F04-01', tier: 2, feature: 'F04', match: ['FLOW-NAV-DROPDOWN-ESC'] },
  { id: 'T2-F04-02', tier: 2, feature: 'F04', match: ['FLOW-NAV-PARENT-NO-HASH'] },
  { id: 'T2-F04-03', tier: 2, feature: 'F04', match: ['FLOW-CART-DRAWER'] },
  { id: 'T2-F04-04', tier: 2, feature: 'F04', match: ['FLOW-MOBILE-DRAWER-RESIZE'] },
  { id: 'T2-F04-05', tier: 2, feature: 'F04', match: ['FLOW-SCROLL-TO-TOP'] },

  { id: 'T2-F05-01', tier: 2, feature: 'F05', match: ['FLOW-TABLE-FILTER'] },
  { id: 'T2-F05-02', tier: 2, feature: 'F05', match: ['FLOW-TABLE-DOWNLOAD'] },
  { id: 'T2-F05-03', tier: 2, feature: 'F05', match: ['INSPECT-OVERFLOW-mobile-/'] },
  { id: 'T2-F05-04', tier: 2, feature: 'F05', match: ['FLOW-FAQ-ACCORDION'] },
  { id: 'T2-F05-05', tier: 2, feature: 'F05', match: ['FLOW-SIZE-GUIDE'] },

  { id: 'T2-F06-01', tier: 2, feature: 'F06', match: ['FLOW-REVIEW-EMPTY-BLOCKED'] },
  { id: 'T2-F06-02', tier: 2, feature: 'F06', match: ['FLOW-REVIEW-BAD-EMAIL'] },
  { id: 'T2-F06-03', tier: 2, feature: 'F06', match: ['FLOW-REVIEW-RATING-BOUNDS'] },
  { id: 'T2-F06-04', tier: 2, feature: 'F06', match: ['FLOW-REVIEW-FORM'] },
  { id: 'T2-F06-05', tier: 2, feature: 'F06', match: ['FLOW-HOME-SOLEMATE-LINKS'] },

  { id: 'T2-F07-01', tier: 2, feature: 'F07', match: ['FLOW-ARCHIVE-/products/'] },
  { id: 'T2-F07-02', tier: 2, feature: 'F07', match: ['FLOW-ARCHIVE-ALL-SORTS'] },
  { id: 'T2-F07-03', tier: 2, feature: 'F07', match: ['FLOW-ARCHIVE-QUERY-SORT'] },
  { id: 'T2-F07-04', tier: 2, feature: 'F07', match: ['FLOW-ARCHIVE-/products', 'FLOW-ARCHIVE-/shop'] },
  { id: 'T2-F07-05', tier: 2, feature: 'F07', match: ['FLOW-ARCHIVE-COUNT'] },

  { id: 'T2-F08-01', tier: 2, feature: 'F08', match: ['FLOW-PDP-UNSELECTED-GUARD'] },
  { id: 'T2-F08-02', tier: 2, feature: 'F08', match: ['FLOW-PDP-QTY-ZERO-BVA'] },
  { id: 'T2-F08-03', tier: 2, feature: 'F08', match: ['FLOW-QTY-10-SUBTOTAL'] },
  { id: 'T2-F08-04', tier: 2, feature: 'F08', match: ['FLOW-MCR-DISTINCT-COLOURS-RELOAD'] },
  { id: 'T2-F08-05', tier: 2, feature: 'F08', match: ['FLOW-CART-SAME-VARIANT-MERGE'] },

  { id: 'T2-F09-01', tier: 2, feature: 'F09', match: ['FLOW-CART-DECREMENT-ONE'] },
  { id: 'T2-F09-02', tier: 2, feature: 'F09', match: ['FLOW-CART-CORRUPT-JSON'] },
  { id: 'T2-F09-03', tier: 2, feature: 'F09', match: ['FLOW-CHECKOUT-VALIDATION'] },
  { id: 'T2-F09-04', tier: 2, feature: 'F09', match: ['FLOW-ACCOUNT-VALIDATION'] },
  { id: 'T2-F09-05', tier: 2, feature: 'F09', match: ['FLOW-CHECKOUT-ALIAS'] },

  { id: 'T2-F10-01', tier: 2, feature: 'F10', match: ['FLOW-CONDITIONS-NO-SLASH'] },
  { id: 'T2-F10-02', tier: 2, feature: 'F10', match: ['PARITY-CONDITION-FAQ-COUNT-*'] },
  { id: 'T2-F10-03', tier: 2, feature: 'F10', match: ['PARITY-CONDITION-NO-ROYAL-*'] },
  { id: 'T2-F10-04', tier: 2, feature: 'F10', match: ['FLOW-CONDITION-CTAS'] },
  { id: 'T2-F10-05', tier: 2, feature: 'F10', match: ['INSPECT-IMAGES-desktop-/long-standing-hours/'] },

  { id: 'T2-F11-01', tier: 2, feature: 'F11', match: ['FLOW-ABOUT-NEWSLETTER-INVALID'] },
  { id: 'T2-F11-02', tier: 2, feature: 'F11', match: ['FLOW-ABOUT-NEWSLETTER'] },
  { id: 'T2-F11-03', tier: 2, feature: 'F11', match: ['PARITY-ABOUT-COUNTERS', 'FLOW-COUNTERS-SETTLED'] },
  { id: 'T2-F11-04', tier: 2, feature: 'F11', match: ['FLOW-ABOUT-CTAS'] },
  { id: 'T2-F11-05', tier: 2, feature: 'F11', match: ['PARITY-ABOUT-TYPO-FIX'] },

  { id: 'T2-F12-01', tier: 2, feature: 'F12', match: ['FLOW-CONTACT-BLANK-REJECTED'] },
  { id: 'T2-F12-02', tier: 2, feature: 'F12', match: ['FLOW-CONTACT-BAD-EMAIL'] },
  { id: 'T2-F12-03', tier: 2, feature: 'F12', match: ['FLOW-CONTACT-FORM'] },
  { id: 'T2-F12-04', tier: 2, feature: 'F12', match: ['PARITY-CONTACT-MAP'] },
  { id: 'T2-F12-05', tier: 2, feature: 'F12', match: ['FLOW-CONTACT-DOUBLE-SUBMIT'] },

  { id: 'T2-F13-01', tier: 2, feature: 'F13', match: ['FLOW-BLOG-CAT-EDGE'] },
  { id: 'T2-F13-02', tier: 2, feature: 'F13', match: ['FLOW-BLOG-EMPTY-CAT'] },
  { id: 'T2-F13-03', tier: 2, feature: 'F13', match: ['FLOW-BLOG-PAGINATION-BOUNDS'] },
  { id: 'T2-F13-04', tier: 2, feature: 'F13', match: ['FLOW-BLOG-DUP-SLUGS'] },
  { id: 'T2-F13-05', tier: 2, feature: 'F13', match: ['FLOW-BLOG-404-SLUG'] },

  { id: 'T2-F14-01', tier: 2, feature: 'F14', match: ['PARITY-PRIVACY-ORDER'] },
  { id: 'T2-F14-02', tier: 2, feature: 'F14', match: ['PARITY-TERMS-ORDER'] },
  { id: 'T2-F14-03', tier: 2, feature: 'F14', match: ['PARITY-PRIVACY-MAILTO'] },
  { id: 'T2-F14-04', tier: 2, feature: 'F14', match: ['INSPECT-OVERFLOW-mobile-/privacy-policy/', 'INSPECT-OVERFLOW-mobile-/terms-and-conditions/'] },
  { id: 'T2-F14-05', tier: 2, feature: 'F14', match: ['PARITY-TERMS-NO-REFUND-PROMISE'] },

  { id: 'T2-F15-01', tier: 2, feature: 'F15', match: ['PARITY-HOME-TABLE'] },
  { id: 'T2-F15-02', tier: 2, feature: 'F15', match: ['INSPECT-IMAGES-desktop-/', 'INSPECT-IMAGES-mobile-/'] },
  { id: 'T2-F15-03', tier: 2, feature: 'F15', match: ['INSPECT-CANVAS-desktop-/', 'INSPECT-CANVAS-mobile-/'] },
  { id: 'T2-F15-04', tier: 2, feature: 'F15', match: ['INSPECT-SCREENSHOTS-CAPTURED'] },
  { id: 'T2-F15-05', tier: 2, feature: 'F15', match: ['FLOW-IDEMPOTENT-STATE'] },

  { id: 'T2-F16-01', tier: 2, feature: 'F16', match: ['INSPECT-BOUNDARY-narrow-320-*'] },
  { id: 'T2-F16-02', tier: 2, feature: 'F16', match: ['INSPECT-BOUNDARY-wide-1920-*'] },
  { id: 'T2-F16-03', tier: 2, feature: 'F16', match: ['FLOW-BACK-FORWARD'] },
  { id: 'T2-F16-04', tier: 2, feature: 'F16', match: ['FLOW-URL-RESILIENCE'] },
  { id: 'T2-F16-05', tier: 2, feature: 'F16', match: ['INSPECT-CLIP-OVERLAP-desktop-*', 'INSPECT-HEADER-desktop-*'] },

  // Tier 3 (18 Cross-Feature Pairwise Cases)
  ...Array.from({ length: 18 }, (_, i) => {
    const id = `T3-${String(i + 1).padStart(2, '0')}`;
    return { id, tier: 3, feature: 'Pairwise', match: [id] };
  }),

  // Tier 4 (10 Real-World Journeys)
  ...Array.from({ length: 10 }, (_, i) => {
    const id = `T4-${String(i + 1).padStart(2, '0')}`;
    return { id, tier: 4, feature: 'Journey', match: [id] };
  }),
];

function resolvePattern(pattern, allChecks) {
  if (pattern.endsWith('*')) {
    const prefix = pattern.slice(0, -1);
    return allChecks.filter((c) => c.id.startsWith(prefix));
  }
  return allChecks.filter((c) => c.id === pattern);
}

function evaluateMatrix(suites, tierFilter) {
  const allChecks = suites.flatMap((s) => s.checks);
  const wantTier = (t) =>
    tierFilter === 'all' ||
    String(tierFilter)
      .split(',')
      .map((x) => x.trim())
      .includes(String(t));

  const cases = MATRIX_SPEC.map((spec) => {
    if (!wantTier(spec.tier)) {
      return { id: spec.id, tier: spec.tier, feature: spec.feature, status: 'skipped', linkedChecks: 0, failures: [] };
    }
    const matched = spec.match.flatMap((p) => resolvePattern(p, allChecks));
    if (matched.length === 0) {
      return {
        id: spec.id,
        tier: spec.tier,
        feature: spec.feature,
        status: 'skipped',
        linkedChecks: 0,
        failures: [`unexecuted:${spec.match.join(',')}`],
      };
    }
    const failures = matched.filter((c) => !c.ok).map((c) => c.id);
    return {
      id: spec.id,
      tier: spec.tier,
      feature: spec.feature,
      status: failures.length === 0 ? 'pass' : 'fail',
      linkedChecks: matched.length,
      failures,
    };
  });

  const byTier = {};
  for (const t of [1, 2, 3, 4]) {
    const tc = cases.filter((c) => c.tier === t);
    byTier[`T${t}`] = {
      total: tc.length,
      passed: tc.filter((c) => c.status === 'pass').length,
      failed: tc.filter((c) => c.status === 'fail').length,
      skipped: tc.filter((c) => c.status === 'skipped').length,
    };
  }

  return {
    total: cases.length,
    passed: cases.filter((c) => c.status === 'pass').length,
    failed: cases.filter((c) => c.status === 'fail').length,
    skipped: cases.filter((c) => c.status === 'skipped').length,
    byTier,
    cases,
  };
}

function printHelp() {
  console.log(`InsoleAce E2E Test Runner

Usage:
  node tests/e2e/run_e2e.mjs [options]

Options:
  --dist <dir>       Built static dist/ directory (Mode A virtual host http://insoleace.local)
  --url <origin>     Live HTTP origin, e.g. http://127.0.0.1:4173 (Mode B)
  --snapshot <dir>   Authoritative live snapshot directory (or INSOLEACE_SNAPSHOT_DIR)
  --out <dir>        Output report & screenshot directory (default: tests/e2e/reports)
  --tier <spec>      Tier filter: 1 | 2 | 3 | 4 | all (default: all)
  --suite <spec>     Comma-separated suites: parity,smoke,flows,motion,all (default: all)
  --route <path>     Single route filter for targeted debugging (e.g. /products/)
  --headed           Launch Chromium headed
  --help             Show this help message
`);
}

function buildSummaryMarkdown(report) {
  const lines = [
    '# InsoleAce E2E Test Report',
    '',
    `- **Timestamp:** ${report.timestamp}`,
    `- **Mode:** ${report.mode} (${report.target})`,
    `- **Snapshot:** ${report.snapshotDir}`,
    `- **Overall Status:** ${report.overallPassed ? 'PASS' : 'FAIL'} (Suites: ${report.totals.passed}/${report.totals.total} checks passed, ${report.totals.failed} failed | Matrix: ${report.matrix.passed}/${report.matrix.total})`,
    '',
    '## Suite Breakdown',
    '',
    '| Suite | Passed | Failed | Total |',
    '|---|---:|---:|---:|',
  ];

  for (const s of report.suites) {
    lines.push(`| ${s.name} | ${s.passed} | ${s.failed} | ${s.total} |`);
  }

  lines.push(
    '',
    '## 4-Tier Matrix Breakdown (188 Cases)',
    '',
    '| Tier | Passed | Failed | Skipped | Total |',
    '|---|---:|---:|---:|---:|',
    `| Tier 1 (Feature Coverage) | ${report.matrix.byTier.T1.passed} | ${report.matrix.byTier.T1.failed} | ${report.matrix.byTier.T1.skipped} | ${report.matrix.byTier.T1.total} |`,
    `| Tier 2 (Boundary & Corner) | ${report.matrix.byTier.T2.passed} | ${report.matrix.byTier.T2.failed} | ${report.matrix.byTier.T2.skipped} | ${report.matrix.byTier.T2.total} |`,
    `| Tier 3 (Pairwise) | ${report.matrix.byTier.T3.passed} | ${report.matrix.byTier.T3.failed} | ${report.matrix.byTier.T3.skipped} | ${report.matrix.byTier.T3.total} |`,
    `| Tier 4 (Real-World Journeys) | ${report.matrix.byTier.T4.passed} | ${report.matrix.byTier.T4.failed} | ${report.matrix.byTier.T4.skipped} | ${report.matrix.byTier.T4.total} |`,
    `| **Total** | **${report.matrix.passed}** | **${report.matrix.failed}** | **${report.matrix.skipped}** | **${report.matrix.total}** |`
  );

  const failures = report.suites.flatMap((s) =>
    s.checks.filter((c) => !c.ok).map((c) => ({ suite: s.name, ...c }))
  );

  lines.push('', '## Failures');
  if (failures.length === 0) {
    lines.push('', '_None — 100% of executed assertions passed._');
  } else {
    lines.push('');
    for (const f of failures) {
      lines.push(`- **[${f.suite} / ${f.id}]** ${f.title}${f.detail ? ` — \`${f.detail}\`` : ''}`);
    }
  }

  lines.push('', '## Visual Rubric Screenshot Index');
  if (report.screenshots.length === 0) {
    lines.push('', '_No screenshots captured in this run._');
  } else {
    lines.push('', '| Viewport | Route | Checkpoint | Path |', '|---|---|---|---|');
    for (const sc of report.screenshots) {
      lines.push(`| ${sc.viewport} | ${sc.route} | ${sc.checkpoint} | \`${sc.path}\` |`);
    }
  }

  lines.push('');
  return lines.join('\n');
}

async function main() {
  const args = parseCliArgs();
  if (args.help) {
    printHelp();
    process.exit(0);
  }

  const mode = args.url ? 'url' : 'dist';
  const distDir = args.dist || path.resolve(process.cwd(), 'dist');
  const outDir = args.out || path.resolve(process.cwd(), 'tests', 'e2e', 'reports');
  ensureDir(outDir);

  const selectedSuites = new Set(
    String(args.suite || 'all')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  const runAll = selectedSuites.has('all');
  const runParity = runAll || selectedSuites.has('parity');
  const runSmoke = runAll || selectedSuites.has('smoke');
  const runMotion = runAll || selectedSuites.has('motion');
  const runFlows = runAll || selectedSuites.has('flows');

  const snapshot = loadSnapshot(args.snapshot);
  const { browser, logFile } = await launchBrowser({ outDir, headed: args.headed });

  const suites = [];
  let screenshots = [];
  let mediaSummary = [];

  try {
    if (runParity) {
      const paritySession = await createSession({
        browser,
        mode,
        distDir,
        baseUrl: args.url,
        viewport: { width: 1440, height: 900 },
        reducedMotion: 'no-preference',
      });
      const parityResult = await runContentParity({
        session: paritySession,
        snapshot,
        routeFilter: args.route,
      });
      suites.push(parityResult);
      await paritySession.close();
    }

    if (runSmoke || runMotion) {
      const inspResult = await runVisualMotionInspection({
        browser,
        mode,
        distDir,
        baseUrl: args.url,
        snapshot,
        outDir,
        routeFilter: args.route,
        runSmoke,
        runMotion,
      });
      screenshots = inspResult.screenshots || [];
      mediaSummary = inspResult.mediaSummary || [];
      suites.push({
        name: inspResult.name,
        passed: inspResult.passed,
        failed: inspResult.failed,
        total: inspResult.total,
        checks: inspResult.checks,
      });
    }

    if (runFlows) {
      const flowResult = await runInteractiveJourneys({
        browser,
        mode,
        distDir,
        baseUrl: args.url,
        snapshot,
        outDir,
        tierFilter: args.tier,
      });
      suites.push(flowResult);
    }
  } finally {
    await browser.close();
  }

  const totals = suites.reduce(
    (acc, s) => ({
      passed: acc.passed + s.passed,
      failed: acc.failed + s.failed,
      total: acc.total + s.total,
    }),
    { passed: 0, failed: 0, total: 0 }
  );

  const matrix = evaluateMatrix(suites, args.tier);
  const isFullMatrixRun = runAll && args.tier === 'all' && !args.route;
  const overallPassed =
    totals.total > 0 &&
    totals.failed === 0 &&
    (!isFullMatrixRun || (matrix.passed === 188 && matrix.failed === 0 && matrix.skipped === 0));

  const report = {
    timestamp: new Date().toISOString(),
    mode,
    target: mode === 'url' ? args.url : path.resolve(distDir),
    snapshotDir: snapshot.snapshotDir,
    chromiumLog: logFile,
    tier: args.tier,
    suite: args.suite,
    overallPassed,
    totals,
    matrix,
    suites,
    mediaSummary,
    screenshots,
  };

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2), 'utf8');
  fs.writeFileSync(path.join(outDir, 'summary.md'), buildSummaryMarkdown(report), 'utf8');

  console.log(
    `[run_e2e] ${report.overallPassed ? 'PASS' : 'FAIL'} (Checks: ${totals.passed}/${totals.total} passed, ${totals.failed} failed | Matrix: ${matrix.passed}/${matrix.total})`
  );
  console.log(`[run_e2e] Report: ${path.join(outDir, 'report.json')}`);
  console.log(`[run_e2e] Summary: ${path.join(outDir, 'summary.md')}`);

  process.exit(report.overallPassed ? 0 : 1);
}

main().catch((err) => {
  console.error('[run_e2e] Fatal error:', err);
  process.exit(1);
});
