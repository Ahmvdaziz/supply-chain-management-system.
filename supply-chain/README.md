# ⛓️ SupplyChain Pro — Supply Chain Management System

A complete, modern frontend for supply chain management built with **HTML**, **CSS**, and **TypeScript** (no frameworks).

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start JSON Server (fake backend)
```bash
npm run server
# Runs at: http://localhost:3001
```

### 3. Serve the Frontend
Open `index.html` directly in your browser, or use a local server:
```bash
# With VS Code: install "Live Server" extension → Right-click index.html → Open with Live Server
# With Node:
npx serve . -p 5500
# Then open: http://localhost:5500
```

### 4. Demo Login
```
Email:    admin@supply.com
Password: admin123
```

---

## 📁 Project Structure

```
supply-chain/
├── index.html              # Landing page
├── pages/
│   ├── login.html          # Login page
│   ├── register.html       # Register page
│   └── dashboard.html      # Dashboard (protected)
├── css/
│   └── styles.css          # Complete design system
├── ts/
│   ├── main.ts             # Shared utilities & landing init
│   ├── auth.ts             # Login/Register logic
│   └── dashboard.ts        # Dashboard + CRUD logic
├── db.json                 # JSON Server database
├── package.json
├── tsconfig.json
└── README.md
```

---

## ✨ Features

### 🏠 Landing Page
- Animated hero section with live stats counter
- Interactive feature cards with hover effects
- About section with key metrics
- Contact form with validation
- Responsive navbar with mobile toggle

### 🔐 Authentication
- **Login** with email/password validation
- **Register** with role selection (Manager / Viewer)
- Password strength indicator
- Password show/hide toggle
- Redirect to dashboard after login
- `localStorage` session persistence
- Protected dashboard (redirects to login if not authenticated)

### 📊 Dashboard
- **Overview**: KPI cards + quick actions + server status
- **Products**: Card grid with search, category filter, add/edit/delete (CRUD)
- **Shipments**: Live tracking table with status badges
- **Reports**: Report generation panel
- **Settings**: Profile update + preferences
- **Users** (Admin only): Role-based visibility
- Sidebar navigation with active state
- Mobile-responsive sidebar with toggle

### 🎨 Design System
- **Dark & Light Mode** (with LocalStorage persistence)
- Role-Based Access Control (Viewers cannot edit/delete products)
- Dark navy + amber accent color palette
- `Space Mono` + `Syne` font pairing
- CSS variables for consistency
- Skeleton loaders during data fetch
- Toast notifications (success/error/info)
- Hover effects and transitions
- Responsive grid layouts (Flexbox + Grid)

---

## 🛠 TypeScript Architecture

| File | Responsibility |
|------|---------------|
| `main.ts` | Toast system, form validation helpers, scroll animations, contact form |
| `auth.ts` | Login/Register handlers, session management, page guards |
| `dashboard.ts` | Data fetching, CRUD operations, render functions, sidebar nav |

### API Endpoints Used
```
GET    /users          → Fetch all users
POST   /users          → Create new user
GET    /products       → Fetch all products
POST   /products       → Add product
PATCH  /products/:id   → Update product
DELETE /products/:id   → Delete product
GET    /shipments      → Fetch all shipments
```

---

## 🔒 Role-Based Access

| Feature | Admin | Manager | Viewer |
|---------|-------|---------|--------|
| View products | ✅ | ✅ | ✅ |
| Add/Edit/Delete products | ✅ | ❌ | ❌ |
| View shipments | ✅ | ✅ | ✅ |
| View reports | ✅ | ✅ | ✅ |
| User management | ✅ | ❌ | ❌ |

---

## 📦 Tech Stack

- **HTML5** — Semantic markup
- **CSS3** — Custom design system (Flexbox, Grid, animations)
- **TypeScript** — Strict typed logic, ES modules
- **JSON Server** — Fake REST API backend
- **Google Fonts** — Syne + Space Mono
