import { initTheme } from "./theme.js";

// Initialize theme immediately when script loads
initTheme();

// ============================================================
//  main.ts — Shared Utilities & Initialization
// ============================================================

export const API_BASE = "http://localhost:3001";

// ── Toast Notification System ──────────────────────────────
type ToastType = "success" | "error" | "info";

export function showToast(message: string, type: ToastType = "info", duration = 3500): void {
  let container = document.querySelector(".toast-container") as HTMLElement;
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const icons: Record<ToastType, string> = {
    success: "✅",
    error: "❌",
    info: "⚡",
  };

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "toast-in 0.3s ease reverse";
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Loading Overlay ─────────────────────────────────────────
export function showPageLoader(): void {
  const existing = document.querySelector(".loading-overlay");
  if (existing) return;

  const overlay = document.createElement("div");
  overlay.className = "loading-overlay";
  overlay.innerHTML = `
    <div class="loading-logo">⛓️</div>
    <div class="loading-text">Loading System</div>
    <div class="loading-bar"><div class="loading-bar-fill"></div></div>
  `;
  document.body.appendChild(overlay);

  setTimeout(() => {
    overlay.classList.add("fade-out");
    setTimeout(() => overlay.remove(), 400);
  }, 1200);
}

// ── Form Validation ─────────────────────────────────────────
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validatePassword(password: string): boolean {
  return password.length >= 6;
}

export function setFieldError(fieldId: string, message: string): void {
  const input = document.getElementById(fieldId) as HTMLInputElement;
  const group = input?.closest(".form-group");
  if (!input || !group) return;

  input.classList.add("error");
  let errEl = group.querySelector(".form-error") as HTMLElement;
  if (!errEl) {
    errEl = document.createElement("div");
    errEl.className = "form-error";
    group.appendChild(errEl);
  }
  errEl.innerHTML = `⚠ ${message}`;
}

export function clearFieldError(fieldId: string): void {
  const input = document.getElementById(fieldId) as HTMLInputElement;
  const group = input?.closest(".form-group");
  if (!input || !group) return;

  input.classList.remove("error");
  const errEl = group.querySelector(".form-error");
  if (errEl) errEl.remove();
}

export function clearAllErrors(form: HTMLElement): void {
  form.querySelectorAll(".form-error").forEach((el) => el.remove());
  form.querySelectorAll(".form-input.error").forEach((el) => el.classList.remove("error"));
}

// ── Navbar Scroll Behavior ──────────────────────────────────
export function initNavbarScroll(): void {
  const navbar = document.querySelector(".navbar");
  if (!navbar) return;
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 60);
  });
}

// ── Mobile Nav Toggle ───────────────────────────────────────
export function initMobileNav(): void {
  const toggle = document.querySelector(".navbar-toggle");
  const nav = document.querySelector(".navbar-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => nav.classList.toggle("open"));
  document.addEventListener("click", (e) => {
    if (!toggle.contains(e.target as Node) && !nav.contains(e.target as Node)) {
      nav.classList.remove("open");
    }
  });
}

// ── Active Nav Link ─────────────────────────────────────────
export function setActiveNavLink(): void {
  const current = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".navbar-nav a").forEach((link) => {
    const href = (link as HTMLAnchorElement).getAttribute("href") || "";
    link.classList.toggle("active", href.includes(current));
  });
}

// ── Animate on Scroll ───────────────────────────────────────
export function initScrollAnimations(): void {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).style.opacity = "1";
          (entry.target as HTMLElement).style.transform = "translateY(0)";
        }
      });
    },
    { threshold: 0.1 }
  );

  document.querySelectorAll(".feature-card, .metric-card, .contact-item").forEach((el) => {
    (el as HTMLElement).style.opacity = "0";
    (el as HTMLElement).style.transform = "translateY(24px)";
    (el as HTMLElement).style.transition = "opacity 0.5s ease, transform 0.5s ease";
    observer.observe(el);
  });
}

// ── Contact Form Handler ─────────────────────────────────────
export function initContactForm(): void {
  const form = document.getElementById("contact-form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearAllErrors(form);
    let hasError = false;

    const name = (document.getElementById("contact-name") as HTMLInputElement)?.value.trim();
    const email = (document.getElementById("contact-email") as HTMLInputElement)?.value.trim();
    const message = (document.getElementById("contact-message") as HTMLTextAreaElement)?.value.trim();

    if (!name) { setFieldError("contact-name", "Name is required."); hasError = true; }
    if (!email || !validateEmail(email)) { setFieldError("contact-email", "Valid email required."); hasError = true; }
    if (!message) { setFieldError("contact-message", "Message cannot be empty."); hasError = true; }

    if (!hasError) {
      showToast("Message sent! We'll get back to you shortly.", "success");
      (form as HTMLFormElement).reset();
    }
  });
}

// ── Init Landing Page ────────────────────────────────────────
export function initLanding(): void {
  initNavbarScroll();
  initMobileNav();
  setActiveNavLink();
  initScrollAnimations();
  initContactForm();

  // Animate hero counters
  document.querySelectorAll(".counter").forEach((el) => {
    const target = parseInt(el.getAttribute("data-target") || "0", 10);
    let current = 0;
    const step = Math.ceil(target / 60);
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = current.toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 25);
  });
}
