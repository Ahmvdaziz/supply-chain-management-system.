export function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-mode');
    }
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'theme-toggle';
    toggleBtn.setAttribute('aria-label', 'Toggle Theme');
    toggleBtn.innerHTML = savedTheme === 'light' ? '🌙' : '☀️';
    toggleBtn.style.padding = '8px';
    toggleBtn.style.borderRadius = '50%';
    toggleBtn.style.width = '42px';
    toggleBtn.style.height = '42px';
    toggleBtn.style.display = 'inline-flex';
    toggleBtn.style.alignItems = 'center';
    toggleBtn.style.justifyContent = 'center';
    toggleBtn.style.border = '1px solid var(--slate-400)';
    toggleBtn.style.background = 'transparent';
    toggleBtn.style.color = 'var(--slate-300)';
    toggleBtn.style.cursor = 'pointer';
    toggleBtn.style.marginLeft = '12px';
    toggleBtn.addEventListener('click', () => {
        const isLight = document.body.classList.toggle('light-mode');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
        toggleBtn.innerHTML = isLight ? '🌙' : '☀️';
    });
    const mainNav = document.getElementById('main-nav');
    const dashHeader = document.querySelector('.dashboard-header-right');
    if (mainNav) {
        const li = document.createElement('li');
        li.appendChild(toggleBtn);
        mainNav.appendChild(li);
    }
    else if (dashHeader) {
        dashHeader.appendChild(toggleBtn);
    }
}
//# sourceMappingURL=theme.js.map