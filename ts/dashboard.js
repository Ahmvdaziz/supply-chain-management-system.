// ============================================================
//  dashboard.ts — Dashboard Logic
// ============================================================
import { API_BASE, showToast } from "./main.js";
import { requireAuth, getSession, clearSession } from "./auth.js";
// ── Icon Map ─────────────────────────────────────────────────
const categoryIcons = {
    Electronics: "💻",
    Furniture: "🪑",
    Accessories: "🖱️",
    Clothing: "👕",
    Food: "📦",
};
// ── Fetch Helpers ─────────────────────────────────────────────
async function fetchProducts() {
    const res = await fetch(`${API_BASE}/products`);
    if (!res.ok)
        throw new Error("Failed to fetch products.");
    return res.json();
}
async function fetchShipments() {
    const res = await fetch(`${API_BASE}/shipments`);
    if (!res.ok)
        throw new Error("Failed to fetch shipments.");
    return res.json();
}
async function saveProduct(product) {
    const res = await fetch(`${API_BASE}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
    });
    if (!res.ok)
        throw new Error("Failed to add product.");
    return res.json();
}
async function updateProduct(id, data) {
    const res = await fetch(`${API_BASE}/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });
    if (!res.ok)
        throw new Error("Failed to update product.");
    return res.json();
}
async function deleteProduct(id) {
    const res = await fetch(`${API_BASE}/products/${id}`, { method: "DELETE" });
    if (!res.ok)
        throw new Error("Failed to delete product.");
}
// ── Render KPI Cards ──────────────────────────────────────────
function renderKPIs(products, shipments) {
    const totalProducts = products.length;
    const totalStock = products.reduce((a, p) => a + p.stock, 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5).length;
    const outOfStock = products.filter((p) => p.stock === 0).length;
    const activeShipments = shipments.filter((s) => s.status === "In Transit").length;
    const el = document.getElementById("kpi-grid");
    if (!el)
        return;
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
let allProducts = [];
let allShipments = [];

function getStockBadge(product) {
    if (product.stock === 0)
        return `<span class="badge badge-red">Out of Stock</span>`;
    if (product.stock <= 5)
        return `<span class="badge badge-yellow">Low Stock</span>`;
    return `<span class="badge badge-green">In Stock</span>`;
}
function renderProducts(products) {
    const grid = document.getElementById("products-grid");
    if (!grid)
        return;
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
function renderProductsSkeleton() {
    const grid = document.getElementById("products-grid");
    if (!grid)
        return;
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
function getShipmentBadge(status) {
    if (status === "Delivered")
        return `<span class="badge badge-green">${status}</span>`;
    if (status === "In Transit")
        return `<span class="badge badge-blue">${status}</span>`;
    return `<span class="badge badge-yellow">${status}</span>`;
}
function renderShipments(shipments) {
    const tbody = document.getElementById("shipments-tbody");
    if (!tbody)
        return;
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
// ── Modals ────────────────────────────────────────────────────
function openModal(id) {
    const overlay = document.getElementById(id);
    if (overlay)
        overlay.classList.add("open");
}
function closeModal(id) {
    const overlay = document.getElementById(id);
    if (overlay)
        overlay.classList.remove("open");
}
// Add Product
async function handleAddProduct(e) {
    e.preventDefault();
    const name = document.getElementById("add-name").value.trim();
    const stock = parseInt(document.getElementById("add-stock").value);
    const category = document.getElementById("add-category").value;
    const price = parseFloat(document.getElementById("add-price").value);
    const btn = document.getElementById("add-product-btn");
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
        document.getElementById("add-product-form").reset();
    }
    catch (err) {
        showToast("Failed to add product. Check server.", "error");
    }
    finally {
        btn.disabled = false;
        btn.innerHTML = "Add Product";
    }
}
// Edit Product
function openEditModal(id) {
    const product = allProducts.find((p) => p.id === id);
    if (!product)
        return;
    document.getElementById("edit-id").value = String(id);
    document.getElementById("edit-name").value = product.name;
    document.getElementById("edit-stock").value = String(product.stock);
    document.getElementById("edit-category").value = product.category;
    document.getElementById("edit-price").value = String(product.price);
    openModal("edit-product-modal");
}
async function handleEditProduct(e) {
    e.preventDefault();
    const id = parseInt(document.getElementById("edit-id").value);
    const name = document.getElementById("edit-name").value.trim();
    const stock = parseInt(document.getElementById("edit-stock").value);
    const category = document.getElementById("edit-category").value;
    const price = parseFloat(document.getElementById("edit-price").value);
    const btn = document.getElementById("edit-product-btn");
    const status = stock === 0 ? "Out of Stock" : stock <= 5 ? "Low Stock" : "In Stock";
    btn.disabled = true;
    btn.innerHTML = "⏳ Saving...";
    try {
        const updated = await updateProduct(id, { name, stock, category, price, status });
        const idx = allProducts.findIndex((p) => p.id === id);
        if (idx !== -1)
            allProducts[idx] = updated;
        renderProducts(allProducts);
        renderKPIs(allProducts, []);
        closeModal("edit-product-modal");
        showToast(`"${name}" updated successfully.`, "success");
    }
    catch (err) {
        showToast("Failed to update product.", "error");
    }
    finally {
        btn.disabled = false;
        btn.innerHTML = "Save Changes";
    }
}
// Delete Product
let pendingDeleteId = null;
function confirmDelete(id) {
    pendingDeleteId = id;
    const product = allProducts.find((p) => p.id === id);
    const el = document.getElementById("delete-product-name");
    if (el && product)
        el.textContent = product.name;
    openModal("delete-modal");
}
async function handleDeleteConfirm() {
    if (pendingDeleteId === null)
        return;
    const btn = document.getElementById("confirm-delete-btn");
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
    }
    catch (err) {
        showToast("Failed to delete product.", "error");
    }
    finally {
        btn.disabled = false;
        btn.innerHTML = "Delete";
    }
}
// ── Search & Filter ───────────────────────────────────────────
function initSearch() {
    const searchInput = document.getElementById("product-search");
    const filterSelect = document.getElementById("category-filter");
    if (!searchInput && !filterSelect)
        return;
    function applyFilters() {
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
function initSidebarNav() {
    const links = document.querySelectorAll(".sidebar-link[data-panel]");
    links.forEach((link) => {
        link.addEventListener("click", () => {
            links.forEach((l) => l.classList.remove("active"));
            link.classList.add("active");
            const panelId = link.dataset.panel || "";
            document.querySelectorAll(".dashboard-panel").forEach((p) => p.classList.remove("active"));
            document.getElementById(panelId)?.classList.add("active");
            // Update header
            const headerTitle = document.getElementById("header-title");
            const headerBreadcrumb = document.getElementById("header-breadcrumb");
            if (headerTitle)
                headerTitle.textContent = link.dataset.title || "";
            if (headerBreadcrumb)
                headerBreadcrumb.textContent = `Dashboard / ${link.dataset.title || ""}`;
            // Close mobile sidebar
            document.querySelector(".sidebar")?.classList.remove("open");
        });
    });
}
// ── Mobile Sidebar Toggle ─────────────────────────────────────
function initMobileSidebar() {
    const toggle = document.querySelector(".sidebar-mobile-toggle");
    const sidebar = document.querySelector(".sidebar");
    if (!toggle || !sidebar)
        return;
    toggle.addEventListener("click", () => sidebar.classList.toggle("open"));
}
// ── Logout ────────────────────────────────────────────────────
function initLogout() {
    document.querySelectorAll(".logout-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            clearSession();
            showToast("Logged out successfully.", "info");
            setTimeout(() => (window.location.href = "login.html"), 800);
        });
    });
}
// ── Settings ──────────────────────────────────────────────────
function initSettings() {
    const user = getSession();
    if (!user)
        return;
    // Populate current settings
    const nameInput = document.getElementById("settings-name");
    const emailInput = document.getElementById("settings-email");
    if (nameInput)
        nameInput.value = user.name;
    if (emailInput)
        emailInput.value = user.email;
    // Load preferences from localStorage
    const prefs = JSON.parse(localStorage.getItem("userPreferences") || "{}");
    const emailNotifCheck = document.getElementById("pref-email-notif");
    const lowStockCheck = document.getElementById("pref-low-stock");
    const shipmentCheck = document.getElementById("pref-shipment-updates");
    if (emailNotifCheck)
        emailNotifCheck.checked = prefs.emailNotifications !== false;
    if (lowStockCheck)
        lowStockCheck.checked = prefs.lowStockAlerts !== false;
    if (shipmentCheck)
        shipmentCheck.checked = prefs.shipmentUpdates === true;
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
            if (usernameEl)
                usernameEl.textContent = newName;
            if (avatarEl)
                avatarEl.textContent = newName.charAt(0).toUpperCase();
            if (headerUserEl)
                headerUserEl.textContent = newName;
            showToast("Settings saved successfully!", "success");
        });
    }
}
// ── Expose functions to global scope for inline onclick ───────
window.openEditModal = openEditModal;
window.confirmDelete = confirmDelete;
window.openModal = openModal;
window.closeModal = closeModal;
// ── Init Dashboard ─────────────────────────────────────────────
export async function initDashboard() {
    if (!requireAuth())
        return;
    const user = getSession();
    // Populate user info
    const usernameEl = document.getElementById("sidebar-username");
    const roleEl = document.getElementById("sidebar-role");
    const avatarEl = document.getElementById("sidebar-avatar");
    const headerUserEl = document.getElementById("header-user");
    if (usernameEl)
        usernameEl.textContent = user.name;
    if (roleEl)
        roleEl.textContent = user.role || "user";
    if (avatarEl)
        avatarEl.textContent = user.name.charAt(0).toUpperCase();
    if (headerUserEl)
        headerUserEl.textContent = user.name;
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
            }
            catch {
                console.error('Failed to load users');
            }
        }
        
        // Populate categories in filter
        const filterSelect = document.getElementById("category-filter");
        if (filterSelect) {
            const categories = [...new Set(products.map((p) => p.category))];
            categories.forEach((cat) => {
                const opt = document.createElement("option");
                opt.value = cat;
                opt.textContent = cat;
                filterSelect.appendChild(opt);
            });
        }
    }
    catch (err) {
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
    if (addForm)
        addForm.addEventListener("submit", handleAddProduct);
    // Edit Product form
    const editForm = document.getElementById("edit-product-form");
    if (editForm)
        editForm.addEventListener("submit", handleEditProduct);
    // Delete confirm
    const deleteBtn = document.getElementById("confirm-delete-btn");
    if (deleteBtn)
        deleteBtn.addEventListener("click", handleDeleteConfirm);
    // Modal close buttons
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const modalId = btn.dataset.closeModal || "";
            closeModal(modalId);
        });
    });
    // Close modal on overlay click
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay)
                closeModal(overlay.id);
        });
    });
}
//# sourceMappingURL=dashboard.js.map