import { icons } from '../icons.js';
import { getClients, saveClient, deleteClient, formatDate } from '../store.js';
import { showToast } from '../toast.js';

let editingId = null;

function showModal(client = null) {
  editingId = client?.id || null;
  const existing = document.getElementById('client-modal');
  if (existing) existing.remove();

  const d = document.createElement('div');
  d.id = 'client-modal';
  d.className = 'modal-overlay';
  d.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${client ? 'Editar' : 'Nuevo'} Cliente</h3>
        <button class="modal-close" id="close-client-modal">${icons.x}</button>
      </div>
      <div class="modal-body">
        <div class="form-row">
          <div class="form-group"><label>Nombre / Empresa *</label><input class="form-control" id="c-name" value="${client?.name||''}" placeholder="Nombre completo o empresa"/></div>
          <div class="form-group"><label>RTN</label><input class="form-control" id="c-rtn" value="${client?.rtn||''}" placeholder="0000-0000-000000"/></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Teléfono</label><input class="form-control" id="c-phone" value="${client?.phone||''}" placeholder="+504 0000-0000"/></div>
          <div class="form-group"><label>Email</label><input class="form-control" id="c-email" value="${client?.email||''}" placeholder="correo@ejemplo.com"/></div>
        </div>
        <div class="form-group"><label>Dirección</label><textarea class="form-control" id="c-address" rows="2" placeholder="Dirección completa">${client?.address||''}</textarea></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline" id="cancel-client">Cancelar</button>
        <button class="btn btn-primary" id="save-client">${icons.checkCircle} Guardar</button>
      </div>
    </div>`;
  document.body.appendChild(d);

  d.querySelector('#close-client-modal').onclick = () => d.remove();
  d.querySelector('#cancel-client').onclick = () => d.remove();
  d.addEventListener('click', e => { if (e.target === d) d.remove(); });

  d.querySelector('#save-client').onclick = () => {
    const name = document.getElementById('c-name').value.trim();
    if (!name) { showToast('El nombre es requerido', 'error'); return; }
    saveClient({
      id: editingId,
      name,
      rtn: document.getElementById('c-rtn').value.trim(),
      phone: document.getElementById('c-phone').value.trim(),
      email: document.getElementById('c-email').value.trim(),
      address: document.getElementById('c-address').value.trim(),
    });
    d.remove();
    showToast(editingId ? 'Cliente actualizado' : 'Cliente creado', 'success');
    renderClients();
  };
}

export function renderClients() {
  const el = document.getElementById('page-content');
  const clients = getClients();

  el.innerHTML = `
    <div class="page-header">
      <div><h2>Clientes</h2><p>Gestiona tu base de clientes</p></div>
      <div class="actions"><button class="btn btn-primary" id="add-client">${icons.plus} Nuevo Cliente</button></div>
    </div>
    <div class="card">
      <div class="card-header"><h3>Lista de Clientes (${clients.length})</h3></div>
      <div class="table-wrap">
        ${clients.length ? `<table>
          <thead><tr><th>Nombre</th><th>RTN</th><th>Teléfono</th><th>Email</th><th>Creado</th><th>Acciones</th></tr></thead>
          <tbody>${clients.map(c => `<tr>
            <td><strong>${c.name}</strong></td>
            <td>${c.rtn||'—'}</td>
            <td>${c.phone||'—'}</td>
            <td>${c.email||'—'}</td>
            <td>${formatDate(c.createdAt)}</td>
            <td>
              <div style="display:flex;gap:6px">
                <button class="btn btn-outline btn-icon edit-client" data-id="${c.id}">${icons.edit}</button>
                <button class="btn btn-outline btn-icon del-client" data-id="${c.id}">${icons.trash}</button>
              </div>
            </td>
          </tr>`).join('')}</tbody>
        </table>` : `<div class="empty-state">${icons.users}<h4>Sin clientes</h4><p>Agrega tu primer cliente</p></div>`}
      </div>
    </div>`;

  document.getElementById('add-client').onclick = () => showModal();
  el.querySelectorAll('.edit-client').forEach(b => {
    b.onclick = () => showModal(clients.find(c => c.id === b.dataset.id));
  });
  el.querySelectorAll('.del-client').forEach(b => {
    b.onclick = () => {
      if (confirm('¿Eliminar este cliente?')) {
        deleteClient(b.dataset.id);
        showToast('Cliente eliminado', 'success');
        renderClients();
      }
    };
  });
}
