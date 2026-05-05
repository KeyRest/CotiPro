import { icons } from '../icons.js';
import { getQuotations, getClients, formatCurrency, formatDate } from '../store.js';
import { navigate } from '../router.js';

export function renderDashboard() {
  const el = document.getElementById('page-content');
  const quots = getQuotations();
  const clients = getClients();

  function getTotal(q) {
    return (q.priceItems || q.items || []).reduce((s, i) => s + (parseFloat(i.amount) || (i.qty * i.price) || 0), 0);
  }

  const totalRevenue = quots.reduce((s, q) => s + getTotal(q), 0);
  const pending = quots.filter(q => q.status === 'pending').length;
  const recent = [...quots].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

  // Saludo dinámico
  const hour = new Date().getHours();
  let greeting = 'Buenas noches';
  if (hour >= 5 && hour < 12) greeting = 'Buenos días';
  else if (hour >= 12 && hour < 19) greeting = 'Buenas tardes';

  el.innerHTML = `
    <div class="page-header" style="margin-bottom: 30px;">
      <div>
        <h2 style="font-size: 28px; color: #1e293b;">¡${greeting}, Tecno Construcciones! 👋</h2>
        <p style="color: #64748b; font-size: 15px; margin-top: 5px;">Aquí tienes el resumen general de tu actividad de cotizaciones.</p>
      </div>
      <div class="actions">
        <button class="btn btn-primary" id="dash-new" style="padding: 10px 20px; font-weight: 600; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);">${icons.plus} Crear Nueva Cotización</button>
      </div>
    </div>
    
    <div class="stats-grid" style="gap: 20px; margin-bottom: 30px;">
      <div class="stat-card highlight" style="background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; border: none; box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.3);">
        <div class="stat-header"><span class="stat-label" style="color: #e0e7ff; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Cotizaciones Creadas</span></div>
        <div class="stat-value" style="color: white; font-size: 36px;">${quots.length}</div>
        <div class="stat-change" style="color: #bfdbfe; font-size: 13px;">${icons.fileText} Total en el sistema</div>
      </div>
      <div class="stat-card" style="box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border-color: #e2e8f0; transition: transform 0.2s;">
        <div class="stat-header"><span class="stat-label" style="color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Clientes Registrados</span></div>
        <div class="stat-value" style="color: #0f172a; font-size: 32px;">${clients.length}</div>
        <div class="stat-change" style="color: #10b981; font-size: 13px;">${icons.users} Base de datos</div>
      </div>
      <div class="stat-card" style="box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border-color: #e2e8f0; transition: transform 0.2s;">
        <div class="stat-header"><span class="stat-label" style="color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Ingresos Proyectados</span></div>
        <div class="stat-value" style="color: #0f172a; font-size: 24px; margin-top: 5px;">${formatCurrency(totalRevenue)}</div>
        <div class="stat-change up" style="font-size: 13px; margin-top: 5px;">${icons.trendingUp} Valor acumulado</div>
      </div>
      <div class="stat-card" style="box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border-color: #e2e8f0; transition: transform 0.2s;">
        <div class="stat-header"><span class="stat-label" style="color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Por Aprobar</span></div>
        <div class="stat-value" style="color: #0f172a; font-size: 32px;">${pending}</div>
        <div class="stat-change" style="color: #f59e0b; font-size: 13px;">${icons.clock} Cotizaciones pendientes</div>
      </div>
    </div>
    
    <div class="card" style="box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05); border: none;">
      <div class="card-header" style="border-bottom: 1px solid #f1f5f9; padding: 20px;">
        <h3 style="font-size: 18px; color: #1e293b;">Últimas Cotizaciones Generadas</h3>
        <button class="btn btn-outline btn-sm" id="dash-view-all" style="border-radius: 6px;">${icons.eye} Ver todas</button>
      </div>
      <div class="table-wrap">
        ${recent.length ? `<table style="width: 100%; border-collapse: separate; border-spacing: 0;">
          <thead style="background-color: #f8fafc;">
            <tr>
              <th style="padding: 12px 20px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #e2e8f0;">Código</th>
              <th style="padding: 12px 20px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #e2e8f0;">Cliente</th>
              <th style="padding: 12px 20px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #e2e8f0;">Total</th>
              <th style="padding: 12px 20px; font-weight: 600; color: #475569; text-align: left; border-bottom: 1px solid #e2e8f0;">Fecha</th>
              <th style="padding: 12px 20px; font-weight: 600; color: #475569; text-align: center; border-bottom: 1px solid #e2e8f0;">Estado</th>
            </tr>
          </thead>
          <tbody>${recent.map(q => {
            const c = clients.find(cl => cl.id === q.clientId);
            const t = getTotal(q);
            const statusLabels = { pending: 'Pendiente', sent: 'Enviada', accepted: 'Aceptada', rejected: 'Rechazada' };
            return `<tr style="transition: background-color 0.15s ease;" onmouseover="this.style.backgroundColor='#f1f5f9'" onmouseout="this.style.backgroundColor='transparent'">
              <td style="padding: 15px 20px; border-bottom: 1px solid #f1f5f9;"><strong>COT-${String(q.number).padStart(4, '0')}</strong></td>
              <td style="padding: 15px 20px; border-bottom: 1px solid #f1f5f9; color: #334155;">${c?.name || '—'}</td>
              <td style="padding: 15px 20px; border-bottom: 1px solid #f1f5f9; color: #0f172a; font-weight: 500;">${formatCurrency(t)}</td>
              <td style="padding: 15px 20px; border-bottom: 1px solid #f1f5f9; color: #64748b;">${formatDate(q.createdAt)}</td>
              <td style="padding: 15px 20px; border-bottom: 1px solid #f1f5f9; text-align: center;"><span class="status-badge ${q.status}">${statusLabels[q.status] || q.status}</span></td>
            </tr>`;
          }).join('')}</tbody>
        </table>` : `<div class="empty-state" style="padding: 40px; text-align: center;">
          <div style="color: #94a3b8; font-size: 48px; margin-bottom: 15px; opacity: 0.5;">${icons.inbox}</div>
          <h4 style="color: #334155; margin-bottom: 5px;">Aún no hay cotizaciones</h4>
          <p style="color: #64748b;">Tu historial está limpio. Crea tu primera cotización para visualizar datos.</p>
          <button class="btn btn-primary" style="margin-top: 15px;" onclick="document.getElementById('dash-new').click()">Crear Primera Cotización</button>
        </div>`}
      </div>
    </div>`;

  document.getElementById('dash-new')?.addEventListener('click', () => navigate('new-quotation'));
  document.getElementById('dash-view-all')?.addEventListener('click', () => navigate('quotations'));
}
