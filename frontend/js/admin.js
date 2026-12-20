"use strict";

(() => {
  const TOKEN_KEY = "morbaani_admin_token";
  const EMAIL_KEY = "morbaani_admin_email";

  const loginGate = document.getElementById("login-gate");
  const dashboard = document.getElementById("admin-dashboard");
  const loginForm = document.getElementById("admin-login-form");
  const loginError = document.getElementById("login-error");
  const logoutBtn = document.getElementById("logout-btn");
  const adminEmailBadge = document.getElementById("admin-email-badge");

  const productForm = document.getElementById("product-form");
  const formTitle = document.getElementById("form-title");
  const resetFormBtn = document.getElementById("reset-form-btn");
  const formStatus = document.getElementById("form-status");
  const productsTableBody = document.getElementById("products-table-body");
  const ordersTableBody = document.getElementById("orders-table-body");

  let allProducts = [];

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setAuth(token, email) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EMAIL_KEY, email);
  }

  function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
  }

  async function apiFetch(url, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    const token = getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 404 && url.startsWith("/api/")) {
        throw new Error("Backend API not found (404). Please run 'npm start' and open http://localhost:5000/admin.html");
      }
      if (res.status === 401 || res.status === 403) {
        clearAuth();
        showLogin();
      }
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  function showLogin() {
    loginGate.classList.remove("hidden");
    dashboard.classList.add("hidden");
  }

  function showDashboard(email) {
    loginGate.classList.add("hidden");
    dashboard.classList.remove("hidden");
    if (adminEmailBadge) adminEmailBadge.textContent = email || "";
    loadDashboardData();
  }

  async function verifySession() {
    const token = getToken();
    if (!token) {
      showLogin();
      return;
    }
    try {
      const me = await apiFetch("/api/admin/me");
      showDashboard(me.email);
    } catch {
      showLogin();
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.classList.add("hidden");
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      const data = await apiFetch("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setAuth(data.token, data.email);
      showDashboard(data.email);
    } catch (err) {
      loginError.textContent = err.message;
      loginError.classList.remove("hidden");
    }
  });

  logoutBtn.addEventListener("click", () => {
    clearAuth();
    showLogin();
  });

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("border-[#78364A]", "text-[#78364A]");
        b.classList.add("border-transparent", "text-[#6E645F]");
      });
      btn.classList.add("border-[#78364A]", "text-[#78364A]");
      btn.classList.remove("border-transparent", "text-[#6E645F]");

      document.getElementById("tab-products").classList.toggle("hidden", target !== "products");
      document.getElementById("tab-orders").classList.toggle("hidden", target !== "orders");
    });
  });

  async function loadDashboardData() {
    await Promise.all([loadStats(), loadProducts(), loadOrders()]);
  }

  async function loadStats() {
    try {
      const stats = await apiFetch("/api/admin/stats");
      document.getElementById("stat-products").textContent = stats.totalProducts;
      document.getElementById("stat-sales").textContent = `₹${Number(stats.totalSales || 0).toLocaleString("en-IN")}`;
      document.getElementById("stat-orders").textContent = stats.totalOrders;
      document.getElementById("stat-low-stock").textContent = stats.lowStockCount;

      const banner = document.getElementById("low-stock-banner");
      const list = document.getElementById("low-stock-list");
      const card = document.getElementById("stat-low-stock-card");

      if (stats.lowStockCount > 0) {
        banner.classList.remove("hidden");
        card.classList.add("border-red-400", "bg-red-50/40");
        list.textContent = stats.lowStockProducts
          .map((p) => `${p.name} (${p.stock} left)`)
          .join(" • ");
      } else {
        banner.classList.add("hidden");
        card.classList.remove("border-red-400", "bg-red-50/40");
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadProducts() {
    try {
      allProducts = await apiFetch("/api/products");
      renderProductsTable();
    } catch (err) {
      console.error(err);
    }
  }

  function renderProductsTable() {
    if (!allProducts.length) {
      productsTableBody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-[#6E645F]">No products yet. Add your first product above.</td></tr>`;
      return;
    }

    productsTableBody.innerHTML = allProducts
      .map((p) => {
        const threshold = Number(p.lowStockThreshold ?? 5);
        const stock = Number(p.stock ?? 0);
        const isLow = stock <= threshold;
        const isOut = stock <= 0;

        const statusBadge = isOut
          ? `<span class="inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-red-600 text-white">Out of Stock</span>`
          : isLow
          ? `<span class="inline-block px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-red-100 text-red-700 border border-red-300">Low Stock (${stock})</span>`
          : `<span class="inline-block px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">In Stock</span>`;

        return `
          <tr class="${isLow ? "low-stock-row" : "hover:bg-[#FAF6F0]/50"} transition">
            <td class="py-3 px-4">
              <div class="flex items-center gap-3">
                <img src="${p.image}" alt="${p.name}" class="w-12 h-14 object-cover border border-[#E8DFD5] bg-[#FAF6F0]" />
                <div>
                  <p class="font-medium text-[#2B2523]">${p.name}</p>
                  <p class="text-xs text-[#6E645F]">${p.collectionName || "Morbaani"}</p>
                </div>
              </div>
            </td>
            <td class="py-3 px-4 text-xs uppercase tracking-wider text-[#6E645F]">${(p.category || []).join(", ")}</td>
            <td class="py-3 px-4 font-medium">₹${Number(p.price).toLocaleString("en-IN")}</td>
            <td class="py-3 px-4 font-bold ${isLow ? "text-red-600" : "text-[#2B2523]"}">${stock}</td>
            <td class="py-3 px-4">${statusBadge}</td>
            <td class="py-3 px-4 text-right space-x-2 whitespace-nowrap">
              <button onclick="editProduct('${p.id}')" class="text-xs uppercase tracking-wider text-[#78364A] hover:underline font-medium">Edit</button>
              <button onclick="deleteProduct('${p.id}')" class="text-xs uppercase tracking-wider text-red-600 hover:underline font-medium">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  window.editProduct = (id) => {
    const p = allProducts.find((item) => item.id === id);
    if (!p) return;
    document.getElementById("prod-edit-id").value = p.id;
    document.getElementById("prod-name").value = p.name || "";
    document.getElementById("prod-price").value = p.price || 0;
    document.getElementById("prod-original-price").value = p.originalPrice || "";
    document.getElementById("prod-image").value = p.image || "";
    document.getElementById("prod-hover-image").value = p.hoverImage || "";
    document.getElementById("prod-stock").value = p.stock ?? 15;
    document.getElementById("prod-threshold").value = p.lowStockThreshold ?? 5;
    document.getElementById("prod-category").value = (p.category && p.category[0]) || "new-arrivals";
    document.getElementById("prod-collection").value = p.collectionName || "Festive Muse";
    document.getElementById("prod-badge").value = p.badge || "";
    document.getElementById("prod-sizes").value = (p.sizes || ["XS", "S", "M", "L", "XL"]).join(", ");
    document.getElementById("prod-description").value = p.description || "";

    formTitle.textContent = `Edit Product: ${p.name}`;
    resetFormBtn.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.deleteProduct = async (id) => {
    if (!confirm("Delete this product from MongoDB?")) return;
    try {
      await apiFetch(`/api/products/${id}`, { method: "DELETE" });
      await loadDashboardData();
    } catch (err) {
      alert(err.message);
    }
  };

  function resetProductForm() {
    productForm.reset();
    document.getElementById("prod-edit-id").value = "";
    document.getElementById("prod-stock").value = 15;
    document.getElementById("prod-threshold").value = 5;
    document.getElementById("prod-sizes").value = "XS, S, M, L, XL";
    formTitle.textContent = "Add New Product";
    resetFormBtn.classList.add("hidden");
  }

  resetFormBtn.addEventListener("click", resetProductForm);

  productForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formStatus.textContent = "Saving...";

    const editId = document.getElementById("prod-edit-id").value;
    const payload = {
      name: document.getElementById("prod-name").value.trim(),
      price: Number(document.getElementById("prod-price").value),
      originalPrice: document.getElementById("prod-original-price").value
        ? Number(document.getElementById("prod-original-price").value)
        : null,
      image: document.getElementById("prod-image").value.trim(),
      hoverImage: document.getElementById("prod-hover-image").value.trim(),
      stock: Number(document.getElementById("prod-stock").value),
      lowStockThreshold: Number(document.getElementById("prod-threshold").value),
      category: [document.getElementById("prod-category").value],
      collectionName: document.getElementById("prod-collection").value.trim() || "Festive Muse",
      badge: document.getElementById("prod-badge").value.trim(),
      sizes: document
        .getElementById("prod-sizes")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      description: document.getElementById("prod-description").value.trim(),
    };

    try {
      if (editId) {
        await apiFetch(`/api/products/${editId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        formStatus.textContent = "Product updated!";
      } else {
        await apiFetch("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        formStatus.textContent = "Product added!";
      }
      resetProductForm();
      await loadDashboardData();
      setTimeout(() => (formStatus.textContent = ""), 2500);
    } catch (err) {
      formStatus.textContent = `Error: ${err.message}`;
    }
  });

  async function loadOrders() {
    try {
      const orders = await apiFetch("/api/orders");
      if (!orders.length) {
        ordersTableBody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-[#6E645F]">No orders placed yet.</td></tr>`;
        return;
      }

      ordersTableBody.innerHTML = orders
        .map((o) => {
          const itemsSummary = (o.items || [])
            .map((i) => `${i.name} (${i.size}) × ${i.quantity}`)
            .join("<br/>");
          const dateStr = new Date(o.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });

          return `
            <tr class="hover:bg-[#FAF6F0]/50">
              <td class="py-3 px-4 font-semibold text-[#78364A]">${o.orderNumber}</td>
              <td class="py-3 px-4">
                <p class="font-medium">${o.customerName}</p>
                <p class="text-xs text-[#6E645F]">${o.customerEmail}</p>
              </td>
              <td class="py-3 px-4 text-xs text-[#4A423F]">${itemsSummary}</td>
              <td class="py-3 px-4 font-semibold">₹${Number(o.total).toLocaleString("en-IN")}</td>
              <td class="py-3 px-4">
                <select onchange="updateOrderStatus('${o._id}', this.value)" class="px-2 py-1 border border-[#D8CEC3] text-xs bg-white">
                  ${["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"]
                    .map((st) => `<option value="${st}" ${o.status === st ? "selected" : ""}>${st}</option>`)
                    .join("")}
                </select>
              </td>
              <td class="py-3 px-4 text-xs text-[#6E645F]">${dateStr}</td>
            </tr>
          `;
        })
        .join("");
    } catch (err) {
      console.error(err);
    }
  }

  window.updateOrderStatus = async (orderId, status) => {
    try {
      await apiFetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadStats();
    } catch (err) {
      alert(err.message);
    }
  };

  verifySession();
})();
