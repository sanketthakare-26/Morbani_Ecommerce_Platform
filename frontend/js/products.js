/**
 * MORBAANI — Dynamic Product Catalog (Loaded from MongoDB via /api/products)
 */
"use strict";

window.MORBAANI_PRODUCTS = [];

(async function syncProductsFromAPI() {
  try {
    const res = await fetch("/api/products");
    if (!res.ok) return;
    const liveProducts = await res.json();
    if (Array.isArray(liveProducts)) {
      window.MORBAANI_PRODUCTS = liveProducts;
      window.dispatchEvent(new CustomEvent("morbaani:products-loaded", { detail: liveProducts }));
    }
  } catch {
    // Keep empty array if backend is unreachable
  }
})();
