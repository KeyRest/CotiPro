import { icons } from '../icons.js';
import { getQuotations, getClients, deleteQuotation, formatCurrency, formatDate, saveQuotation } from '../store.js';
import { navigate } from '../router.js';
import { generatePDF } from '../pdf.js';
import { showToast } from '../toast.js';

export function renderQuotations() {
  const el = document.getElementById('page-content');
  const clients = getClients();

  el.innerHTML = `
    <div class="page-header">
      <div><h2>Cotizaciones</h2><p>Visualiza, filtra y gestiona todas tus cotizaciones</p></div>
      <div class="actions"><button class="btn btn-primary" id="q-new">${icons.plus} Nueva Cotización</button></div>
    </div>
    <div class="filters-bar">
      <input type="text" class="filter-input" id="f-search" placeholder="Buscar por N° o comentario..." style="flex:1;max-width:260px"/>
      <select class="filter-input" id="f-client"><option value="">Todos los clientes</option>${clients.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
      <select class="filter-input" id="f-status"><option value="">Todos los estados</option><option value="pending">Pendiente</option><option value="sent">Enviada</option><option value="accepted">Aceptada</option><option value="rejected">Rechazada</option></select>
      <input type="date" class="filter-input" id="f-from" title="Desde"/>
      <input type="date" class="filter-input" id="f-to" title="Hasta"/>
    </div>
    <div class="card"><div class="table-wrap" id="q-table-wrap"></div></div>`;

  function getTotal(q) {
    return (q.priceItems || q.items || []).reduce((s, i) => s + (parseFloat(i.amount) || (i.qty * i.price) || 0), 0);
  }

  function render() {
    const search = document.getElementById('f-search').value.toLowerCase();
    const cId = document.getElementById('f-client').value;
    const status = document.getElementById('f-status').value;
    const from = document.getElementById('f-from').value;
    const to = document.getElementById('f-to').value;

    let filtered = getQuotations();
    if (search) filtered = filtered.filter(q => (q.comments || q.title || '').toLowerCase().includes(search) || String(q.number).includes(search));
    if (cId) filtered = filtered.filter(q => q.clientId === cId);
    if (status) filtered = filtered.filter(q => q.status === status);
    if (from) filtered = filtered.filter(q => q.createdAt >= from);
    if (to) filtered = filtered.filter(q => q.createdAt <= to + 'T23:59:59');
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const wrap = document.getElementById('q-table-wrap');
    if (!filtered.length) {
      wrap.innerHTML = `<div class="empty-state">${icons.inbox}<h4>No se encontraron cotizaciones</h4><p>Ajusta tus filtros o crea una nueva</p></div>`;
      return;
    }

    const statusLabels = { pending: 'Pendiente', sent: 'Enviada', accepted: 'Aceptada', rejected: 'Rechazada' };

    wrap.innerHTML = `<table><thead><tr><th>Código</th><th>Cliente</th><th>Actividades</th><th>Total</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${filtered.map(q => {
      const c = clients.find(cl => cl.id === q.clientId);
      const t = getTotal(q);
      const actCount = (q.activities || []).length;
      return `<tr>
        <td><strong>COT-${String(q.number).padStart(4, '0')}</strong></td>
        <td>${c?.name || '—'}</td>
        <td>${actCount} actividad${actCount !== 1 ? 'es' : ''}</td>
        <td><strong>${formatCurrency(t)}</strong></td>
        <td>${formatDate(q.createdAt)}</td>
        <td><span class="status-badge ${q.status}">${statusLabels[q.status] || q.status}</span></td>
        <td><div style="display:flex;gap:6px">
          <button class="btn btn-outline btn-icon btn-sm q-edit" data-id="${q.id}" title="Editar">${icons.edit}</button>
          <button class="btn btn-outline btn-icon btn-sm q-pdf" data-id="${q.id}" title="Descargar PDF">${icons.download}</button>
          <button class="btn btn-outline btn-icon btn-sm q-status" data-id="${q.id}" title="Cambiar estado">${icons.checkCircle}</button>
          <button class="btn btn-outline btn-icon btn-sm q-del" data-id="${q.id}" title="Eliminar">${icons.trash}</button>
        </div></td></tr>`;
    }).join('')}</tbody></table>`;

    wrap.querySelectorAll('.q-edit').forEach(b => b.onclick = () => navigate('edit-quotation-' + b.dataset.id));
    wrap.querySelectorAll('.q-pdf').forEach(b => b.onclick = () => {
      const q = getQuotations().find(q => q.id === b.dataset.id);
      const c = getClients().find(cl => cl.id === q?.clientId) || {};
      if (q) generatePDF(q, c).then(() => showToast('PDF descargado', 'success'));
    });
    wrap.querySelectorAll('.q-del').forEach(b => b.onclick = () => {
      if (confirm('¿Eliminar esta cotización?')) { deleteQuotation(b.dataset.id); showToast('Eliminada', 'success'); render(); }
    });
    wrap.querySelectorAll('.q-status').forEach(b => b.onclick = () => {
      const q = getQuotations().find(q => q.id === b.dataset.id);
      if (!q) return;
      const sts = ['pending', 'sent', 'accepted', 'rejected'];
      saveQuotation({ ...q, status: sts[(sts.indexOf(q.status) + 1) % sts.length] });
      showToast('Estado actualizado', 'success'); render();
    });
  }

  ['f-search', 'f-client', 'f-status', 'f-from', 'f-to'].forEach(id => {
    const e = document.getElementById(id);
    e?.addEventListener('input', render);
    e?.addEventListener('change', render);
  });
  document.getElementById('q-new').onclick = () => navigate('new-quotation');
  render();
}
