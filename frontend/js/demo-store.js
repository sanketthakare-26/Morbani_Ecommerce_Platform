/**
 * MORBAANI — Frontend Demo State & LocalStorage Adapter
 *
 * IMPORTANT:
 * This module provides frontend-only persistence using localStorage for demo purposes.
 * Replace these methods with real API calls when connecting a backend service.
 */
"use strict";

window.MORBAANI_DEMO_STORE = (() => {
  const STORAGE_KEYS = {
    wishlist: "morbaani_wishlist_v1",
    cart: "morbaani_cart_v1"
  };

  const FREE_SHIPPING_THRESHOLD = 2999;
  const STANDARD_DEMO_DELIVERY = 150;
  const listeners = new Set();

  function notify() {
    listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or private mode failures
    }
  }

  function getProducts() {
    return Array.isArray(window.MORBAANI_PRODUCTS) ? window.MORBAANI_PRODUCTS : [];
  }

  function getProductById(id) {
    return getProducts().find((p) => p.id === id) || null;
  }

  function searchProducts(query) {
    const q = (query || "").trim().toLowerCase();
    if (!q) return [];
    return getProducts().filter((item) => {
      const hay = `${item.name} ${item.collectionName} ${item.description} ${item.fabric}`.toLowerCase();
      return hay.includes(q);
    });
  }

  /* ---- Wishlist Demo Operations ---- */

  function getWishlistIds() {
    const data = readJSON(STORAGE_KEYS.wishlist, []);
    return Array.isArray(data) ? data : [];
  }

  function isWishlisted(id) {
    return getWishlistIds().includes(id);
  }

  function toggleWishlist(id) {
    const current = getWishlistIds();
    const exists = current.includes(id);
    const updated = exists ? current.filter((item) => item !== id) : [...current, id];
    writeJSON(STORAGE_KEYS.wishlist, updated);
    notify();
    return !exists;
  }

  function removeWishlist(id) {
    const updated = getWishlistIds().filter((item) => item !== id);
    writeJSON(STORAGE_KEYS.wishlist, updated);
    notify();
  }

  /* ---- Shopping Bag / Cart Demo Operations ---- */

  function getCart() {
    const data = readJSON(STORAGE_KEYS.cart, []);
    return Array.isArray(data) ? data : [];
  }

  function saveCart(items) {
    writeJSON(STORAGE_KEYS.cart, items);
    notify();
  }

  function addToCart({ id, size, color, qty = 1 }) {
    const product = getProductById(id);
    if (!product) return getCart();

    const safeSize = size || (product.sizes.includes("M") ? "M" : product.sizes[0]);
    const safeColor = color || product.colors[0].name;
    const safeQty = Math.min(10, Math.max(1, Number(qty) || 1));

    const cart = getCart();
    const existing = cart.find(
      (entry) => entry.id === id && entry.size === safeSize && entry.color === safeColor
    );

    if (existing) {
      existing.qty = Math.min(10, existing.qty + safeQty);
    } else {
      cart.push({ id, size: safeSize, color: safeColor, qty: safeQty });
    }

    saveCart(cart);
    return cart;
  }

  function updateCartItemQty(index, delta) {
    const cart = getCart();
    if (!cart[index]) return cart;
    cart[index].qty = Math.min(10, Math.max(1, (Number(cart[index].qty) || 1) + delta));
    saveCart(cart);
    return cart;
  }

  function removeCartItem(index) {
    const cart = getCart();
    if (!cart[index]) return cart;
    cart.splice(index, 1);
    saveCart(cart);
    return cart;
  }

  function getCartSummary() {
    const cart = getCart();
    const rows = cart
      .map((entry, idx) => ({
        entry,
        idx,
        product: getProductById(entry.id)
      }))
      .filter((row) => Boolean(row.product));

    const itemCount = rows.reduce((sum, r) => sum + (Number(r.entry.qty) || 1), 0);
    const subtotal = rows.reduce(
      (sum, r) => sum + r.product.price * (Number(r.entry.qty) || 1),
      0
    );
    const delivery = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_DEMO_DELIVERY;
    const total = subtotal + delivery;

    return {
      rows,
      itemCount,
      subtotal,
      delivery,
      total
    };
  }

  function onChange(fn) {
    if (typeof fn === "function") listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return {
    getProducts,
    getProductById,
    searchProducts,
    getWishlistIds,
    isWishlisted,
    toggleWishlist,
    removeWishlist,
    getCart,
    addToCart,
    updateCartItemQty,
    removeCartItem,
    getCartSummary,
    onChange
  };
})();
