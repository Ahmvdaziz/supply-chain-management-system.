// ============================================================
//  auth.ts — Authentication Logic (Login & Register)
// ============================================================

import { API_BASE, validateEmail, validatePassword, setFieldError, clearAllErrors, showToast, showPageLoader } from "./main.js";

// ── Types ────────────────────────────────────────────────────
export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: "admin" | "manager" | "viewer";
}

// ── Session Helpers ──────────────────────────────────────────
export function getSession(): User | null {
  const raw = localStorage.getItem("scm_user");
  return raw ? JSON.parse(raw) : null;
}

export function saveSession(user: User): void {
  const { password: _, ...safeUser } = user;
  localStorage.setItem("scm_user", JSON.stringify(safeUser));
}

export function clearSession(): void {
  localStorage.removeItem("scm_user");
}

export function requireAuth(): boolean {
  const user = getSession();
  if (!user) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

export function redirectIfLoggedIn(): void {
  const user = getSession();
  if (user) window.location.href = "dashboard.html";
}

// ── API Calls ────────────────────────────────────────────────
async function fetchUsers(): Promise<User[]> {
  const res = await fetch(`${API_BASE}/users`);
  if (!res.ok) throw new Error("Could not reach the server.");
  return res.json();
}

async function createUser(data: Omit<User, "id">): Promise<User> {
  const res = await fetch(`${API_BASE}/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create user.");
  return res.json();
}

// ── Login ─────────────────────────────────────────────────────
async function handleLogin(e: Event): Promise<void> {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  clearAllErrors(form);

  const emailInput = document.getElementById("login-email") as HTMLInputElement;
  const passwordInput = document.getElementById("login-password") as HTMLInputElement;
  const submitBtn = document.getElementById("login-btn") as HTMLButtonElement;

  const email = emailInput.value.trim();
  const password = passwordInput.value;
  let hasError = false;

  if (!email || !validateEmail(email)) {
    setFieldError("login-email", "Please enter a valid email address.");
    hasError = true;
  }
  if (!password) {
    setFieldError("login-password", "Password is required.");
    hasError = true;
  }
  if (hasError) return;

  // Loading state
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner">⏳</span> Signing in...`;

  try {
    const users = await fetchUsers();
    const user = users.find((u) => u.email === email && u.password === password);

    if (!user) {
      setFieldError("login-email", "Invalid email or password.");
      setFieldError("login-password", " ");
      showToast("Authentication failed. Check your credentials.", "error");
      return;
    }

    saveSession(user);
    showToast("Welcome back! Redirecting to dashboard...", "success");
    showPageLoader();
    setTimeout(() => (window.location.href = "dashboard.html"), 1000);
  } catch (err) {
    showToast("Server error. Is JSON Server running?", "error");
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = "Sign In";
  }
}

// ── Register ──────────────────────────────────────────────────
async function handleRegister(e: Event): Promise<void> {
  e.preventDefault();
  const form = e.currentTarget as HTMLFormElement;
  clearAllErrors(form);

  const name = (document.getElementById("reg-name") as HTMLInputElement).value.trim();
  const email = (document.getElementById("reg-email") as HTMLInputElement).value.trim();
  const password = (document.getElementById("reg-password") as HTMLInputElement).value;
  const confirm = (document.getElementById("reg-confirm") as HTMLInputElement).value;
  const role = (document.getElementById("reg-role") as HTMLSelectElement).value as User["role"];
  const submitBtn = document.getElementById("register-btn") as HTMLButtonElement;
  let hasError = false;

  if (!name || name.length < 2) {
    setFieldError("reg-name", "Name must be at least 2 characters.");
    hasError = true;
  }
  if (!email || !validateEmail(email)) {
    setFieldError("reg-email", "Please enter a valid email address.");
    hasError = true;
  }
  if (!password || !validatePassword(password)) {
    setFieldError("reg-password", "Password must be at least 6 characters.");
    hasError = true;
  }
  if (password !== confirm) {
    setFieldError("reg-confirm", "Passwords do not match.");
    hasError = true;
  }
  if (hasError) return;

  submitBtn.disabled = true;
  submitBtn.innerHTML = `⏳ Creating account...`;

  try {
    const users = await fetchUsers();
    const exists = users.find((u) => u.email === email);
    if (exists) {
      setFieldError("reg-email", "This email is already registered.");
      showToast("Email already in use.", "error");
      return;
    }

    const newUser = await createUser({ name, email, password, role });
    saveSession(newUser);
    showToast("Account created! Welcome aboard.", "success");
    showPageLoader();
    setTimeout(() => (window.location.href = "dashboard.html"), 1000);
  } catch (err) {
    showToast("Server error. Is JSON Server running?", "error");
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = "Create Account";
  }
}

// ── Password Toggle ───────────────────────────────────────────
function initPasswordToggles(): void {
  document.querySelectorAll(".password-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = (btn as HTMLElement).dataset.target || "";
      const input = document.getElementById(targetId) as HTMLInputElement;
      if (!input) return;
      const isText = input.type === "text";
      input.type = isText ? "password" : "text";
      btn.textContent = isText ? "👁" : "🙈";
    });
  });
}

// ── Init Auth Pages ───────────────────────────────────────────
export function initLogin(): void {
  redirectIfLoggedIn();
  const form = document.getElementById("login-form");
  if (form) form.addEventListener("submit", handleLogin);
  initPasswordToggles();
}

export function initRegister(): void {
  redirectIfLoggedIn();
  const form = document.getElementById("register-form");
  if (form) form.addEventListener("submit", handleRegister);
  initPasswordToggles();
}
