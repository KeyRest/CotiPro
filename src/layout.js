import { icons } from './icons.js';
import { currentPage, navigate } from './router.js';
import { getQuotations } from './store.js';

export function renderLayout() {
  const app = document.getElementById('app');
  const count = getQuotations().length;
  app.innerHTML = `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <img src="/logof.png" alt="Logo" onerror="this.style.background='linear-gradient(135deg,#3b82f6,#1e3a5f)';this.alt='TC'"/>
        <div><h1>CotiPro</h1><span>Gestión de Cotizaciones</span></div>
      </div>
      <div class="sidebar-section">Menú</div>
      <nav class="sidebar-nav" id="sidebar-nav">
        <div class="nav-item" data-page="dashboard">${icons.dashboard}<span>Dashboard</span></div>
        <div class="nav-item" data-page="clients">${icons.users}<span>Clientes</span></div>
        <div class="nav-item" data-page="quotations">${icons.fileText}<span>Cotizaciones</span><span class="badge">${count}</span></div>
        <div class="nav-item" data-page="new-quotation">${icons.plus}<span>Nueva Cotización</span></div>
      </nav>
      <div class="sidebar-section">General</div>
      <nav class="sidebar-nav">
        <div class="nav-item" data-page="settings">${icons.settings}<span>Configuración</span></div>
      </nav>
      <div class="sidebar-footer">
        <div class="user-card">
          <div class="avatar">AD</div>
          <div class="info"><div class="name">Admin</div><div class="role">Administrador</div></div>
        </div>
      </div>
    </aside>
    <div class="main-content">
      <header class="topbar">
        <button class="topbar-btn mobile-toggle" id="mobile-toggle">${icons.dashboard}</button>
        <div class="search-box">${icons.search}<input type="text" placeholder="Buscar cotización o cliente..." id="global-search"/><kbd>⌘F</kbd></div>
        <div class="topbar-right">
          <button class="topbar-btn">${icons.bell}<span class="dot"></span></button>
          <button class="topbar-btn">${icons.mail}</button>
        </div>
      </header>
      <main class="page" id="page-content"></main>
    </div>`;

  // Nav clicks
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.addEventListener('click', () => navigate(el.dataset.page));
  });
  // Mobile toggle
  document.getElementById('mobile-toggle')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  updateActiveNav();
}

export function updateActiveNav() {
  const page = currentPage();
  document.querySelectorAll('.nav-item[data-page]').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });
}
