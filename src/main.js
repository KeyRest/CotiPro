import './style.css';
import { renderLayout, updateActiveNav } from './layout.js';
import { onNavigate, currentPage } from './router.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderClients } from './pages/clients.js';
import { renderQuotations } from './pages/quotations.js';
import { renderQuotationForm } from './pages/quotation-form.js';
import { icons } from './icons.js';

import { initStore } from './store.js';

renderLayout();

// Start the app: sync from Supabase, then route
initStore().then(() => {
  onNavigate(route);
  if (!window.location.hash) window.location.hash = '#dashboard';
  else route(currentPage());
});
function route(page) {
  updateActiveNav();
  if (page === 'dashboard' || !page) return renderDashboard();
  if (page === 'clients') return renderClients();
  if (page === 'quotations') return renderQuotations();
  if (page === 'new-quotation') return renderQuotationForm();
  if (page.startsWith('edit-quotation-')) return renderQuotationForm(page.replace('edit-quotation-', ''));
  if (page === 'settings') {
    document.getElementById('page-content').innerHTML = `
      <div class="page-header"><div><h2>Configuración</h2><p>Próximamente: conexión a Supabase</p></div></div>
      <div class="card"><div class="card-body"><div class="empty-state">${icons.settings}<h4>Configuración</h4><p>La integración con Supabase se configurará aquí.</p></div></div></div>`;
  }
}


