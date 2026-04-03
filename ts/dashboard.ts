// ============================================================
//  dashboard.ts — Dashboard Logic
// ============================================================

import { API_BASE, showToast } from "./main.js";
import { requireAuth, getSession, clearSession } from "./auth.js";

// ── Types ────────────────────────────────────────────────────
interface Product {
  id: number;
  name: string;
  stock: number;
  category: string;
  status: string;
  price: number;
}

interface Shipment {
  id: number;
  tracking: string;
  origin: string;
  destination: string;
  status: string;
  eta: string;
  items: number;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  password?: string;
}

// ── Icon Map ─────────────────────────────────────────────────
const categoryIcons: Record<string, string> = {
  Electronics: "💻",
  Furniture: "🪑",
  Accessories: "🖱️",
  Clothing: "👕",
  Food: "📦",
};

// ── Fetch Helpers ─────────────────────────────────────────────
async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(`${API_BASE}/products`);
  if (!res.ok) throw new Error("Failed to fetch products.");
  return res.json();
}

async function fetchShipments(): Promise<Shipment[]> {
  const res = await fetch(`${API_BASE}/shipments`);
  if (!res.ok) throw new Error("Failed to fetch shipments.");
  return res.json();
}

async function fetchUsers(): Promise<User[]> {
  const res = await fetch(`${API_BASE}/users`);
  if (!res.ok) throw new Error("Failed to fetch users.");
  return res.json();
}

async function saveProduct(product: Omit<Product, "id">): Promise<Product> {
  const res = await fetch(`${API_BASE}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(product),
  });
  if (!res.ok) throw new Error("Failed to add product.");
  return res.json();
}

async function updateProduct(id: number, data: Partial<Product>): Promise<Product> {
  const res = await fetch(`${API_BASE}/products/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update product.");
  return res.json();
}

async function deleteProduct(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/products/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete product.");
}

// ── Render KPI Cards ──────────────────────────────────────────
function renderKPIs(products: Product[], shipments: Shipment[]): void {
  const totalProducts = products.length;
  const totalStock = products.reduce((a, p) => a + p.stock, 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;
  const activeShipments = shipments.filter((s) => s.status === "In Transit").length;

  const el = document.getElementById("kpi-grid");
  if (!el) return;
  el.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Products</div>
      <div class="kpi-value">${totalProducts}</div>
      <div class="kpi-change up">↑ Inventory Items</div>
      <div class="kpi-icon">📦</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Total Stock</div>
      <div class="kpi-value">${totalStock.toLocaleString()}</div>
      <div class="kpi-change up">↑ Units on hand</div>
      <div class="kpi-icon">📊</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Low / Out of Stock</div>
      <div class="kpi-value">${lowStock + outOfStock}</div>
      <div class="kpi-change ${outOfStock > 0 ? "down" : "up"}">
        ${outOfStock > 0 ? "↓" : "✓"} ${outOfStock} out of stock
      </div>
      <div class="kpi-icon">⚠️</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Active Shipments</div>
      <div class="kpi-value">${activeShipments}</div>
      <div class="kpi-change up">↑ In transit</div>
      <div class="kpi-icon">🚢</div>
    </div>
  `;
}

// ── Render Products ───────────────────────────────────────────
let allProducts: Product[] = [];

function getStockBadge(product: Product): string {
  if (product.stock === 0) return `<span class="badge badge-red">Out of Stock</span>`;
  if (product.stock <= 5) return `<span class="badge badge-yellow">Low Stock</span>`;
  return `<span class="badge badge-green">In Stock</span>`;
}

function renderProducts(products: Product[]): void {
  const grid = document.getElementById("products-grid");
  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--slate-400)">
      <div style="font-size:3rem;margin-bottom:16px">📭</div>
      <p>No products found.</p>
    </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => `
    <div class="product-card" data-id="${p.id}">
      <div class="product-card-top">
        <div class="product-icon">${categoryIcons[p.category] || "📦"}</div>
        ${getStockBadge(p)}
      </div>
      <div class="product-name">${p.name}</div>
      <div class="product-category">${p.category}</div>
      <div class="product-stock-row">
        <div>
          <div class="product-stock-num">${p.stock}</div>
          <div class="product-stock-label">units in stock</div>
        </div>
        <div class="product-price">$${p.price.toLocaleString()}</div>
      </div>
      <div class="product-actions">
        ${getSession()?.role !== 'viewer' ? `
        <button class="btn btn-ghost btn-sm" onclick="openEditModal(${p.id})">✏️ Edit</button>
        <button class="btn btn-danger btn-sm" onclick="confirmDelete(${p.id})">🗑️</button>
        ` : ''}
      </div>
    </div>
  `).join("");
}

function renderProductsSkeleton(): void {
  const grid = document.getElementById("products-grid");
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 6 }).map(() => `
    <div class="product-card">
      <div class="skeleton" style="width:48px;height:48px;border-radius:8px;margin-bottom:16px"></div>
      <div class="skeleton" style="width:70%;height:18px;margin-bottom:8px"></div>
      <div class="skeleton" style="width:45%;height:14px;margin-bottom:20px"></div>
      <div class="skeleton" style="width:100%;height:2px;margin-bottom:16px"></div>
      <div class="skeleton" style="width:40%;height:32px"></div>
    </div>
  `).join("");
}

// ── Render Shipments ──────────────────────────────────────────
let allShipments: Shipment[] = [];
let allUsers: User[] = [];

function getShipmentBadge(status: string): string {
  if (status === "Delivered") return `<span class="badge badge-green">${status}</span>`;
  if (status === "In Transit") return `<span class="badge badge-blue">${status}</span>`;
  return `<span class="badge badge-yellow">${status}</span>`;
}

function renderShipments(shipments: Shipment[]): void {
  const tbody = document.getElementById("shipments-tbody");
  if (!tbody) return;

  tbody.innerHTML = shipments.map((s) => `
    <tr>
      <td><span class="tracking-code">${s.tracking}</span></td>
      <td>${s.origin}</td>
      <td>${s.destination}</td>
      <td>${getShipmentBadge(s.status)}</td>
      <td style="font-family:var(--font-mono);font-size:0.82rem">${s.eta}</td>
      <td style="font-family:var(--font-mono)">${s.items} items</td>
    </tr>
  `).join("");
}

// ── Render Users ──────────────────────────────────────────────
function getRoleBadge(role: string): string {
  if (role === "admin") return `<span class="badge badge-red">Admin</span>`;
  if (role === "manager") return `<span class="badge badge-blue">Manager</span>`;
  return `<span class="badge badge-green">Viewer</span>`;
}

function renderUsers(users: User[]): void {
  const tbody = document.getElementById("users-tbody");
  const countEl = document.getElementById("users-count");
  if (!tbody) return;

  if (countEl) countEl.textContent = `${users.length} registered users`;

  tbody.innerHTML = users.map((u) => `
    <tr>
      <td style="font-weight:600">${u.name}</td>
      <td style="font-family:var(--font-mono);font-size:0.85rem">${u.email}</td>
      <td>${getRoleBadge(u.role)}</td>
      <td style="font-size:0.85rem;color:var(--slate-400)">—</td>
      <td>
        <button class="btn btn-ghost btn-sm" style="font-size:0.8rem;padding:6px 12px" 
                onclick="showToast('User management coming soon!', 'info')">
          Manage
        </button>
      </td>
    </tr>
  `).join("");
}

// ── Modals ────────────────────────────────────────────────────
function openModal(id: string): void {
  const overlay = document.getElementById(id);
  if (overlay) overlay.classList.add("open");
}

function closeModal(id: string): void {
  const overlay = document.getElementById(id);
  if (overlay) overlay.classList.remove("open");
}

// Add Product
async function handleAddProduct(e: Event): Promise<void> {
  e.preventDefault();
  const name = (document.getElementById("add-name") as HTMLInputElement).value.trim();
  const stock = parseInt((document.getElementById("add-stock") as HTMLInputElement).value);
  const category = (document.getElementById("add-category") as HTMLSelectElement).value;
  const price = parseFloat((document.getElementById("add-price") as HTMLInputElement).value);
  const btn = document.getElementById("add-product-btn") as HTMLButtonElement;

  if (!name || isNaN(stock) || !category || isNaN(price)) {
    showToast("Please fill in all fields.", "error");
    return;
  }

  const status = stock === 0 ? "Out of Stock" : stock <= 5 ? "Low Stock" : "In Stock";

  btn.disabled = true;
  btn.innerHTML = "⏳ Adding...";

  try {
    const newProduct = await saveProduct({ name, stock, category, price, status });
    allProducts.push(newProduct);
    renderProducts(allProducts);
    renderKPIs(allProducts, []);
    closeModal("add-product-modal");
    showToast(`"${name}" added to inventory.`, "success");
    (document.getElementById("add-product-form") as HTMLFormElement).reset();
  } catch (err) {
    showToast("Failed to add product. Check server.", "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = "Add Product";
  }
}

// Edit Product
function openEditModal(id: number): void {
  const product = allProducts.find((p) => p.id === id);
  if (!product) return;

  (document.getElementById("edit-id") as HTMLInputElement).value = String(id);
  (document.getElementById("edit-name") as HTMLInputElement).value = product.name;
  (document.getElementById("edit-stock") as HTMLInputElement).value = String(product.stock);
  (document.getElementById("edit-category") as HTMLSelectElement).value = product.category;
  (document.getElementById("edit-price") as HTMLInputElement).value = String(product.price);
  openModal("edit-product-modal");
}

async function handleEditProduct(e: Event): Promise<void> {
  e.preventDefault();
  const id = parseInt((document.getElementById("edit-id") as HTMLInputElement).value);
  const name = (document.getElementById("edit-name") as HTMLInputElement).value.trim();
  const stock = parseInt((document.getElementById("edit-stock") as HTMLInputElement).value);
  const category = (document.getElementById("edit-category") as HTMLSelectElement).value;
  const price = parseFloat((document.getElementById("edit-price") as HTMLInputElement).value);
  const btn = document.getElementById("edit-product-btn") as HTMLButtonElement;
  const status = stock === 0 ? "Out of Stock" : stock <= 5 ? "Low Stock" : "In Stock";

  btn.disabled = true;
  btn.innerHTML = "⏳ Saving...";

  try {
    const updated = await updateProduct(id, { name, stock, category, price, status });
    const idx = allProducts.findIndex((p) => p.id === id);
    if (idx !== -1) allProducts[idx] = updated;
    renderProducts(allProducts);
    renderKPIs(allProducts, []);
    closeModal("edit-product-modal");
    showToast(`"${name}" updated successfully.`, "success");
  } catch (err) {
    showToast("Failed to update product.", "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = "Save Changes";
  }
}

// Delete Product
let pendingDeleteId: number | null = null;

function confirmDelete(id: number): void {
  pendingDeleteId = id;
  const product = allProducts.find((p) => p.id === id);
  const el = document.getElementById("delete-product-name");
  if (el && product) el.textContent = product.name;
  openModal("delete-modal");
}

async function handleDeleteConfirm(): Promise<void> {
  if (pendingDeleteId === null) return;
  const btn = document.getElementById("confirm-delete-btn") as HTMLButtonElement;
  btn.disabled = true;
  btn.innerHTML = "⏳ Deleting...";

  try {
    await deleteProduct(pendingDeleteId);
    allProducts = allProducts.filter((p) => p.id !== pendingDeleteId);
    renderProducts(allProducts);
    renderKPIs(allProducts, []);
    closeModal("delete-modal");
    showToast("Product removed from inventory.", "info");
    pendingDeleteId = null;
  } catch (err) {
    showToast("Failed to delete product.", "error");
  } finally {
    btn.disabled = false;
    btn.innerHTML = "Delete";
  }
}

// ── Search & Filter ───────────────────────────────────────────
function initSearch(): void {
  const searchInput = document.getElementById("product-search") as HTMLInputElement;
  const filterSelect = document.getElementById("category-filter") as HTMLSelectElement;
  if (!searchInput && !filterSelect) return;

  function applyFilters(): void {
    const query = searchInput?.value.toLowerCase() || "";
    const category = filterSelect?.value || "all";
    const filtered = allProducts.filter((p) => {
      const matchQuery = p.name.toLowerCase().includes(query) || p.category.toLowerCase().includes(query);
      const matchCategory = category === "all" || p.category === category;
      return matchQuery && matchCategory;
    });
    renderProducts(filtered);
  }

  searchInput?.addEventListener("input", applyFilters);
  filterSelect?.addEventListener("change", applyFilters);
}

// ── Sidebar Nav ───────────────────────────────────────────────
function initSidebarNav(): void {
  const links = document.querySelectorAll<HTMLElement>(".sidebar-link[data-panel]");
  links.forEach((link) => {
    link.addEventListener("click", () => {
      links.forEach((l) => l.classList.remove("active"));
      link.classList.add("active");

      const panelId = link.dataset.panel || "";
      document.querySelectorAll<HTMLElement>(".dashboard-panel").forEach((p) => p.classList.remove("active"));
      document.getElementById(panelId)?.classList.add("active");

      // Update header
      const headerTitle = document.getElementById("header-title");
      const headerBreadcrumb = document.getElementById("header-breadcrumb");
      if (headerTitle) headerTitle.textContent = link.dataset.title || "";
      if (headerBreadcrumb) headerBreadcrumb.textContent = `Dashboard / ${link.dataset.title || ""}`;

      // Close mobile sidebar
      document.querySelector(".sidebar")?.classList.remove("open");
    });
  });
}

// ── Mobile Sidebar Toggle ─────────────────────────────────────
function initMobileSidebar(): void {
  const toggle = document.querySelector(".sidebar-mobile-toggle");
  const sidebar = document.querySelector(".sidebar");
  if (!toggle || !sidebar) return;
  toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
}

// ── Logout ────────────────────────────────────────────────────
function initLogout(): void {
  document.querySelectorAll(".logout-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearSession();
      showToast("Logged out successfully.", "info");
      setTimeout(() => (window.location.href = "login.html"), 800);
    });
  });
}

// ── Settings ──────────────────────────────────────────────────
function initSettings(): void {
  const user = getSession();
  if (!user) return;

  // Populate current settings
  const nameInput = document.getElementById("settings-name") as HTMLInputElement;
  const emailInput = document.getElementById("settings-email") as HTMLInputElement;
  
  if (nameInput) nameInput.value = user.name;
  if (emailInput) emailInput.value = user.email;

  // Load preferences from localStorage
  const prefs = JSON.parse(localStorage.getItem("userPreferences") || "{}");
  const emailNotifCheck = document.getElementById("pref-email-notif") as HTMLInputElement;
  const lowStockCheck = document.getElementById("pref-low-stock") as HTMLInputElement;
  const shipmentCheck = document.getElementById("pref-shipment-updates") as HTMLInputElement;

  if (emailNotifCheck) emailNotifCheck.checked = prefs.emailNotifications !== false;
  if (lowStockCheck) lowStockCheck.checked = prefs.lowStockAlerts !== false;
  if (shipmentCheck) shipmentCheck.checked = prefs.shipmentUpdates === true;

  // Save settings button
  const saveBtn = document.getElementById("save-settings-btn");
  if (saveBtn) {
    saveBtn.addEventListener("click", () => {
      const newName = nameInput?.value.trim();
      if (!newName) {
        showToast("Please enter a valid name.", "error");
        return;
      }

      // Update user session
      user.name = newName;
      localStorage.setItem("userSession", JSON.stringify(user));

      // Save preferences
      const newPrefs = {
        emailNotifications: emailNotifCheck?.checked !== false,
        lowStockAlerts: lowStockCheck?.checked !== false,
        shipmentUpdates: shipmentCheck?.checked === true
      };
      localStorage.setItem("userPreferences", JSON.stringify(newPrefs));

      // Update UI
      const usernameEl = document.getElementById("sidebar-username");
      const avatarEl = document.getElementById("sidebar-avatar");
      const headerUserEl = document.getElementById("header-user");

      if (usernameEl) usernameEl.textContent = newName;
      if (avatarEl) avatarEl.textContent = newName.charAt(0).toUpperCase();
      if (headerUserEl) headerUserEl.textContent = newName;

      showToast("Settings saved successfully!", "success");
    });
  }
}

// ══════════════════════════════════════════════════════════════
//  REPORTS & ANALYTICS FUNCTIONS
// ══════════════════════════════════════════════════════════════

// ── Render Reports Analytics ─────────────────────────────────
function renderReportsAnalytics(products: Product[], shipments: Shipment[]): void {
  renderReportsKPIs(products, shipments);
  renderInventoryChart(products);
  renderStatusChart(products);
  renderShipmentChart(shipments);
  renderTopProductsChart(products);
}

// ── Render Reports KPIs ──────────────────────────────────────
function renderReportsKPIs(products: Product[], shipments: Shipment[]): void {
  const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const avgStockPerProduct = products.length > 0 
    ? Math.round(products.reduce((sum, p) => sum + p.stock, 0) / products.length) 
    : 0;
  const categories = [...new Set(products.map(p => p.category))].length;
  const deliveryRate = shipments.length > 0
    ? Math.round((shipments.filter(s => s.status === "Delivered").length / shipments.length) * 100)
    : 0;

  const kpiEl = document.getElementById("reports-kpi");
  if (!kpiEl) return;

  kpiEl.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Total Inventory Value</div>
      <div class="kpi-value">$${totalValue.toLocaleString()}</div>
      <div class="kpi-change up">↑ Asset Value</div>
      <div class="kpi-icon">💰</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Avg Stock/Product</div>
      <div class="kpi-value">${avgStockPerProduct}</div>
      <div class="kpi-change">Units per SKU</div>
      <div class="kpi-icon">📊</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Categories</div>
      <div class="kpi-value">${categories}</div>
      <div class="kpi-change">Product types</div>
      <div class="kpi-icon">📂</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Delivery Rate</div>
      <div class="kpi-value">${deliveryRate}%</div>
      <div class="kpi-change ${deliveryRate >= 80 ? 'up' : 'down'}">
        ${deliveryRate >= 80 ? '↑' : '↓'} Success Rate
      </div>
      <div class="kpi-icon">🚚</div>
    </div>
  `;
}

// ── Render Inventory by Category Chart ──────────────────────
function renderInventoryChart(products: Product[]): void {
  const chartEl = document.getElementById("inventory-chart");
  if (!chartEl) return;

  const categoryData = products.reduce((acc, p) => {
    acc[p.category] = (acc[p.category] || 0) + p.stock;
    return acc;
  }, {} as Record<string, number>);

  const total = Object.values(categoryData).reduce((a, b) => a + b, 0);
  const colors = ['#f5a623', '#3b82f6', '#22c55e', '#ef4444', '#a855f7'];

  chartEl.innerHTML = Object.entries(categoryData).map(([cat, count], i) => {
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    return `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
        <div style="flex:1">
          <div style="display:flex;justify-content:space-between;margin-bottom:6px">
            <span style="font-size:0.85rem;color:var(--slate-300)">${cat}</span>
            <span style="font-size:0.85rem;font-weight:600;color:var(--white)">${count} (${percent}%)</span>
          </div>
          <div style="height:8px;background:rgba(255,255,255,0.07);border-radius:100px;overflow:hidden">
            <div style="width:${percent}%;height:100%;background:${colors[i % colors.length]};border-radius:100px;transition:width 0.5s ease"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Render Stock Status Chart ────────────────────────────────
function renderStatusChart(products: Product[]): void {
  const chartEl = document.getElementById("status-chart");
  if (!chartEl) return;

  const inStock = products.filter(p => p.stock > 5).length;
  const lowStock = products.filter(p => p.stock > 0 && p.stock <= 5).length;
  const outOfStock = products.filter(p => p.stock === 0).length;
  const total = products.length;

  const data = [
    { label: 'In Stock', count: inStock, color: '#22c55e', icon: '✓' },
    { label: 'Low Stock', count: lowStock, color: '#eab308', icon: '⚠️' },
    { label: 'Out of Stock', count: outOfStock, color: '#ef4444', icon: '✗' }
  ];

  chartEl.innerHTML = data.map(item => {
    const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
    return `
      <div style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:1.2rem">${item.icon}</span>
            <span style="font-size:0.85rem;color:var(--slate-300)">${item.label}</span>
          </div>
          <span style="font-size:0.9rem;font-weight:700;color:${item.color}">${item.count} (${percent}%)</span>
        </div>
        <div style="height:10px;background:rgba(255,255,255,0.05);border-radius:100px;overflow:hidden">
          <div style="width:${percent}%;height:100%;background:${item.color};border-radius:100px;transition:width 0.5s ease"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Render Shipment Chart ────────────────────────────────────
function renderShipmentChart(shipments: Shipment[]): void {
  const chartEl = document.getElementById("shipment-chart");
  if (!chartEl) return;

  const statusData = shipments.reduce((acc, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusColors: Record<string, string> = {
    'Delivered': '#22c55e',
    'In Transit': '#3b82f6',
    'Processing': '#eab308',
    'Delayed': '#ef4444'
  };

  const total = shipments.length;

  chartEl.innerHTML = Object.entries(statusData).map(([status, count]) => {
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    const color = statusColors[status] || '#94a3b8';
    return `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span style="font-size:0.85rem;color:var(--slate-300)">${status}</span>
          <span style="font-size:0.85rem;font-weight:600;color:var(--white)">${count} (${percent}%)</span>
        </div>
        <div style="height:8px;background:rgba(255,255,255,0.07);border-radius:100px;overflow:hidden">
          <div style="width:${percent}%;height:100%;background:${color};border-radius:100px;transition:width 0.5s ease"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Render Top Products Chart ────────────────────────────────
function renderTopProductsChart(products: Product[]): void {
  const chartEl = document.getElementById("top-products-chart");
  if (!chartEl) return;

  const topProducts = [...products]
    .sort((a, b) => b.stock - a.stock)
    .slice(0, 5);

  const maxStock = topProducts[0]?.stock || 1;

  chartEl.innerHTML = topProducts.map((p, i) => {
    const percent = Math.round((p.stock / maxStock) * 100);
    const colors = ['#f5a623', '#3b82f6', '#22c55e', '#a855f7', '#ef4444'];
    return `
      <div style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px">
          <span style="font-size:0.85rem;color:var(--slate-300)">${i + 1}. ${p.name}</span>
          <span style="font-size:0.85rem;font-weight:600;color:var(--white)">${p.stock} units</span>
        </div>
        <div style="height:8px;background:rgba(255,255,255,0.07);border-radius:100px;overflow:hidden">
          <div style="width:${percent}%;height:100%;background:${colors[i]};border-radius:100px;transition:width 0.5s ease"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Export Functions ──────────────────────────────────────────

function exportAllData(): void {
  const data = {
    products: allProducts,
    shipments: allShipments,
    generatedAt: new Date().toISOString(),
    summary: {
      totalProducts: allProducts.length,
      totalStock: allProducts.reduce((sum, p) => sum + p.stock, 0),
      totalValue: allProducts.reduce((sum, p) => sum + (p.stock * p.price), 0),
      totalShipments: allShipments.length
    }
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `supply-chain-data-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast("All data exported successfully!", "success");
  addReportToHistory('Complete Data Export', 'JSON');
}

function refreshReports(): void {
  showToast("Refreshing reports...", "info");
  renderReportsAnalytics(allProducts, allShipments);
  setTimeout(() => showToast("Reports refreshed!", "success"), 500);
}

function exportChart(chartType: string): void {
  showToast(`Exporting ${chartType} chart...`, "info");
  // In a real app, this would generate a downloadable image or PDF
  setTimeout(() => {
    showToast(`${chartType} chart exported!`, "success");
    addReportToHistory(`${chartType} Chart`, 'PNG');
  }, 800);
}

// ── Generate Report Functions ────────────────────────────────

function generateInventoryReport(): void {
  const csv = convertToCSV(allProducts.map(p => ({
    ID: p.id,
    Name: p.name,
    Category: p.category,
    Stock: p.stock,
    Price: p.price,
    Value: p.stock * p.price,
    Status: p.status
  })));

  downloadCSV(csv, `inventory-report-${new Date().toISOString().split('T')[0]}.csv`);
  showToast("Inventory report generated!", "success");
  addReportToHistory('Inventory Report', 'CSV');
}

function generateShipmentReport(): void {
  const csv = convertToCSV(allShipments.map(s => ({
    'Tracking Code': s.tracking,
    Origin: s.origin,
    Destination: s.destination,
    Status: s.status,
    ETA: s.eta,
    Items: s.items
  })));

  downloadCSV(csv, `shipment-report-${new Date().toISOString().split('T')[0]}.csv`);
  showToast("Shipment report generated!", "success");
  addReportToHistory('Shipment Report', 'CSV');
}

function generateValueReport(): void {
  const totalValue = allProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const categoryValues = allProducts.reduce((acc, p) => {
    const value = p.stock * p.price;
    acc[p.category] = (acc[p.category] || 0) + value;
    return acc;
  }, {} as Record<string, number>);

  const data = [
    { Metric: 'Total Inventory Value', Value: `$${totalValue.toLocaleString()}` },
    { Metric: 'Total Products', Value: allProducts.length },
    { Metric: 'Total Stock Units', Value: allProducts.reduce((sum, p) => sum + p.stock, 0) },
    ...Object.entries(categoryValues).map(([cat, val]) => ({
      Metric: `${cat} Value`,
      Value: `$${val.toLocaleString()}`
    }))
  ];

  const csv = convertToCSV(data);
  downloadCSV(csv, `value-report-${new Date().toISOString().split('T')[0]}.csv`);
  showToast("Inventory value report generated!", "success");
  addReportToHistory('Inventory Value Report', 'CSV');
}

function generateLowStockReport(): void {
  const lowStockProducts = allProducts.filter(p => p.stock <= 5);
  
  if (lowStockProducts.length === 0) {
    showToast("No low stock items found!", "info");
    return;
  }

  const csv = convertToCSV(lowStockProducts.map(p => ({
    ID: p.id,
    Name: p.name,
    Category: p.category,
    'Current Stock': p.stock,
    Price: p.price,
    Status: p.status,
    'Reorder Priority': p.stock === 0 ? 'URGENT' : 'High'
  })));

  downloadCSV(csv, `low-stock-alert-${new Date().toISOString().split('T')[0]}.csv`);
  showToast(`Low stock report generated! ${lowStockProducts.length} items require attention.`, "success");
  addReportToHistory('Low Stock Alert Report', 'CSV');
}

// ── Helper Functions ──────────────────────────────────────────

function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  
  const headers = Object.keys(data[0]);
  const rows = data.map(row => 
    headers.map(header => {
      const value = row[header];
      // Escape quotes and wrap in quotes if contains comma
      const stringValue = String(value);
      return stringValue.includes(',') ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
    }).join(',')
  );
  
  return [headers.join(','), ...rows].join('\n');
}

function downloadCSV(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function addReportToHistory(reportName: string, format: string): void {
  const historyEl = document.getElementById('report-history');
  if (!historyEl) return;

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const historyItem = `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:rgba(255,255,255,0.03);border-radius:var(--radius-md);margin-bottom:8px;border:1px solid rgba(255,255,255,0.05)">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="font-size:1.3rem">📄</div>
        <div>
          <div style="font-size:0.9rem;font-weight:600;color:var(--white)">${reportName}</div>
          <div style="font-size:0.75rem;color:var(--slate-400);font-family:var(--font-mono)">${dateStr} at ${timeStr}</div>
        </div>
      </div>
      <span class="badge badge-green">${format}</span>
    </div>
  `;

  // Clear "no reports" message
  if (historyEl.innerHTML.includes('No reports generated')) {
    historyEl.innerHTML = historyItem;
  } else {
    historyEl.insertAdjacentHTML('afterbegin', historyItem);
  }
}


// ── Expose functions to global scope for inline onclick ───────
(window as any).openEditModal = openEditModal;
(window as any).confirmDelete = confirmDelete;
(window as any).openModal = openModal;
(window as any).closeModal = closeModal;
(window as any).exportAllData = exportAllData;
(window as any).refreshReports = refreshReports;
(window as any).exportChart = exportChart;
(window as any).generateInventoryReport = generateInventoryReport;
(window as any).generateShipmentReport = generateShipmentReport;
(window as any).generateValueReport = generateValueReport;
(window as any).generateLowStockReport = generateLowStockReport;

// ── Init Dashboard ─────────────────────────────────────────────
export async function initDashboard(): Promise<void> {
  if (!requireAuth()) return;

  const user = getSession()!;

  // Populate user info
  const usernameEl = document.getElementById("sidebar-username");
  const roleEl = document.getElementById("sidebar-role");
  const avatarEl = document.getElementById("sidebar-avatar");
  const headerUserEl = document.getElementById("header-user");

  if (usernameEl) usernameEl.textContent = user.name;
  if (roleEl) roleEl.textContent = user.role || "user";
  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
  if (headerUserEl) headerUserEl.textContent = user.name;

  // Hide admin-only elements based on role
  if (user.role !== "admin") {
    document.querySelectorAll(".admin-only").forEach((el) => el.remove());
  }

  initSidebarNav();
  initMobileSidebar();
  initLogout();
  initSearch();
  initSettings();

  // Load data
  renderProductsSkeleton();

  try {
    const [products, shipments] = await Promise.all([fetchProducts(), fetchShipments()]);
    allProducts = products;
    allShipments = shipments;
    
    // Expose to window for reports module
    window.__allProducts = products;
    window.__allShipments = shipments;
    
    renderKPIs(products, shipments);
    renderProducts(products);
    renderShipments(shipments);
    renderReportsAnalytics(products, shipments);

    // Load users for admin
    if (user.role === 'admin') {
      try {
        const users = await fetchUsers();
        allUsers = users;
        renderUsers(users);
      } catch {
        console.error('Failed to load users');
      }
    }

    // Populate categories in filter
    const filterSelect = document.getElementById("category-filter") as HTMLSelectElement;
    if (filterSelect) {
      const categories = [...new Set(products.map((p) => p.category))];
      categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.textContent = cat;
        filterSelect.appendChild(opt);
      });
    }
  } catch (err) {
    showToast("Failed to load data. Is JSON Server running on port 3001?", "error");
    console.error(err);
    const grid = document.getElementById("products-grid");
    if (grid) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--slate-400)">
        <div style="font-size:3rem;margin-bottom:16px">⚠️</div>
        <p>Could not connect to server.</p>
        <p style="font-size:0.82rem;margin-top:8px;font-family:var(--font-mono)">Run: npx json-server --watch db.json --port 3001</p>
      </div>`;
    }
  }

  // Add Product form
  const addForm = document.getElementById("add-product-form");
  if (addForm) addForm.addEventListener("submit", handleAddProduct);

  // Edit Product form
  const editForm = document.getElementById("edit-product-form");
  if (editForm) editForm.addEventListener("submit", handleEditProduct);

  // Delete confirm
  const deleteBtn = document.getElementById("confirm-delete-btn");
  if (deleteBtn) deleteBtn.addEventListener("click", handleDeleteConfirm);

  // Modal close buttons
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const modalId = (btn as HTMLElement).dataset.closeModal || "";
      closeModal(modalId);
    });
  });

  // Close modal on overlay click
  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });
}
