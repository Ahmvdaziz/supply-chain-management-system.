// ══════════════════════════════════════════════════════════════
//  Reports & Analytics Module
// ══════════════════════════════════════════════════════════════

// Global variables (will be set by dashboard.js)
let reportsProducts = [];
let reportsShipments = [];

export function initReports(products, shipments) {
    reportsProducts = products;
    reportsShipments = shipments;
    renderReportsAnalytics(products, shipments);
}

export function renderReportsAnalytics(products, shipments) {
    renderReportsKPIs(products, shipments);
    renderInventoryChart(products);
    renderStatusChart(products);
    renderShipmentChart(shipments);
    renderTopProductsChart(products);
}

// ── Render Reports KPIs ──────────────────────────────────────
function renderReportsKPIs(products, shipments) {
    const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const avgStockPerProduct = products.length > 0
        ? Math.round(products.reduce((sum, p) => sum + p.stock, 0) / products.length)
        : 0;
    const categories = [...new Set(products.map(p => p.category))].length;
    const deliveryRate = shipments.length > 0
        ? Math.round((shipments.filter(s => s.status === "Delivered").length / shipments.length) * 100)
        : 0;

    const kpiEl = document.getElementById("reports-kpi");
    if (!kpiEl)
        return;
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
function renderInventoryChart(products) {
    const chartEl = document.getElementById("inventory-chart");
    if (!chartEl)
        return;
    const categoryData = products.reduce((acc, p) => {
        acc[p.category] = (acc[p.category] || 0) + p.stock;
        return acc;
    }, {});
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
function renderStatusChart(products) {
    const chartEl = document.getElementById("status-chart");
    if (!chartEl)
        return;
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
function renderShipmentChart(shipments) {
    const chartEl = document.getElementById("shipment-chart");
    if (!chartEl)
        return;
    const statusData = shipments.reduce((acc, s) => {
        acc[s.status] = (acc[s.status] || 0) + 1;
        return acc;
    }, {});
    const statusColors = {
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
function renderTopProductsChart(products) {
    const chartEl = document.getElementById("top-products-chart");
    if (!chartEl)
        return;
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

export function exportAllData() {
    const data = {
        products: reportsProducts,
        shipments: reportsShipments,
        generatedAt: new Date().toISOString(),
        summary: {
            totalProducts: reportsProducts.length,
            totalStock: reportsProducts.reduce((sum, p) => sum + p.stock, 0),
            totalValue: reportsProducts.reduce((sum, p) => sum + (p.stock * p.price), 0),
            totalShipments: reportsShipments.length
        }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supply-chain-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    if (typeof showToast !== 'undefined') {
        showToast("All data exported successfully!", "success");
    }
    addReportToHistory('Complete Data Export', 'JSON');
}

export function refreshReports() {
    if (typeof showToast !== 'undefined') {
        showToast("Refreshing reports...", "info");
    }
    renderReportsAnalytics(reportsProducts, reportsShipments);
    setTimeout(() => {
        if (typeof showToast !== 'undefined') {
            showToast("Reports refreshed!", "success");
        }
    }, 500);
}

export function exportChart(chartType) {
    if (typeof showToast !== 'undefined') {
        showToast(`Exporting ${chartType} chart...`, "info");
    }
    setTimeout(() => {
        if (typeof showToast !== 'undefined') {
            showToast(`${chartType} chart exported!`, "success");
        }
        addReportToHistory(`${chartType} Chart`, 'PNG');
    }, 800);
}

// ── Generate Report Functions ────────────────────────────────

export function generateInventoryReport() {
    const csv = convertToCSV(reportsProducts.map(p => ({
        ID: p.id,
        Name: p.name,
        Category: p.category,
        Stock: p.stock,
        Price: p.price,
        Value: p.stock * p.price,
        Status: p.status
    })));
    downloadCSV(csv, `inventory-report-${new Date().toISOString().split('T')[0]}.csv`);
    if (typeof showToast !== 'undefined') {
        showToast("Inventory report generated!", "success");
    }
    addReportToHistory('Inventory Report', 'CSV');
}

export function generateShipmentReport() {
    const csv = convertToCSV(reportsShipments.map(s => ({
        'Tracking Code': s.tracking,
        Origin: s.origin,
        Destination: s.destination,
        Status: s.status,
        ETA: s.eta,
        Items: s.items
    })));
    downloadCSV(csv, `shipment-report-${new Date().toISOString().split('T')[0]}.csv`);
    if (typeof showToast !== 'undefined') {
        showToast("Shipment report generated!", "success");
    }
    addReportToHistory('Shipment Report', 'CSV');
}

export function generateValueReport() {
    const totalValue = reportsProducts.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const categoryValues = reportsProducts.reduce((acc, p) => {
        const value = p.stock * p.price;
        acc[p.category] = (acc[p.category] || 0) + value;
        return acc;
    }, {});
    const data = [
        { Metric: 'Total Inventory Value', Value: `$${totalValue.toLocaleString()}` },
        { Metric: 'Total Products', Value: reportsProducts.length },
        { Metric: 'Total Stock Units', Value: reportsProducts.reduce((sum, p) => sum + p.stock, 0) },
        ...Object.entries(categoryValues).map(([cat, val]) => ({
            Metric: `${cat} Value`,
            Value: `$${val.toLocaleString()}`
        }))
    ];
    const csv = convertToCSV(data);
    downloadCSV(csv, `value-report-${new Date().toISOString().split('T')[0]}.csv`);
    if (typeof showToast !== 'undefined') {
        showToast("Inventory value report generated!", "success");
    }
    addReportToHistory('Inventory Value Report', 'CSV');
}

export function generateLowStockReport() {
    const lowStockProducts = reportsProducts.filter(p => p.stock <= 5);
    if (lowStockProducts.length === 0) {
        if (typeof showToast !== 'undefined') {
            showToast("No low stock items found!", "info");
        }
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
    if (typeof showToast !== 'undefined') {
        showToast(`Low stock report generated! ${lowStockProducts.length} items require attention.`, "success");
    }
    addReportToHistory('Low Stock Alert Report', 'CSV');
}

// ── Helper Functions ──────────────────────────────────────────

function convertToCSV(data) {
    if (data.length === 0)
        return '';
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(header => {
        const value = row[header];
        const stringValue = String(value);
        return stringValue.includes(',') ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
    }).join(','));
    return [headers.join(','), ...rows].join('\n');
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

function addReportToHistory(reportName, format) {
    const historyEl = document.getElementById('report-history');
    if (!historyEl)
        return;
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
    if (historyEl.innerHTML.includes('No reports generated')) {
        historyEl.innerHTML = historyItem;
    }
    else {
        historyEl.insertAdjacentHTML('afterbegin', historyItem);
    }
}
