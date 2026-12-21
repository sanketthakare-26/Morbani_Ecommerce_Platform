/**
 * MORBAANI — Soul of the Pink City
 * Main Frontend UI Controllers (Separated from Demo Store)
 */
"use strict";

const MORBAANI = (() => {
  const SELECTORS = {
    navbar: "#site-navbar",
    dropdowns: "[data-dropdown]",
    dropdownTrigger: "[data-dropdown-trigger]",
    searchToggle: "#search-toggle",
    searchClose: "#search-close",
    searchPanel: "#navbar-search-panel",
    searchForm: "#navbar-search-form",
    searchInput: "#navbar-search-input",
    mobileOpenBtn: "#mobile-menu-open",
    mobileCloseBtn: "#mobile-menu-close",
    mobileDrawer: "#mobile-drawer",
    mobileBackdrop: "#mobile-drawer-backdrop",
    mobileAccordionBtn: "[data-mobile-accordion]",
    navInteractiveLinks: "[data-nav-action]",
    swatches: "[data-copy-hex]",
    toast: "#sg-toast",
    navLinks: ".sg-nav-link",
    sections: "main section[id]",
    revealItems: "[data-reveal], [data-reveal-image]"
  };

  const COLLECTION_META = {
    all: {
      title: "All Kurtis & Collections",
      desc: "Discover pieces made for every mood, moment and memory—crafted with the timeless spirit of Jaipur."
    },
    "everyday-grace": {
      title: "Everyday Grace",
      desc: "Everyday cotton kurtis tailored in breathable mulmul and soft handloom weaves for effortless comfort."
    },
    "festive-muse": {
      title: "Festive Muse",
      desc: "Elegant festive ethnic wear illuminated by antique zari embroidery, Chanderi silks, and regal wine hues."
    },
    "the-classics": {
      title: "The Classics",
      desc: "Timeless everyday essentials crafted in warm ivory, sand, and subtle tonal detailing you will wear for years."
    },
    "pink-city-edit": {
      title: "Pink City Edit",
      desc: "Signature prints inspired by Jaipur—celebrating rosewater palettes, hand-block motifs, and Rajasthani artistry."
    }
  };

  let toastTimer = null;
  let openCartDrawerFn = null;
  let openQuickViewFn = null;

  function Store() {
    return window.MORBAANI_DEMO_STORE;
  }

  function formatINR(amount) {
    return `\u20B9${new Intl.NumberFormat("en-IN").format(Number(amount) || 0)}`;
  }

  function escapeHTML(str) {
    return String(str).replace(/[<>&"']/g, (ch) => {
      const map = { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" };
      return map[ch] || ch;
    });
  }

  function showToast(message) {
    const toast = document.querySelector(SELECTORS.toast);
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("is-visible");

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2500);
  }

  function initIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function updateNavCounts() {
    const store = Store();
    if (!store) return;

    const wishCount = store.getWishlistIds().length;
    const bagCount = store.getCartSummary().itemCount;

    document.querySelectorAll("[data-wishlist-count]").forEach((badge) => {
      badge.textContent = String(wishCount);
    });
    const mobileWishText = document.getElementById("mobile-wishlist-label");
    if (mobileWishText) mobileWishText.textContent = `Wishlist (${wishCount})`;

    document.querySelectorAll("[data-bag-count]").forEach((badge) => {
      badge.textContent = String(bagCount);
    });
    const mobileBagText = document.getElementById("mobile-bag-label");
    if (mobileBagText) mobileBagText.textContent = `Shopping Bag (${bagCount})`;
  }

  /* ------------------------------------------------------------------------
     Shared Modal Helper (Size Guide, Quick View, Demo Checkout Notice)
     ------------------------------------------------------------------------ */

  function bindModalLifecycle(modalEl, openTriggerSelector, closeBtnEl, onOpen) {
    if (!modalEl) return { open: () => {}, close: () => {} };

    const setModal = (isOpen) => {
      modalEl.classList.toggle("is-open", isOpen);
      modalEl.setAttribute("aria-hidden", String(!isOpen));
      document.body.classList.toggle("has-drawer-open", isOpen);
      if (isOpen && typeof onOpen === "function") onOpen();
    };

    if (openTriggerSelector) {
      document.querySelectorAll(openTriggerSelector).forEach((btn) => {
        btn.addEventListener("click", () => setModal(true));
      });
    }
    if (closeBtnEl) closeBtnEl.addEventListener("click", () => setModal(false));

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) setModal(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalEl.classList.contains("is-open")) setModal(false);
    });

    return {
      open: () => setModal(true),
      close: () => setModal(false)
    };
  }

  /* ------------------------------------------------------------------------
     Slide-Over Shopping Cart Drawer (Available Across All Pages)
     ------------------------------------------------------------------------ */

  function initCartDrawer() {
    const store = Store();
    if (!store) return;

    const backdrop = document.createElement("div");
    backdrop.id = "cart-drawer-backdrop";
    backdrop.className = "morb-drawer-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    const drawer = document.createElement("aside");
    drawer.id = "cart-drawer";
    drawer.className = "morb-cart-drawer";
    drawer.setAttribute("aria-label", "Shopping Bag Drawer");
    drawer.setAttribute("aria-hidden", "true");
    drawer.innerHTML = `
      <div class="morb-cart-drawer__header">
        <div>
          <p class="text-[0.625rem] uppercase tracking-atelier text-gold">Morbaani Atelier</p>
          <h2 class="font-serif text-2xl text-ink leading-tight">Shopping Bag (<span id="drawer-bag-count">0</span>)</h2>
        </div>
        <button type="button" id="cart-drawer-close" class="morb-icon-btn" aria-label="Close shopping bag">
          <i data-lucide="x" aria-hidden="true"></i>
        </button>
      </div>
      <div id="cart-drawer-body" class="morb-cart-drawer__body"></div>
      <div id="cart-drawer-footer" class="morb-cart-drawer__footer"></div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const closeBtn = drawer.querySelector("#cart-drawer-close");
    const bodyEl = drawer.querySelector("#cart-drawer-body");
    const footerEl = drawer.querySelector("#cart-drawer-footer");
    const countEl = drawer.querySelector("#drawer-bag-count");

    const renderDrawer = () => {
      const { rows, itemCount, subtotal, delivery, total } = store.getCartSummary();
      if (countEl) countEl.textContent = String(itemCount);

      if (!rows.length) {
        bodyEl.innerHTML = `
          <div class="text-center py-12 px-4">
            <p class="font-script text-3xl text-wine mb-2">Nothing in your bag yet</p>
            <p class="text-sm text-ink/70 mb-6">Explore breathable cotton mulmul and festive Chanderi kurtis.</p>
            <a href="./shop.html" class="btn btn--primary btn--sm">Explore Collection</a>
          </div>
        `;
        footerEl.innerHTML = "";
        footerEl.classList.add("hidden");
        return;
      }

      footerEl.classList.remove("hidden");
      bodyEl.innerHTML = rows
        .map(({ entry, idx, product }) => {
          const lineTotal = product.price * entry.qty;
          return `
            <article class="morb-drawer-item" data-drawer-idx="${idx}">
              <a href="./product.html?id=${encodeURIComponent(product.id)}" class="morb-drawer-item__thumb block">
                <img src="${product.image}" alt="${escapeHTML(product.alt)}" />
              </a>
              <div class="flex flex-col justify-between gap-2">
                <div>
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="font-serif text-base text-ink leading-snug">
                      <a href="./product.html?id=${encodeURIComponent(product.id)}" class="no-underline text-inherit hover:text-wine">${escapeHTML(product.name)}</a>
                    </h3>
                    <button
                      type="button"
                      class="text-[0.65rem] uppercase tracking-wider text-wine bg-transparent border-0 cursor-pointer underline"
                      data-drawer-remove="${idx}"
                    >Remove</button>
                  </div>
                  <p class="text-[0.7rem] uppercase tracking-wider text-ink/60 mt-0.5">
                    ${escapeHTML(entry.size)} &middot; ${escapeHTML(entry.color)}
                  </p>
                </div>

                <div class="flex items-center justify-between gap-2">
                  <div class="morb-qty-control" style="height: 1.9rem;">
                    <button type="button" class="morb-qty-btn" style="width:1.75rem;" data-drawer-dec="${idx}" aria-label="Decrease quantity">&minus;</button>
                    <span class="morb-qty-value" style="min-width:1.65rem;font-size:0.78rem;">${entry.qty}</span>
                    <button type="button" class="morb-qty-btn" style="width:1.75rem;" data-drawer-inc="${idx}" aria-label="Increase quantity">&plus;</button>
                  </div>
                  <span class="text-sm font-medium text-ink">${formatINR(lineTotal)}</span>
                </div>
              </div>
            </article>
          `;
        })
        .join("");

      footerEl.innerHTML = `
        <div class="space-y-1.5 text-sm mb-4">
          <div class="flex items-center justify-between text-ink/75">
            <span>Subtotal</span>
            <span class="font-medium text-ink">${formatINR(subtotal)}</span>
          </div>
          <div class="flex items-center justify-between text-xs text-ink/65">
            <span>Delivery (Demo)</span>
            <span>${delivery === 0 ? "Complimentary" : formatINR(delivery)}</span>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-ink/15 font-medium text-ink">
            <span>Estimated Total</span>
            <span class="text-wine">${formatINR(total)}</span>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <a href="./cart.html" class="btn btn--outline-wine btn--sm w-full">View Bag</a>
          <a href="./cart.html?demoCheckout=1" class="btn btn--primary btn--sm w-full">Demo Checkout</a>
        </div>
      `;
    };

    const setOpen = (isOpen) => {
      if (isOpen) renderDrawer();
      drawer.classList.toggle("is-open", isOpen);
      backdrop.classList.toggle("is-open", isOpen);
      drawer.setAttribute("aria-hidden", String(!isOpen));
      document.body.classList.toggle("has-drawer-open", isOpen);
      if (isOpen && window.MORBAANI_MOTION) {
        window.MORBAANI_MOTION.animateDrawerItems(bodyEl);
      }
      if (isOpen && closeBtn) window.setTimeout(() => closeBtn.focus(), 100);
    };

    openCartDrawerFn = () => setOpen(true);

    if (closeBtn) closeBtn.addEventListener("click", () => setOpen(false));
    backdrop.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawer.classList.contains("is-open")) setOpen(false);
    });

    bodyEl.addEventListener("click", (e) => {
      const dec = e.target.closest("[data-drawer-dec]");
      if (dec) {
        store.updateCartItemQty(Number(dec.getAttribute("data-drawer-dec")), -1);
        return;
      }
      const inc = e.target.closest("[data-drawer-inc]");
      if (inc) {
        store.updateCartItemQty(Number(inc.getAttribute("data-drawer-inc")), 1);
        return;
      }
      const rem = e.target.closest("[data-drawer-remove]");
      if (rem) {
        store.removeCartItem(Number(rem.getAttribute("data-drawer-remove")));
        showToast("Removed item from Shopping Bag");
      }
    });

    // Intercept navbar / mobile drawer Shopping Bag triggers (except when already on cart.html)
    document.querySelectorAll('a[aria-label="Shopping Bag"], a[href="./cart.html"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        if (window.location.pathname.endsWith("/cart.html")) return;
        e.preventDefault();
        setOpen(true);
      });
    });

    store.onChange(() => {
      if (drawer.classList.contains("is-open")) renderDrawer();
    });

    initIcons();
  }

  /* ------------------------------------------------------------------------
     Product Quick View Modal (Available Across All Product Grids)
     ------------------------------------------------------------------------ */

  function initQuickViewModal() {
    const store = Store();
    if (!store) return;

    const backdrop = document.createElement("div");
    backdrop.id = "quick-view-modal";
    backdrop.className = "morb-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "qv-title");
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
      <div class="morb-modal morb-modal--wide">
        <button type="button" id="qv-close" class="morb-icon-btn absolute top-4 right-4" aria-label="Close quick view">
          <i data-lucide="x" aria-hidden="true"></i>
        </button>
        <div id="qv-content" class="morb-qv-grid"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const contentEl = backdrop.querySelector("#qv-content");
    const closeBtn = backdrop.querySelector("#qv-close");
    const controller = bindModalLifecycle(backdrop, null, closeBtn);

    let activeProduct = null;
    let qvSize = "M";
    let qvColor = "";
    let qvQty = 1;

    const renderQuickView = (product) => {
      activeProduct = product;
      qvSize = product.sizes.includes("M") ? "M" : product.sizes[0];
      qvColor = product.colors[0].name;
      qvQty = 1;

      const discountHtml = product.originalPrice
        ? `<span class="text-sm text-ink/50 line-through">${formatINR(product.originalPrice)}</span>
           <span class="morb-discount-pill">Save ${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%</span>`
        : "";

      const thumbs = (product.gallery || [product.image, product.hoverImage])
        .map(
          (src, idx) => `
          <button type="button" class="morb-pdp-thumb w-14 ${idx === 0 ? "is-active" : ""}" data-qv-thumb="${src}">
            <img src="${src}" alt="${escapeHTML(product.name)} thumbnail ${idx + 1}" />
          </button>`
        )
        .join("");

      const colorsHtml = product.colors
        .map(
          (c) => `
          <button
            type="button"
            class="morb-color-dot w-4 h-4 ${c.name === qvColor ? "is-selected" : ""}"
            style="background-color:${c.hex};"
            data-qv-color="${escapeHTML(c.name)}"
            aria-label="Colour ${escapeHTML(c.name)}"
          ></button>`
        )
        .join("");

      const sizesHtml = product.sizes
        .map(
          (sz) => `
          <button
            type="button"
            class="morb-filter-chip ${sz === qvSize ? "is-active" : ""}"
            data-qv-size="${sz}"
          >${sz}</button>`
        )
        .join("");

      const wishlisted = store.isWishlisted(product.id);

      contentEl.innerHTML = `
        <div>
          <figure class="morb-pdp-main mb-3">
            <img id="qv-main-img" src="${product.image}" alt="${escapeHTML(product.alt)}" />
          </figure>
          <div class="flex gap-2" id="qv-thumbs">${thumbs}</div>
        </div>

        <div>
          <span class="morb-product-badge static inline-block mb-2">${escapeHTML(product.badge)}</span>
          <h2 id="qv-title" class="heading-2 mb-2">${escapeHTML(product.name)}</h2>
          <div class="flex flex-wrap items-center gap-3 mb-4">
            <span class="text-lg font-medium text-ink">${formatINR(product.price)}</span>
            ${discountHtml}
          </div>

          <p class="text-sm text-ink/75 leading-relaxed mb-5">${escapeHTML(product.description)}</p>

          <div class="mb-4">
            <p class="text-xs uppercase tracking-editorial text-ink/70 mb-2">
              Colour: <span id="qv-color-label" class="text-ink font-medium">${escapeHTML(qvColor)}</span>
            </p>
            <div class="flex items-center gap-2.5">${colorsHtml}</div>
          </div>

          <div class="mb-5">
            <p class="text-xs uppercase tracking-editorial text-ink/70 mb-2">Size</p>
            <div class="flex flex-wrap gap-2">${sizesHtml}</div>
          </div>

          <div class="flex flex-wrap items-center gap-3 mb-4">
            <div class="morb-qty-control" style="height:2.75rem;">
              <button type="button" id="qv-qty-dec" class="morb-qty-btn" aria-label="Decrease quantity">&minus;</button>
              <span id="qv-qty-val" class="morb-qty-value">1</span>
              <button type="button" id="qv-qty-inc" class="morb-qty-btn" aria-label="Increase quantity">&plus;</button>
            </div>
            <button type="button" id="qv-add-bag" class="btn btn--primary flex-1">Add to Bag</button>
          </div>

          <div class="flex items-center justify-between gap-4 pt-3 border-t border-ink/15">
            <button type="button" id="qv-wish-btn" class="text-xs uppercase tracking-editorial text-wine bg-transparent border-0 cursor-pointer flex items-center gap-1.5">
              <i data-lucide="heart" class="w-4 h-4" aria-hidden="true"></i>
              <span>${wishlisted ? "Saved in Wishlist" : "Save to Wishlist"}</span>
            </button>
            <a href="./product.html?id=${encodeURIComponent(product.id)}" class="btn-link">
              <span>Full Details</span>
              <span class="btn-link__arrow" aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>
      `;

      initIcons();
    };

    contentEl.addEventListener("click", (e) => {
      if (!activeProduct) return;

      const thumb = e.target.closest("[data-qv-thumb]");
      if (thumb) {
        const main = contentEl.querySelector("#qv-main-img");
        const nextSrc = thumb.getAttribute("data-qv-thumb");
        if (main && nextSrc) {
          if (window.MORBAANI_MOTION) {
            window.MORBAANI_MOTION.crossfadeImage(main, nextSrc);
          } else {
            main.src = nextSrc;
          }
        }
        contentEl.querySelectorAll("[data-qv-thumb]").forEach((t) => t.classList.toggle("is-active", t === thumb));
        return;
      }

      const col = e.target.closest("[data-qv-color]");
      if (col) {
        qvColor = col.getAttribute("data-qv-color");
        const label = contentEl.querySelector("#qv-color-label");
        if (label) label.textContent = qvColor;
        contentEl.querySelectorAll("[data-qv-color]").forEach((b) => b.classList.toggle("is-selected", b === col));
        return;
      }

      const sz = e.target.closest("[data-qv-size]");
      if (sz) {
        qvSize = sz.getAttribute("data-qv-size");
        contentEl.querySelectorAll("[data-qv-size]").forEach((b) => b.classList.toggle("is-active", b === sz));
        return;
      }

      if (e.target.closest("#qv-qty-dec")) {
        qvQty = Math.max(1, qvQty - 1);
        const val = contentEl.querySelector("#qv-qty-val");
        if (val) val.textContent = String(qvQty);
        return;
      }

      if (e.target.closest("#qv-qty-inc")) {
        qvQty = Math.min(10, qvQty + 1);
        const val = contentEl.querySelector("#qv-qty-val");
        if (val) val.textContent = String(qvQty);
        return;
      }

      if (e.target.closest("#qv-add-bag")) {
        store.addToCart({ id: activeProduct.id, size: qvSize, color: qvColor, qty: qvQty });
        controller.close();
        showToast(`Added ${qvQty} \u00D7 ${activeProduct.name} (${qvSize}) to Bag`);
        if (openCartDrawerFn) openCartDrawerFn();
        return;
      }

      if (e.target.closest("#qv-wish-btn")) {
        const saved = store.toggleWishlist(activeProduct.id);
        const btn = contentEl.querySelector("#qv-wish-btn span");
        if (btn) btn.textContent = saved ? "Saved in Wishlist" : "Save to Wishlist";
        document.querySelectorAll(`[data-wishlist-toggle="${activeProduct.id}"]`).forEach((cardBtn) => {
          cardBtn.classList.toggle("is-wishlisted", saved);
          cardBtn.setAttribute("aria-pressed", String(saved));
        });
        showToast(saved ? `Saved ${activeProduct.name} to Wishlist` : `Removed ${activeProduct.name} from Wishlist`);
      }
    });

    openQuickViewFn = (productId) => {
      const product = store.getProductById(productId);
      if (!product) return;
      renderQuickView(product);
      controller.open();
    };

    initIcons();
  }

  /* ------------------------------------------------------------------------
     Shared Product Card Renderer & Event Binder
     ------------------------------------------------------------------------ */

  function renderProductCardHTML(item, selectedSizes = {}, selectedColors = {}) {
    const store = Store();
    const wishlisted = store ? store.isWishlisted(item.id) : false;
    const activeSize =
      selectedSizes[item.id] || (item.sizes.includes("M") ? "M" : item.sizes[0]);
    const activeColor = selectedColors[item.id] || item.colors[0].name;
    const badgeClass =
      item.badge.toLowerCase() === "bestseller" ? "morb-product-badge--bestseller" : "";
    const sizeSummary = `${item.sizes[0]} \u2013 ${item.sizes[item.sizes.length - 1]}`;
    const detailUrl = `./product.html?id=${encodeURIComponent(item.id)}`;

    const sizesHtml = item.sizes
      .map(
        (sz) => `
        <button
          type="button"
          class="morb-size-pill ${sz === activeSize ? "is-selected" : ""}"
          data-select-size="${sz}"
          data-product-id="${item.id}"
          aria-label="Select size ${sz} for ${escapeHTML(item.name)}"
        >${sz}</button>`
      )
      .join("");

    const colorsHtml = item.colors
      .map(
        (col) => `
        <button
          type="button"
          class="morb-color-dot ${col.name === activeColor ? "is-selected" : ""}"
          style="background-color: ${col.hex};"
          data-select-color="${escapeHTML(col.name)}"
          data-product-id="${item.id}"
          title="${escapeHTML(col.name)}"
          aria-label="Colour ${escapeHTML(col.name)}"
        ></button>`
      )
      .join("");

    const originalPriceHtml = item.originalPrice
      ? `<span class="morb-product-price-old">${formatINR(item.originalPrice)}</span>`
      : "";

    return `
      <article class="morb-product-card" data-product-card="${item.id}">
        <div class="morb-product-media-wrap">
          <div class="morb-product-media">
            <a href="${detailUrl}" class="block w-full h-full" aria-label="View ${escapeHTML(item.name)}">
              <img
                src="${item.image}"
                alt="${escapeHTML(item.alt)}"
                class="morb-product-img morb-product-img--primary"
                loading="lazy"
              />
              <img
                src="${item.hoverImage}"
                alt="${escapeHTML(item.name)} detail view"
                class="morb-product-img morb-product-img--secondary"
                loading="lazy"
              />
            </a>

            <span class="morb-product-badge ${badgeClass}">${escapeHTML(item.badge)}</span>

            <button
              type="button"
              class="morb-wishlist-btn ${wishlisted ? "is-wishlisted" : ""}"
              data-wishlist-toggle="${item.id}"
              aria-label="${wishlisted ? "Remove from wishlist" : "Add to wishlist"}: ${escapeHTML(item.name)}"
              aria-pressed="${wishlisted}"
            >
              <i data-lucide="heart" aria-hidden="true"></i>
            </button>

            <button
              type="button"
              class="morb-quickview-btn"
              data-quickview-open="${item.id}"
              aria-label="Quick view ${escapeHTML(item.name)}"
              title="Quick View"
            >
              <i data-lucide="eye" aria-hidden="true"></i>
            </button>
          </div>

          <div class="morb-quick-add" aria-label="Quick add options for ${escapeHTML(item.name)}">
            <div class="morb-size-row">${sizesHtml}</div>
            <button type="button" class="morb-quick-add-btn" data-quick-add="${item.id}">
              Quick Add
            </button>
          </div>
        </div>

        <div class="morb-product-info">
          <div class="morb-product-options">
            <div class="morb-color-list">${colorsHtml}</div>
            <span class="morb-product-sizes-summary">${sizeSummary}</span>
          </div>
          <h3 class="morb-product-title">
            <a href="${detailUrl}" class="no-underline text-inherit hover:text-wine">${escapeHTML(item.name)}</a>
          </h3>
          <div class="morb-product-price-row">
            <span class="morb-product-price">${formatINR(item.price)}</span>
            ${originalPriceHtml}
          </div>
        </div>
      </article>`;
  }

  function bindProductGridEvents(grid, selectedSizes = {}, selectedColors = {}) {
    const store = Store();
    if (!grid || !store) return;

    grid.addEventListener("click", (event) => {
      const qvBtn = event.target.closest("[data-quickview-open]");
      if (qvBtn) {
        const id = qvBtn.getAttribute("data-quickview-open");
        if (openQuickViewFn && id) openQuickViewFn(id);
        return;
      }

      const wishBtn = event.target.closest("[data-wishlist-toggle]");
      if (wishBtn) {
        const id = wishBtn.getAttribute("data-wishlist-toggle");
        const item = store.getProductById(id);
        if (!item) return;

        const nowSaved = store.toggleWishlist(id);
        wishBtn.classList.toggle("is-wishlisted", nowSaved);
        wishBtn.setAttribute("aria-pressed", String(nowSaved));
        showToast(nowSaved ? `Saved ${item.name} to Wishlist` : `Removed ${item.name} from Wishlist`);
        return;
      }

      const sizeBtn = event.target.closest("[data-select-size]");
      if (sizeBtn) {
        const id = sizeBtn.getAttribute("data-product-id");
        const sz = sizeBtn.getAttribute("data-select-size");
        if (!id || !sz) return;
        selectedSizes[id] = sz;
        const card = sizeBtn.closest("[data-product-card]");
        if (card) {
          card.querySelectorAll("[data-select-size]").forEach((btn) => {
            btn.classList.toggle("is-selected", btn === sizeBtn);
          });
        }
        return;
      }

      const colorBtn = event.target.closest("[data-select-color]");
      if (colorBtn) {
        const id = colorBtn.getAttribute("data-product-id");
        const colorName = colorBtn.getAttribute("data-select-color");
        if (!id || !colorName) return;
        selectedColors[id] = colorName;
        const card = colorBtn.closest("[data-product-card]");
        if (card) {
          card.querySelectorAll("[data-select-color]").forEach((btn) => {
            btn.classList.toggle("is-selected", btn === colorBtn);
          });
        }
        showToast(`Selected colour: ${colorName}`);
        return;
      }

      const addBtn = event.target.closest("[data-quick-add]");
      if (addBtn) {
        const id = addBtn.getAttribute("data-quick-add");
        const item = store.getProductById(id);
        if (!item) return;
        const sz = selectedSizes[id] || (item.sizes.includes("M") ? "M" : item.sizes[0]);
        const col = selectedColors[id] || item.colors[0].name;
        store.addToCart({ id, size: sz, color: col, qty: 1 });
        showToast(`Added ${item.name} (${sz}, ${col}) to Bag`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Header, Search (with Live Suggestions), Mobile Drawer & Hero
     ------------------------------------------------------------------------ */

  function initStickyNavbar() {
    const navbar = document.querySelector(SELECTORS.navbar);
    if (!navbar) return;

    const syncScrollState = () => {
      navbar.classList.toggle("is-scrolled", window.scrollY > 20);
    };

    syncScrollState();
    window.addEventListener("scroll", syncScrollState, { passive: true });
  }

  function initDropdowns() {
    const dropdowns = Array.from(document.querySelectorAll(SELECTORS.dropdowns));
    if (!dropdowns.length) return;

    const closeAll = (except = null) => {
      dropdowns.forEach((dropdown) => {
        if (dropdown === except) return;
        dropdown.classList.remove("is-open");
        const trigger = dropdown.querySelector(SELECTORS.dropdownTrigger);
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      });
    };

    dropdowns.forEach((dropdown) => {
      const trigger = dropdown.querySelector(SELECTORS.dropdownTrigger);
      if (!trigger) return;

      let closeDelay = null;
      let openedByHoverAt = 0;

      dropdown.addEventListener("mouseenter", () => {
        window.clearTimeout(closeDelay);
        const wasOpen = dropdown.classList.contains("is-open");
        closeAll(dropdown);
        dropdown.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        if (!wasOpen) openedByHoverAt = Date.now();
      });

      dropdown.addEventListener("mouseleave", () => {
        closeDelay = window.setTimeout(() => {
          dropdown.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
        }, 120);
      });

      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (Date.now() - openedByHoverAt < 350) {
          openedByHoverAt = 0;
          return;
        }
        const willOpen = !dropdown.classList.contains("is-open");
        closeAll(willOpen ? dropdown : null);
        dropdown.classList.toggle("is-open", willOpen);
        trigger.setAttribute("aria-expanded", String(willOpen));
      });

      dropdown.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => closeAll());
      });
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(SELECTORS.dropdowns)) closeAll();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeAll();
    });
  }

  function initSearchPanel() {
    const toggleBtn = document.querySelector(SELECTORS.searchToggle);
    const closeBtn = document.querySelector(SELECTORS.searchClose);
    const panel = document.querySelector(SELECTORS.searchPanel);
    const form = document.querySelector(SELECTORS.searchForm);
    const input = document.querySelector(SELECTORS.searchInput);
    const store = Store();
    if (!toggleBtn || !panel) return;

    // Create live search results container inside search panel
    let resultsBox = panel.querySelector("#navbar-search-results");
    if (!resultsBox && panel.querySelector(".morb-container")) {
      resultsBox = document.createElement("div");
      resultsBox.id = "navbar-search-results";
      resultsBox.className = "morb-search-results hidden";
      panel.querySelector(".morb-container").appendChild(resultsBox);
    }

    const renderSuggestions = (query) => {
      if (!resultsBox || !store) return;
      const trimmed = query.trim();
      if (trimmed.length < 2) {
        resultsBox.classList.add("hidden");
        resultsBox.innerHTML = "";
        return;
      }

      const matches = store.searchProducts(trimmed).slice(0, 4);
      resultsBox.classList.remove("hidden");

      if (!matches.length) {
        resultsBox.innerHTML = `<p class="text-xs text-ink/65 col-span-full py-1">No matching kurtis found for “${escapeHTML(trimmed)}”.</p>`;
        return;
      }

      resultsBox.innerHTML = matches
        .map(
          (item) => `
          <a href="./product.html?id=${encodeURIComponent(item.id)}" class="morb-search-result-item">
            <img src="${item.image}" alt="${escapeHTML(item.name)}" />
            <div class="min-w-0">
              <p class="font-serif text-base text-ink truncate">${escapeHTML(item.name)}</p>
              <p class="text-xs text-wine">${formatINR(item.price)} &middot; ${escapeHTML(item.collectionName)}</p>
            </div>
          </a>`
        )
        .join("");
    };

    const navbarEl = document.querySelector(SELECTORS.navbar);

    const setOpen = (isOpen) => {
      panel.classList.toggle("is-open", isOpen);
      if (navbarEl) navbarEl.classList.toggle("is-search-open", isOpen);
      panel.setAttribute("aria-hidden", String(!isOpen));
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      if (isOpen && input) window.setTimeout(() => input.focus(), 140);
      if (!isOpen && resultsBox) {
        resultsBox.classList.add("hidden");
      }
    };

    toggleBtn.addEventListener("click", () => {
      setOpen(!panel.classList.contains("is-open"));
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        setOpen(false);
        toggleBtn.focus();
      });
    }

    if (input) {
      input.addEventListener("input", () => renderSuggestions(input.value));
    }

    if (form && input) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = input.value.trim();
        if (!query) {
          showToast("Enter a keyword to search Morbaani");
          input.focus();
          return;
        }
        window.location.href = `./shop.html?q=${encodeURIComponent(query)}`;
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && panel.classList.contains("is-open")) {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  function initMobileDrawer() {
    const openBtn = document.querySelector(SELECTORS.mobileOpenBtn);
    const closeBtn = document.querySelector(SELECTORS.mobileCloseBtn);
    const drawer = document.querySelector(SELECTORS.mobileDrawer);
    const backdrop = document.querySelector(SELECTORS.mobileBackdrop);
    if (!openBtn || !drawer || !backdrop) return;

    const setDrawerState = (isOpen) => {
      drawer.classList.toggle("is-open", isOpen);
      backdrop.classList.toggle("is-open", isOpen);
      drawer.setAttribute("aria-hidden", String(!isOpen));
      openBtn.setAttribute("aria-expanded", String(isOpen));
      document.body.classList.toggle("has-drawer-open", isOpen);

      if (isOpen && closeBtn) window.setTimeout(() => closeBtn.focus(), 120);
      else if (!isOpen) openBtn.focus();
    };

    openBtn.addEventListener("click", () => setDrawerState(true));
    if (closeBtn) closeBtn.addEventListener("click", () => setDrawerState(false));
    backdrop.addEventListener("click", () => setDrawerState(false));

    drawer.querySelectorAll(SELECTORS.mobileAccordionBtn).forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("aria-controls");
        const submenu = targetId ? document.getElementById(targetId) : null;
        if (!submenu) return;
        const isExpanded = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!isExpanded));
        submenu.classList.toggle("is-open", !isExpanded);
      });
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setDrawerState(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer.classList.contains("is-open")) setDrawerState(false);
    });
  }

  function initNavActionFeedback() {
    const triggers = document.querySelectorAll(SELECTORS.navInteractiveLinks);
    if (!triggers.length) return;

    triggers.forEach((el) => {
      el.addEventListener("click", (event) => {
        const href = el.getAttribute("href") || "";
        const label = el.getAttribute("data-nav-action");
        const target = href.startsWith("#") && href.length > 1 ? document.querySelector(href) : null;

        if (!target && href.startsWith("#") && label) {
          event.preventDefault();
          showToast(`${label} — Demo preview`);
        }
      });
    });
  }

  function initHeroAnimations() {
    const hero = document.getElementById("hero");
    if (!hero) return;

    window.requestAnimationFrame(() => hero.classList.add("is-entered"));

    // Skip fallback manual scroll parallax when GSAP + ScrollTrigger handle hero choreography
    if (hero.classList.contains("gsap-managed")) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    let rafId = null;

    const updateParallax = () => {
      rafId = null;
      if (window.innerWidth <= 1024) {
        hero.style.setProperty("--hero-parallax-plane", "0px");
        hero.style.setProperty("--hero-parallax-plate", "0px");
        return;
      }
      const rect = hero.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;

      const progress = Math.min(Math.max(window.scrollY / Math.max(rect.height, 1), 0), 1);
      hero.style.setProperty("--hero-parallax-plane", `${(progress * 18).toFixed(2)}px`);
      hero.style.setProperty("--hero-parallax-plate", `${(progress * -12).toFixed(2)}px`);
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!rafId) rafId = window.requestAnimationFrame(updateParallax);
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     Homepage Sections (New Arrivals, Testimonials, Newsletter)
     ------------------------------------------------------------------------ */

  function initNewArrivals() {
    const grid = document.getElementById("new-arrivals-grid");
    const store = Store();
    if (!grid || !store) return;

    const products = store.getProducts();
    if (!products.length) return;

    const tabs = Array.from(document.querySelectorAll("[data-arrivals-tab]"));
    const selectedSizes = {};
    const selectedColors = {};
    let hasRenderedArrivals = false;

    const renderProducts = (filterKey) => {
      const filtered =
        filterKey === "all"
          ? products
          : products.filter((item) => item.category.includes(filterKey));
      grid.innerHTML = filtered
        .map((item) => renderProductCardHTML(item, selectedSizes, selectedColors))
        .join("");
      initIcons();
      if (hasRenderedArrivals && window.MORBAANI_MOTION) {
        window.MORBAANI_MOTION.animateProductCards(grid, true);
      }
      hasRenderedArrivals = true;
    };

    bindProductGridEvents(grid, selectedSizes, selectedColors);

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.getAttribute("data-arrivals-tab") || "all";
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderProducts(key);
      });
    });

    renderProducts("all");
  }

  function initTestimonialSlider() {
    const slideEl = document.getElementById("testimonial-slide");
    const quoteEl = document.getElementById("testimonial-quote");
    const authorEl = document.getElementById("testimonial-author");
    const metaEl = document.getElementById("testimonial-meta");
    const editionEl = document.getElementById("testimonial-edition");
    const starsEl = document.getElementById("testimonial-stars");
    const counterEl = document.getElementById("testimonial-counter");
    const prevBtn = document.getElementById("testimonial-prev");
    const nextBtn = document.getElementById("testimonial-next");
    const dashes = Array.from(document.querySelectorAll("[data-review-dash]"));

    if (!slideEl || !quoteEl || !authorEl || !prevBtn || !nextBtn) return;

    const DEMO_REVIEWS = [
      {
        quote:
          "The mulmul feels weightless even in warm afternoon sun, and the blush floral block print has a quiet, heirloom grace I rarely find online.",
        author: "Ananya Sharma",
        location: "Jaipur \u00B7 Sample Demo Review",
        edition: "Gulabi Bagh Chanderi Kurti",
        rating: 5
      },
      {
        quote:
          "Wore the heritage wine Anarkali to an intimate family dinner\u2014everyone asked where it was tailored. The antique zari trim catches light so softly.",
        author: "Meera Rathore",
        location: "Udaipur \u00B7 Sample Demo Review",
        edition: "Amer Wine Zari Anarkali",
        rating: 5
      },
      {
        quote:
          "Effortless everyday silhouettes that still feel dressed up for work and gallery afternoons. The ivory chikankari cotton drapes beautifully.",
        author: "Kavya Kapoor",
        location: "New Delhi \u00B7 Sample Demo Review",
        edition: "Noor Ivory Chikankari Mulmul",
        rating: 5
      },
      {
        quote:
          "There is an understated refinement to the packaging, stitching, and Sanganeri rose palette\u2014it genuinely feels like wearing a small piece of Jaipur.",
        author: "Rhea Malhotra",
        location: "Mumbai \u00B7 Sample Demo Review",
        edition: "Sanganeri Rose A-Line Kurti",
        rating: 5
      }
    ];

    let activeIndex = 0;
    let isAnimating = false;

    const applySlide = (index) => {
      const review = DEMO_REVIEWS[index];
      quoteEl.textContent = review.quote;
      authorEl.textContent = review.author;
      if (metaEl) metaEl.textContent = review.location;
      if (editionEl) editionEl.textContent = review.edition;
      if (counterEl) counterEl.textContent = `0${index + 1} / 0${DEMO_REVIEWS.length}`;
      if (starsEl) {
        starsEl.innerHTML = Array.from({ length: review.rating })
          .map(() => `<i data-lucide="star" aria-hidden="true"></i>`)
          .join("");
        starsEl.setAttribute("aria-label", `${review.rating} out of 5 stars`);
        initIcons();
      }
      dashes.forEach((dash, idx) => {
        const active = idx === index;
        dash.classList.toggle("is-active", active);
        dash.setAttribute("aria-current", active ? "true" : "false");
      });
    };

    const goToSlide = (nextIndex, explicitDir = 0) => {
      if (isAnimating) return;
      const wrapped = (nextIndex + DEMO_REVIEWS.length) % DEMO_REVIEWS.length;
      if (wrapped === activeIndex) return;

      const direction = explicitDir !== 0 ? explicitDir : nextIndex > activeIndex ? 1 : -1;
      isAnimating = true;

      if (window.MORBAANI_MOTION) {
        window.MORBAANI_MOTION
          .animateTestimonialSwap(
            slideEl,
            () => {
              activeIndex = wrapped;
              applySlide(activeIndex);
            },
            direction
          )
          .then(() => {
            isAnimating = false;
          });
        return;
      }

      slideEl.classList.add("is-transitioning");
      window.setTimeout(() => {
        activeIndex = wrapped;
        applySlide(activeIndex);
        slideEl.classList.remove("is-transitioning");
        isAnimating = false;
      }, 210);
    };

    prevBtn.addEventListener("click", () => goToSlide(activeIndex - 1, -1));
    nextBtn.addEventListener("click", () => goToSlide(activeIndex + 1, 1));

    dashes.forEach((dash) => {
      dash.addEventListener("click", () => {
        const idx = Number(dash.getAttribute("data-review-dash"));
        if (!Number.isNaN(idx)) goToSlide(idx);
      });
    });

    applySlide(0);
  }

  function initNewsletterForm() {
    const form = document.getElementById("newsletter-form");
    const input = document.getElementById("newsletter-email");
    const feedback = document.getElementById("newsletter-feedback");
    if (!form || !input || !feedback) return;

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    const setFeedback = (type, htmlMessage) => {
      feedback.classList.remove("is-error", "is-success");
      if (type) feedback.classList.add(type === "error" ? "is-error" : "is-success");
      feedback.innerHTML = htmlMessage;
    };

    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid") === "true") {
        input.removeAttribute("aria-invalid");
        setFeedback("", "");
      }
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = input.value.trim();

      if (!email) {
        input.setAttribute("aria-invalid", "true");
        setFeedback("error", "Please enter your email address to subscribe.");
        input.focus();
        return;
      }

      if (!EMAIL_REGEX.test(email)) {
        input.setAttribute("aria-invalid", "true");
        setFeedback("error", "Please enter a valid email address (for example, name@example.com).");
        input.focus();
        return;
      }

      input.removeAttribute("aria-invalid");
      setFeedback(
        "success",
        `<span class="font-script text-2xl text-blush block leading-none mb-1">Welcome to the Morbaani Circle</span>` +
          `<span>Thank you \u2014 a little love from Jaipur is on its way to <strong>${escapeHTML(email)}</strong> (Demo).</span>`
      );
      input.value = "";
      showToast("Subscribed to Morbaani updates");
    });
  }

  /* ------------------------------------------------------------------------
     Shop Page, PDP, Wishlist, Cart, Contact & Account
     ------------------------------------------------------------------------ */

  function initShopPage() {
    const grid = document.getElementById("shop-grid");
    const store = Store();
    if (!grid || !store) return;

    const products = store.getProducts();
    const params = new URLSearchParams(window.location.search);
    const state = {
      category: params.get("category") || "all",
      price: "all",
      size: "all",
      color: "all",
      sort: "featured",
      query: (params.get("q") || "").trim()
    };

    // Allow dynamic admin-created category slugs from URL
    if (!state.category) state.category = "all";

    const titleEl = document.getElementById("shop-heading");
    const descEl = document.getElementById("shop-desc");
    const crumbEl = document.getElementById("shop-breadcrumb-current");
    const countEl = document.getElementById("shop-count");
    const sortEl = document.getElementById("shop-sort");
    const clearBtn = document.getElementById("shop-clear-filters");
    const emptyResetBtn = document.getElementById("shop-empty-reset");
    const emptyEl = document.getElementById("shop-empty");
    const searchBadgeEl = document.getElementById("shop-search-badge");

    const filterOpenBtn = document.getElementById("shop-filter-open");
    const filterCloseBtn = document.getElementById("shop-filter-close");
    const filterApplyBtn = document.getElementById("shop-filter-apply");
    const filterDrawer = document.getElementById("shop-filter-drawer");
    const filterBackdrop = document.getElementById("shop-filter-backdrop");

    const setFilterDrawer = (isOpen) => {
      if (!filterDrawer || !filterBackdrop) return;
      filterDrawer.classList.toggle("is-open", isOpen);
      filterBackdrop.classList.toggle("is-open", isOpen);
      filterDrawer.setAttribute("aria-hidden", String(!isOpen));
      document.body.classList.toggle("has-drawer-open", isOpen);
    };

    if (filterOpenBtn) filterOpenBtn.addEventListener("click", () => setFilterDrawer(true));
    if (filterCloseBtn) filterCloseBtn.addEventListener("click", () => setFilterDrawer(false));
    if (filterApplyBtn) filterApplyBtn.addEventListener("click", () => setFilterDrawer(false));
    if (filterBackdrop) filterBackdrop.addEventListener("click", () => setFilterDrawer(false));

    const selectedSizes = {};
    const selectedColors = {};
    bindProductGridEvents(grid, selectedSizes, selectedColors);

    const syncFilterControlsUI = () => {
      document.querySelectorAll("[data-filter-category]").forEach((el) => {
        if (el.type === "radio") el.checked = el.value === state.category;
        else el.classList.toggle("is-active", el.getAttribute("data-filter-category") === state.category);
      });
      document.querySelectorAll("[data-filter-price]").forEach((el) => {
        el.checked = el.value === state.price;
      });
      document.querySelectorAll("[data-filter-size]").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-filter-size") === state.size);
      });
      document.querySelectorAll("[data-filter-color]").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-filter-color") === state.color);
      });
      if (sortEl) sortEl.value = state.sort;
    };

    const applyAndRender = () => {
      const meta = COLLECTION_META[state.category] || COLLECTION_META.all;
      if (titleEl) titleEl.textContent = state.query ? `Search: “${state.query}”` : meta.title;
      if (descEl) descEl.textContent = meta.desc;
      if (crumbEl) crumbEl.textContent = state.query ? "Search" : meta.title;
      if (searchBadgeEl) {
        searchBadgeEl.classList.toggle("hidden", !state.query);
        if (state.query) searchBadgeEl.textContent = `Showing matches for “${state.query}”`;
      }
      document.title = `MORBAANI — ${state.query ? "Search" : meta.title}`;

      let list = products.filter((item) => {
        if (
          state.category !== "all" &&
          item.collectionSlug !== state.category &&
          !(Array.isArray(item.category) && item.category.includes(state.category))
        ) {
          return false;
        }
        if (state.price === "under-2500" && item.price >= 2500) return false;
        if (state.price === "2500-3500" && (item.price < 2500 || item.price > 3500)) return false;
        if (state.price === "above-3500" && item.price <= 3500) return false;
        if (state.size !== "all" && !item.sizes.includes(state.size)) return false;
        if (
          state.color !== "all" &&
          !item.colors.some((c) => c.name.toLowerCase().includes(state.color.toLowerCase()))
        ) {
          return false;
        }
        if (state.query) {
          const hay = `${item.name} ${item.collectionName} ${item.description} ${item.fabric}`.toLowerCase();
          if (!hay.includes(state.query.toLowerCase())) return false;
        }
        return true;
      });

      if (state.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
      else if (state.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
      else if (state.sort === "newest") {
        list = [...list].sort((a, b) => {
          const aNew = a.badge.toLowerCase().includes("new") ? 0 : 1;
          const bNew = b.badge.toLowerCase().includes("new") ? 0 : 1;
          return aNew - bNew;
        });
      }

      if (countEl) countEl.textContent = `${list.length} ${list.length === 1 ? "Piece" : "Pieces"}`;
      if (emptyEl) emptyEl.classList.toggle("hidden", list.length > 0);
      grid.classList.toggle("hidden", list.length === 0);

      grid.innerHTML = list
        .map((item) => renderProductCardHTML(item, selectedSizes, selectedColors))
        .join("");

      syncFilterControlsUI();
      initIcons();
      if (window.MORBAANI_MOTION) {
        window.MORBAANI_MOTION.animateProductCards(grid, true);
      }
    };

    document.addEventListener("change", (event) => {
      const catInput = event.target.closest("[data-filter-category]");
      if (catInput && catInput.type === "radio") {
        state.category = catInput.value;
        applyAndRender();
      }
      const priceInput = event.target.closest("[data-filter-price]");
      if (priceInput) {
        state.price = priceInput.value;
        applyAndRender();
      }
    });

    document.addEventListener("click", (event) => {
      const catPill = event.target.closest("[data-filter-category]");
      if (catPill && catPill.tagName !== "INPUT") {
        state.category = catPill.getAttribute("data-filter-category") || "all";
        applyAndRender();
      }
      const sizeBtn = event.target.closest("[data-filter-size]");
      if (sizeBtn) {
        const val = sizeBtn.getAttribute("data-filter-size") || "all";
        state.size = state.size === val && val !== "all" ? "all" : val;
        applyAndRender();
      }
      const colorBtn = event.target.closest("[data-filter-color]");
      if (colorBtn) {
        const val = colorBtn.getAttribute("data-filter-color") || "all";
        state.color = state.color === val && val !== "all" ? "all" : val;
        applyAndRender();
      }
    });

    if (sortEl) {
      sortEl.addEventListener("change", () => {
        state.sort = sortEl.value;
        applyAndRender();
      });
    }

    const resetFilters = () => {
      state.category = "all";
      state.price = "all";
      state.size = "all";
      state.color = "all";
      state.sort = "featured";
      state.query = "";
      applyAndRender();
      showToast("Filters cleared");
    };

    if (clearBtn) clearBtn.addEventListener("click", resetFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetFilters);

    applyAndRender();
  }

  function initProductPage() {
    const root = document.getElementById("pdp-root");
    const store = Store();
    if (!root || !store) return;

    const products = store.getProducts();
    if (!products.length) return;

    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const product = store.getProductById(id) || products[0];

    let selectedSize = product.sizes.includes("M") ? "M" : product.sizes[0];
    let selectedColor = product.colors[0].name;
    let qty = 1;

    const mainImg = document.getElementById("pdp-main-image");
    const thumbsEl = document.getElementById("pdp-thumbs");
    const crumbCol = document.getElementById("pdp-crumb-collection");
    const crumbTitle = document.getElementById("pdp-crumb-title");
    const badgeEl = document.getElementById("pdp-badge");
    const titleEl = document.getElementById("pdp-title");
    const priceEl = document.getElementById("pdp-price");
    const oldPriceEl = document.getElementById("pdp-original-price");
    const discountEl = document.getElementById("pdp-discount");
    const colorNameEl = document.getElementById("pdp-color-name");
    const colorsEl = document.getElementById("pdp-colors");
    const sizesEl = document.getElementById("pdp-sizes");
    const qtyValueEl = document.getElementById("pdp-qty-value");
    const qtyMinus = document.getElementById("pdp-qty-minus");
    const qtyPlus = document.getElementById("pdp-qty-plus");
    const addBtn = document.getElementById("pdp-add-bag");
    const buyBtn = document.getElementById("pdp-buy-now");
    const wishBtn = document.getElementById("pdp-wishlist-btn");
    const descEl = document.getElementById("pdp-description");
    const fabricEl = document.getElementById("pdp-fabric");
    const careEl = document.getElementById("pdp-care");
    const relatedGrid = document.getElementById("related-products-grid");

    document.title = `MORBAANI — ${product.name}`;
    if (crumbCol) {
      crumbCol.textContent = product.collectionName;
      crumbCol.href = `./shop.html?category=${encodeURIComponent(product.collectionSlug)}`;
    }
    if (crumbTitle) crumbTitle.textContent = product.name;
    if (badgeEl) badgeEl.textContent = product.badge;
    if (titleEl) titleEl.textContent = product.name;
    if (priceEl) priceEl.textContent = formatINR(product.price);
    if (descEl) descEl.textContent = product.description;
    if (fabricEl) fabricEl.textContent = product.fabric;
    if (careEl) careEl.textContent = product.care;

    if (product.originalPrice && oldPriceEl && discountEl) {
      oldPriceEl.textContent = formatINR(product.originalPrice);
      oldPriceEl.classList.remove("hidden");
      const pct = Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
      discountEl.textContent = `Save ${pct}%`;
      discountEl.classList.remove("hidden");
    }

    const gallery = product.gallery && product.gallery.length ? product.gallery : [product.image, product.hoverImage];
    if (mainImg) {
      mainImg.src = gallery[0];
      mainImg.alt = product.alt;
    }

    if (thumbsEl) {
      thumbsEl.innerHTML = gallery
        .map(
          (src, idx) => `
          <button
            type="button"
            class="morb-pdp-thumb ${idx === 0 ? "is-active" : ""}"
            data-pdp-thumb="${src}"
            aria-label="View image ${idx + 1} of ${escapeHTML(product.name)}"
          >
            <img src="${src}" alt="${escapeHTML(product.name)} view ${idx + 1}" />
          </button>`
        )
        .join("");

      thumbsEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-pdp-thumb]");
        if (!btn || !mainImg) return;
        const nextSrc = btn.getAttribute("data-pdp-thumb");
        if (window.MORBAANI_MOTION && nextSrc) {
          window.MORBAANI_MOTION.crossfadeImage(mainImg, nextSrc);
        } else if (nextSrc) {
          mainImg.src = nextSrc;
        }
        thumbsEl.querySelectorAll(".morb-pdp-thumb").forEach((t) => t.classList.toggle("is-active", t === btn));
      });
    }

    if (colorsEl && colorNameEl) {
      colorNameEl.textContent = selectedColor;
      colorsEl.innerHTML = product.colors
        .map(
          (col) => `
          <button
            type="button"
            class="morb-color-dot w-5 h-5 ${col.name === selectedColor ? "is-selected" : ""}"
            style="background-color: ${col.hex};"
            data-pdp-color="${escapeHTML(col.name)}"
            aria-label="Select colour ${escapeHTML(col.name)}"
          ></button>`
        )
        .join("");

      colorsEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-pdp-color]");
        if (!btn) return;
        selectedColor = btn.getAttribute("data-pdp-color");
        colorNameEl.textContent = selectedColor;
        colorsEl.querySelectorAll("[data-pdp-color]").forEach((b) => b.classList.toggle("is-selected", b === btn));
      });
    }

    if (sizesEl) {
      sizesEl.innerHTML = product.sizes
        .map(
          (sz) => `
          <button
            type="button"
            class="morb-filter-chip ${sz === selectedSize ? "is-active" : ""}"
            data-pdp-size="${sz}"
          >${sz}</button>`
        )
        .join("");

      sizesEl.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-pdp-size]");
        if (!btn) return;
        selectedSize = btn.getAttribute("data-pdp-size");
        sizesEl.querySelectorAll("[data-pdp-size]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    }

    if (qtyMinus && qtyPlus && qtyValueEl) {
      qtyMinus.addEventListener("click", () => {
        qty = Math.max(1, qty - 1);
        qtyValueEl.textContent = String(qty);
      });
      qtyPlus.addEventListener("click", () => {
        qty = Math.min(10, qty + 1);
        qtyValueEl.textContent = String(qty);
      });
    }

    const syncWishBtn = () => {
      if (!wishBtn) return;
      const saved = store.isWishlisted(product.id);
      wishBtn.classList.toggle("is-wishlisted", saved);
      wishBtn.setAttribute("aria-pressed", String(saved));
      const label = wishBtn.querySelector("[data-pdp-wish-label]");
      if (label) label.textContent = saved ? "Saved in Wishlist" : "Add to Wishlist";
    };

    if (wishBtn) {
      syncWishBtn();
      wishBtn.addEventListener("click", () => {
        const saved = store.toggleWishlist(product.id);
        syncWishBtn();
        showToast(saved ? `Saved ${product.name} to Wishlist` : `Removed ${product.name} from Wishlist`);
      });
    }

    if (addBtn) {
      addBtn.addEventListener("click", () => {
        store.addToCart({ id: product.id, size: selectedSize, color: selectedColor, qty });
        showToast(`Added ${qty} \u00D7 ${product.name} (${selectedSize}) to Bag`);
      });
    }

    if (buyBtn) {
      buyBtn.addEventListener("click", () => {
        store.addToCart({ id: product.id, size: selectedSize, color: selectedColor, qty });
        window.location.href = "./cart.html?demoCheckout=1";
      });
    }

    bindModalLifecycle(
      document.getElementById("size-guide-modal"),
      "#size-guide-open",
      document.getElementById("size-guide-close")
    );

    if (relatedGrid) {
      const related = products.filter((p) => p.id !== product.id).slice(0, 4);
      const relSizes = {};
      const relColors = {};
      relatedGrid.innerHTML = related.map((p) => renderProductCardHTML(p, relSizes, relColors)).join("");
      bindProductGridEvents(relatedGrid, relSizes, relColors);
      initIcons();
    }
  }

  function initWishlistPage() {
    const grid = document.getElementById("wishlist-grid");
    const emptyEl = document.getElementById("wishlist-empty");
    const countEl = document.getElementById("wishlist-page-count");
    const store = Store();
    if (!grid || !store) return;

    const products = store.getProducts();

    const renderWishlist = () => {
      const ids = store.getWishlistIds();
      const savedItems = products.filter((p) => ids.includes(p.id));

      if (countEl) {
        countEl.textContent = `${savedItems.length} ${savedItems.length === 1 ? "Saved Piece" : "Saved Pieces"}`;
      }
      if (emptyEl) emptyEl.classList.toggle("hidden", savedItems.length > 0);
      grid.classList.toggle("hidden", savedItems.length === 0);

      grid.innerHTML = savedItems
        .map((item) => {
          const defaultSize = item.sizes.includes("M") ? "M" : item.sizes[0];
          const defaultColor = item.colors[0].name;
          return `
            <article class="morb-product-card" data-wish-card="${item.id}">
              <div class="morb-product-media">
                <a href="./product.html?id=${encodeURIComponent(item.id)}" class="block w-full h-full">
                  <img src="${item.image}" alt="${escapeHTML(item.alt)}" class="morb-product-img morb-product-img--primary" />
                  <img src="${item.hoverImage}" alt="${escapeHTML(item.name)} detail" class="morb-product-img morb-product-img--secondary" />
                </a>
                <span class="morb-product-badge">${escapeHTML(item.badge)}</span>
              </div>
              <div class="morb-product-info">
                <h3 class="morb-product-title">
                  <a href="./product.html?id=${encodeURIComponent(item.id)}" class="no-underline text-inherit hover:text-wine">${escapeHTML(item.name)}</a>
                </h3>
                <div class="morb-product-price-row mb-4">
                  <span class="morb-product-price">${formatINR(item.price)}</span>
                  ${item.originalPrice ? `<span class="morb-product-price-old">${formatINR(item.originalPrice)}</span>` : ""}
                </div>
                <div class="flex flex-col gap-2">
                  <button
                    type="button"
                    class="btn btn--primary btn--sm w-full"
                    data-wish-add-bag="${item.id}"
                    data-default-size="${defaultSize}"
                    data-default-color="${escapeHTML(defaultColor)}"
                  >
                    Add to Bag (${defaultSize})
                  </button>
                  <button
                    type="button"
                    class="btn btn--outline-gold btn--sm w-full"
                    data-wish-remove="${item.id}"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>`;
        })
        .join("");

      initIcons();
    };

    grid.addEventListener("click", (event) => {
      const addBtn = event.target.closest("[data-wish-add-bag]");
      if (addBtn) {
        const id = addBtn.getAttribute("data-wish-add-bag");
        const size = addBtn.getAttribute("data-default-size") || "M";
        const color = addBtn.getAttribute("data-default-color") || "Warm Ivory";
        const item = store.getProductById(id);
        if (!item) return;
        store.addToCart({ id, size, color, qty: 1 });
        showToast(`Added ${item.name} (${size}) to Bag`);
        return;
      }

      const removeBtn = event.target.closest("[data-wish-remove]");
      if (removeBtn) {
        const id = removeBtn.getAttribute("data-wish-remove");
        const item = store.getProductById(id);
        store.removeWishlist(id);
        if (item) showToast(`Removed ${item.name} from Wishlist`);
      }
    });

    store.onChange(renderWishlist);
    renderWishlist();
  }

  function initCartPage() {
    const listEl = document.getElementById("cart-items");
    const layoutEl = document.getElementById("cart-layout");
    const emptyEl = document.getElementById("cart-empty");
    const subtotalEl = document.getElementById("cart-subtotal");
    const deliveryEl = document.getElementById("cart-delivery");
    const totalEl = document.getElementById("cart-total");
    const store = Store();

    if (!listEl || !store) return;

    const renderCart = () => {
      const { rows, subtotal, delivery, total } = store.getCartSummary();

      if (emptyEl) emptyEl.classList.toggle("hidden", rows.length > 0);
      if (layoutEl) layoutEl.classList.toggle("hidden", rows.length === 0);

      listEl.innerHTML = rows
        .map(({ entry, idx, product }) => {
          const lineTotal = product.price * entry.qty;
          return `
            <article class="morb-cart-item" data-cart-index="${idx}">
              <a href="./product.html?id=${encodeURIComponent(product.id)}" class="morb-cart-thumb block">
                <img src="${product.image}" alt="${escapeHTML(product.alt)}" />
              </a>
              <div class="flex flex-col justify-between gap-3">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 class="font-serif text-xl text-ink leading-snug">
                      <a href="./product.html?id=${encodeURIComponent(product.id)}" class="no-underline text-inherit hover:text-wine">${escapeHTML(product.name)}</a>
                    </h2>
                    <p class="text-xs uppercase tracking-editorial text-ink/60 mt-1">
                      Size: <span class="text-ink">${escapeHTML(entry.size)}</span> &middot;
                      Colour: <span class="text-ink">${escapeHTML(entry.color)}</span>
                    </p>
                  </div>
                  <p class="font-medium text-ink">${formatINR(lineTotal)}</p>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div class="morb-qty-control" style="height: 2.35rem;">
                    <button type="button" class="morb-qty-btn" data-cart-dec="${idx}" aria-label="Decrease quantity">&minus;</button>
                    <span class="morb-qty-value">${entry.qty}</span>
                    <button type="button" class="morb-qty-btn" data-cart-inc="${idx}" aria-label="Increase quantity">&plus;</button>
                  </div>

                  <button
                    type="button"
                    class="text-xs uppercase tracking-editorial text-wine bg-transparent border-0 cursor-pointer underline underline-offset-4"
                    data-cart-remove="${idx}"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </article>`;
        })
        .join("");

      if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
      if (deliveryEl) deliveryEl.textContent = delivery === 0 ? "Complimentary (Demo)" : formatINR(delivery);
      if (totalEl) totalEl.textContent = formatINR(total);
    };

    listEl.addEventListener("click", (event) => {
      const decBtn = event.target.closest("[data-cart-dec]");
      if (decBtn) {
        store.updateCartItemQty(Number(decBtn.getAttribute("data-cart-dec")), -1);
        return;
      }

      const incBtn = event.target.closest("[data-cart-inc]");
      if (incBtn) {
        store.updateCartItemQty(Number(incBtn.getAttribute("data-cart-inc")), 1);
        return;
      }

      const remBtn = event.target.closest("[data-cart-remove]");
      if (remBtn) {
        store.removeCartItem(Number(remBtn.getAttribute("data-cart-remove")));
        showToast("Removed item from Bag");
      }
    });

    const modalCtrl = bindModalLifecycle(
      document.getElementById("checkout-demo-modal"),
      "#cart-checkout-btn",
      document.getElementById("checkout-demo-close")
    );

    const params = new URLSearchParams(window.location.search);
    if (params.get("demoCheckout") === "1" && store.getCartSummary().rows.length > 0) {
      modalCtrl.open();
    }

    store.onChange(renderCart);
    renderCart();
  }

  function initContactForm() {
    const form = document.getElementById("contact-form");
    const statusEl = document.getElementById("contact-status");
    if (!form || !statusEl) return;

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = (document.getElementById("contact-name")?.value || "").trim();
      const email = (document.getElementById("contact-email")?.value || "").trim();
      const message = (document.getElementById("contact-message")?.value || "").trim();

      const errName = document.getElementById("err-contact-name");
      const errEmail = document.getElementById("err-contact-email");
      const errMessage = document.getElementById("err-contact-message");

      if (errName) errName.textContent = "";
      if (errEmail) errEmail.textContent = "";
      if (errMessage) errMessage.textContent = "";
      statusEl.className = "hidden";

      let valid = true;
      if (!name) {
        if (errName) errName.textContent = "Please enter your name.";
        valid = false;
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        if (errEmail) errEmail.textContent = "Please enter a valid email address.";
        valid = false;
      }
      if (message.length < 10) {
        if (errMessage) errMessage.textContent = "Please write a brief message (at least 10 characters).";
        valid = false;
      }

      if (!valid) return;

      statusEl.className = "p-5 bg-blush/60 border border-gold/50 text-sm text-ink mt-4";
      statusEl.innerHTML =
        `<p class="font-serif text-xl text-wine mb-1">Thank you, ${escapeHTML(name)}.</p>` +
        `<p>Your inquiry has been submitted in <strong>frontend demo mode</strong>. No real message or email is transmitted.</p>`;
      form.reset();
      showToast("Inquiry submitted (Demo Mode)");
    });
  }

  function initAccountPage() {
    const tabsWrap = document.getElementById("auth-tabs");
    if (!tabsWrap) return;

    const tabs = Array.from(tabsWrap.querySelectorAll("[data-auth-tab]"));
    const loginPanel = document.getElementById("login-panel");
    const signupPanel = document.getElementById("signup-panel");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.getAttribute("data-auth-tab");
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        if (loginPanel) loginPanel.classList.toggle("hidden", mode !== "login");
        if (signupPanel) signupPanel.classList.toggle("hidden", mode !== "signup");
      });
    });

    document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-toggle-password");
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
      });
    });

    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = (document.getElementById("login-email")?.value || "").trim();
        const pass = document.getElementById("login-password")?.value || "";
        const errEmail = document.getElementById("err-login-email");
        const errPass = document.getElementById("err-login-password");
        const status = document.getElementById("login-status");

        if (errEmail) errEmail.textContent = "";
        if (errPass) errPass.textContent = "";
        if (status) status.className = "hidden";

        let ok = true;
        if (!email || !EMAIL_REGEX.test(email)) {
          if (errEmail) errEmail.textContent = "Please enter a valid email address.";
          ok = false;
        }
        if (pass.length < 6) {
          if (errPass) errPass.textContent = "Password must be at least 6 characters.";
          ok = false;
        }
        if (!ok) return;

        if (status) {
          status.className = "p-4 bg-ivory border border-gold/60 text-sm text-ink mt-4";
          status.innerHTML =
            `<p class="font-serif text-lg text-wine">Welcome back (Frontend Demo)</p>` +
            `<p class="text-xs text-ink/75 mt-1">Signed in as <strong>${escapeHTML(email)}</strong>. No real authentication is performed.</p>`;
        }
        showToast("Signed in (Demo Mode)");
      });
    }

    if (signupForm) {
      signupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = (document.getElementById("signup-name")?.value || "").trim();
        const email = (document.getElementById("signup-email")?.value || "").trim();
        const pass = document.getElementById("signup-password")?.value || "";
        const confirm = document.getElementById("signup-confirm")?.value || "";

        const errName = document.getElementById("err-signup-name");
        const errEmail = document.getElementById("err-signup-email");
        const errPass = document.getElementById("err-signup-password");
        const errConfirm = document.getElementById("err-signup-confirm");
        const status = document.getElementById("signup-status");

        [errName, errEmail, errPass, errConfirm].forEach((el) => {
          if (el) el.textContent = "";
        });
        if (status) status.className = "hidden";

        let ok = true;
        if (name.length < 2) {
          if (errName) errName.textContent = "Please enter your full name.";
          ok = false;
        }
        if (!email || !EMAIL_REGEX.test(email)) {
          if (errEmail) errEmail.textContent = "Please enter a valid email address.";
          ok = false;
        }
        if (pass.length < 8) {
          if (errPass) errPass.textContent = "Use at least 8 characters.";
          ok = false;
        }
        if (confirm !== pass) {
          if (errConfirm) errConfirm.textContent = "Passwords do not match.";
          ok = false;
        }
        if (!ok) return;

        if (status) {
          status.className = "p-4 bg-ivory border border-gold/60 text-sm text-ink mt-4";
          status.innerHTML =
            `<p class="font-serif text-lg text-wine">Account Preview Created</p>` +
            `<p class="text-xs text-ink/75 mt-1">Welcome, <strong>${escapeHTML(name)}</strong>. This registration is a frontend demo with no backend storage.</p>`;
        }
        signupForm.reset();
        showToast("Account created (Demo Mode)");
      });
    }
  }

  function initSwatchCopy() {
    const swatches = document.querySelectorAll(SELECTORS.swatches);
    if (!swatches.length) return;

    swatches.forEach((swatch) => {
      const handleCopy = async () => {
        const hex = swatch.getAttribute("data-copy-hex");
        const label = swatch.getAttribute("data-colour-name") || hex;
        if (!hex) return;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(hex);
          }
          showToast(`Copied ${label} (${hex})`);
        } catch {
          showToast(`${label} \u2014 ${hex}`);
        }
      };

      swatch.addEventListener("click", handleCopy);
      swatch.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleCopy();
        }
      });
    });
  }

  function initScrollSpy() {
    const navLinks = Array.from(document.querySelectorAll(SELECTORS.navLinks));
    const sections = Array.from(document.querySelectorAll(SELECTORS.sections));
    if (!navLinks.length || !sections.length) return;

    const setActive = (id) => {
      navLinks.forEach((link) => {
        link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0.05 }
    );

    sections.forEach((section) => observer.observe(section));
  }

  function initRevealAnimations() {
    const items = document.querySelectorAll(SELECTORS.revealItems);
    if (!items.length) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );

    items.forEach((el) => observer.observe(el));
  }

  function init() {
    document.documentElement.classList.add("js-ready");

    const store = Store();
    if (store) {
      store.onChange(updateNavCounts);
    }

    updateNavCounts();
    initIcons();
    initStickyNavbar();
    initDropdowns();
    initSearchPanel();
    initMobileDrawer();
    initCartDrawer();
    initQuickViewModal();
    initNavActionFeedback();
    const motionHandledScroll = window.MORBAANI_MOTION ? window.MORBAANI_MOTION.init() : false;
    initHeroAnimations();
    initNewArrivals();
    initTestimonialSlider();
    initNewsletterForm();
    initShopPage();
    initProductPage();
    initWishlistPage();
    initCartPage();
    initContactForm();
    initAccountPage();
    initSwatchCopy();
    initScrollSpy();
    initUnifiedUserNav();
    initDynamicCategories();
    if (!motionHandledScroll) {
      initRevealAnimations();
    }
  }

  async function initDynamicCategories() {
    try {
      const res = await fetch("/api/categories");
      if (!res.ok) return;
      const categories = await res.json();
      if (!Array.isArray(categories)) return;

      // 1. Update #collections grid on index.html
      const collectionsGrid = document.querySelector("#collections .morb-collections-grid");
      if (collectionsGrid) {
        if (categories.length === 0) {
          collectionsGrid.innerHTML = `<p class="text-sm text-ink/60 py-8">No collections added yet. Add collections from the Admin Panel.</p>`;
          return;
        }
        const leftItems = [];
        const rightItems = [];
        categories.forEach((cat, idx) => {
          if (idx % 2 === 0) leftItems.push({ cat, num: idx + 1 });
          else rightItems.push({ cat, num: idx + 1 });
        });

        const renderCard = ({ cat, num }, idxInCol, isRightCol) => {
          const indexStr = String(num).padStart(2, "0");
          const mediaClass =
            (!isRightCol && idxInCol % 2 === 0) || (isRightCol && idxInCol % 2 === 1)
              ? "morb-collection-media--tall"
              : "morb-collection-media--wide";
          return `
            <a href="./shop.html?category=${encodeURIComponent(cat.slug)}" class="morb-collection-card">
              <figure class="morb-collection-media ${mediaClass}">
                <img src="${cat.image}" alt="${cat.name}" />
              </figure>
              <div class="morb-collection-body">
                <div class="morb-collection-meta">
                  <span class="morb-collection-index">${indexStr}</span>
                  <span class="morb-collection-tag">${cat.tag || "Collection"}</span>
                </div>
                <h3 class="morb-collection-title">${cat.name}</h3>
                <p class="morb-collection-desc">${cat.description || ""}</p>
                <span class="morb-collection-cta">
                  <span>Explore Collection</span>
                  <span class="morb-collection-cta__arrow" aria-hidden="true">&rarr;</span>
                </span>
              </div>
            </a>
          `;
        };

        collectionsGrid.innerHTML = `
          <div class="morb-collections-col">
            ${leftItems.map((item, i) => renderCard(item, i, false)).join("")}
          </div>
          <div class="morb-collections-col morb-collections-col--staggered">
            ${rightItems.map((item, i) => renderCard(item, i, true)).join("")}
          </div>
        `;
      }

      // 2. Append any new categories to shop.html filter radios
      ["filter-cat-desktop", "filter-cat-mobile"].forEach((radioName) => {
        const firstInput = document.querySelector(`input[name="${radioName}"]`);
        const container = firstInput ? firstInput.closest("div") : null;
        if (!container) return;

        categories.forEach((cat) => {
          const exists = container.querySelector(`input[value="${cat.slug}"]`);
          if (!exists) {
            const label = document.createElement("label");
            label.className = "morb-filter-radio";
            label.innerHTML = `<input type="radio" name="${radioName}" value="${cat.slug}" /> <span>${cat.name}</span>`;
            container.appendChild(label);
          }
        });
      });
    } catch {
      // Keep static fallback if offline
    }
  }

  function initUnifiedUserNav() {
    const navbar = document.getElementById("site-navbar");
    if (!navbar) return;

    const MENU_ITEMS = [
      {
        key: "home",
        label: "Home",
        mobileLabel: "Home",
        href: "./index.html",
        icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/></svg>'
      },
      {
        key: "category",
        label: "Category",
        mobileLabel: "Category",
        href: "./shop.html",
        icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>'
      },
      {
        key: "orders",
        label: "My Order",
        mobileLabel: "My Order",
        href: "./account.html#orders",
        icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>'
      },
      {
        key: "contact",
        label: "Contact",
        mobileLabel: "Contact",
        href: "./contact.html",
        icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
      },
      {
        key: "account",
        label: "Account / My Profile",
        mobileLabel: "Account",
        href: "./account.html",
        icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>'
      }
    ];

    function getActiveKey() {
      const path = (window.location.pathname || "").toLowerCase();
      const hash = (window.location.hash || "").toLowerCase();
      if (path.endsWith("shop.html") || path.endsWith("product.html")) return "category";
      if (path.endsWith("contact.html")) return "contact";
      if (path.endsWith("account.html")) {
        return hash === "#orders" ? "orders" : "account";
      }
      if (path.endsWith("cart.html")) return "orders";
      if (path.endsWith("index.html") || path.endsWith("/") || path === "") return "home";
      return "";
    }

    function updateActiveLinks() {
      const activeKey = getActiveKey();
      document.querySelectorAll("[data-unified-nav-key]").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-unified-nav-key") === activeKey);
      });
    }

    // 1. Desktop single-line menu bar inline with left-aligned logo (excludes Account/My Profile)
    const navbarInner = navbar.querySelector(".morb-navbar__inner");
    const desktopMenuItems = MENU_ITEMS.filter((item) => item.key !== "account");

    if (navbarInner && !navbarInner.querySelector(".morb-subnav")) {
      const subnav = document.createElement("nav");
      subnav.className = "morb-subnav";
      subnav.setAttribute("aria-label", "Primary Menu");

      const inner = document.createElement("div");
      inner.className = "morb-subnav__inner";
      inner.innerHTML = desktopMenuItems
        .map(
          (item) =>
            `<a href="${item.href}" class="morb-subnav__link" data-unified-nav-key="${item.key}">${item.label}</a>`
        )
        .join("");

      subnav.appendChild(inner);
      const rightActions = navbarInner.querySelector(".morb-navbar__right");
      if (rightActions) {
        navbarInner.insertBefore(subnav, rightActions);
      } else {
        navbarInner.appendChild(subnav);
      }
    }

    // 2. Mobile Flipkart-style fixed bottom navigation bar
    if (!document.querySelector(".morb-mobile-bottom-nav")) {
      const bottomNav = document.createElement("nav");
      bottomNav.className = "morb-mobile-bottom-nav";
      bottomNav.setAttribute("aria-label", "Mobile Bottom Navigation");
      bottomNav.innerHTML = MENU_ITEMS.map(
        (item) =>
          `<a href="${item.href}" class="morb-mobile-bottom-nav__item" data-unified-nav-key="${item.key}">${item.icon}<span>${item.mobileLabel}</span></a>`
      ).join("");

      document.body.appendChild(bottomNav);
    }

    updateActiveLinks();
    window.addEventListener("hashchange", updateActiveLinks);

    // 3. Smoothly minimize header & menu bar on scroll (stays visible, no flicker)
    let ticking = false;

    function handleNavScroll() {
      const currentY = window.scrollY || 0;
      if (currentY > 60) {
        navbar.classList.add("is-minimized");
      } else if (currentY < 25) {
        navbar.classList.remove("is-minimized");
      }
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(handleNavScroll);
          ticking = true;
        }
      },
      { passive: true }
    );
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", MORBAANI.init);
