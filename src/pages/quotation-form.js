import { icons } from '../icons.js';
import { getClients, getQuotation, saveQuotation, formatCurrency } from '../store.js';
import { navigate } from '../router.js';
import { generatePDF } from '../pdf.js';
import { showToast } from '../toast.js';

let activities = [];
let priceItems = [];

function calcTotal() {
  return priceItems.reduce((s, i) => s + (parseFloat(i.amount) || 0), 0);
}

function renderActivities() {
  const tbody = document.getElementById('activities-body');
  if (!tbody) return;
  tbody.innerHTML = activities.map((act, idx) => `<tr>
    <td style="width:40px;text-align:center;color:var(--surface-400)">${idx + 1}</td>
    <td><input class="form-control act-desc" data-idx="${idx}" value="${act}" placeholder="Descripción de la actividad"/></td>
    <td style="width:44px"><button class="remove-item" data-idx="${idx}">${icons.x}</button></td>
  </tr>`).join('');

  tbody.querySelectorAll('.act-desc').forEach(el => {
    el.oninput = () => { activities[el.dataset.idx] = el.value; };
  });
  tbody.querySelectorAll('.remove-item').forEach(el => {
    el.onclick = () => { activities.splice(el.dataset.idx, 1); renderActivities(); };
  });
}

function renderPriceItems() {
  const tbody = document.getElementById('prices-body');
  if (!tbody) return;
  tbody.innerHTML = priceItems.map((item, idx) => `<tr>
    <td><input class="form-control pi-desc" data-idx="${idx}" value="${item.description}" placeholder="Ej: Costo total de construcción"/></td>
    <td style="width:180px"><input class="form-control pi-amount" data-idx="${idx}" type="number" min="0" step="0.01" value="${item.amount}" style="text-align:right"/></td>
    <td style="width:44px"><button class="remove-item" data-idx="${idx}">${icons.x}</button></td>
  </tr>`).join('');

  tbody.querySelectorAll('.pi-desc').forEach(el => {
    el.oninput = () => { priceItems[el.dataset.idx].description = el.value; };
  });
  tbody.querySelectorAll('.pi-amount').forEach(el => {
    el.oninput = () => { priceItems[el.dataset.idx].amount = parseFloat(el.value) || 0; updateTotal(); };
  });
  tbody.querySelectorAll('.remove-item').forEach(el => {
    el.onclick = () => { priceItems.splice(el.dataset.idx, 1); renderPriceItems(); updateTotal(); };
  });
  updateTotal();
}

function updateTotal() {
  const el = document.getElementById('total-display');
  if (el) el.textContent = formatCurrency(calcTotal());
}

export function renderQuotationForm(editId) {
  const el = document.getElementById('page-content');
  const clients = getClients();
  const existing = editId ? getQuotation(editId) : null;
  const isEdit = !!existing;

  activities = existing?.activities ? [...existing.activities] : [''];
  priceItems = existing?.priceItems ? existing.priceItems.map(p => ({ ...p })) : [{ description: '', amount: 0 }];

  el.innerHTML = `
    <div class="page-header">
      <div><h2>${isEdit ? 'Editar' : 'Nueva'} Cotización</h2><p>${isEdit ? 'Modifica los datos de la cotización' : 'Completa los datos para crear una nueva cotización'}</p></div>
      <div class="actions">
        <button class="btn btn-outline" id="q-cancel">${icons.x} Cancelar</button>
        ${isEdit ? `<button class="btn btn-outline" id="q-download">${icons.download} Descargar PDF</button>` : ''}
        <button class="btn btn-primary" id="q-save">${icons.checkCircle} Guardar</button>
      </div>
    </div>

    <!-- Configurador Automático -->
    <div class="card" style="margin-bottom:20px; background-color: #f0fdfa; border-color: #ccfbf1;">
      <div class="card-header" style="border-bottom-color: #ccfbf1;">
        <h3 style="color: #0f766e;">${icons.document} Calculadora de Presupuesto (Autocompletar)</h3>
        <button class="btn btn-primary btn-sm" id="btn-load-calc">${icons.refresh} Cargar por Defecto</button>
      </div>
      <div class="card-body">
        <div class="form-row">
          <div class="form-group"><label style="color:#0f766e">Metros Cuadrados (m²)</label><input type="number" id="calc-m2" class="form-control" value="85" style="border-color:#5eead4"/></div>
          <div class="form-group"><label style="color:#0f766e">Costo por m² (₡)</label><input type="number" id="calc-cost-m2" class="form-control" value="380000" style="border-color:#5eead4"/></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label style="color:#0f766e">Costo Ingeniería por m² (₡)</label><input type="number" id="calc-eng-m2" class="form-control" value="12000" style="border-color:#5eead4"/></div>
          <div class="form-group"><label style="color:#0f766e">Estudio de Suelo Fijo (₡)</label><input type="number" id="calc-soil" class="form-control" value="250000" style="border-color:#5eead4"/></div>
        </div>
        
        <label style="margin-top: 10px; display: block; font-weight: bold; color:#0f766e">Distribución de la Vivienda (Espacios)</label>
        <div style="margin-top: 10px; padding: 15px; background: white; border-radius: 8px; border: 1px solid #ccfbf1;">
          <div id="default-spaces" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 15px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-dormitorios" checked />
              <label for="chk-dormitorios" style="margin:0; width: 85px;">Dormitorios</label>
              <input type="number" id="qty-dormitorios" class="form-control" style="width: 60px; padding: 2px 5px; height: 28px;" value="2" min="1" />
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-banos" checked />
              <label for="chk-banos" style="margin:0; width: 85px;">Baños</label>
              <input type="number" id="qty-banos" class="form-control" style="width: 60px; padding: 2px 5px; height: 28px;" value="2" min="1" />
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-sala" checked />
              <label for="chk-sala" style="margin:0;">Sala</label>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-comedor" checked />
              <label for="chk-comedor" style="margin:0;">Comedor</label>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-cocina" checked />
              <label for="chk-cocina" style="margin:0;">Cocina</label>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="chk-pilas" checked />
              <label for="chk-pilas" style="margin:0;">Cuarto de pilas</label>
            </div>
          </div>
          
          <div style="margin-top: 15px; border-top: 1px dashed #ccfbf1; padding-top: 15px;">
            <label style="font-weight: 500; font-size: 13px; color: #0f766e; display: block; margin-bottom: 8px;">Espacios Personalizados</label>
            <div id="custom-spaces-container" style="display: flex; flex-direction: column; gap: 10px;"></div>
            <button type="button" class="btn btn-outline btn-sm" id="btn-add-custom-space" style="margin-top: 10px;">${icons.plus} Añadir espacio</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Info General -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><h3>Información General</h3></div>
      <div class="card-body">
        <div class="form-row">
          <div class="form-group"><label>Facturar a (Cliente) *</label>
            <select class="form-control" id="q-client">
              <option value="">Seleccionar cliente...</option>
              ${clients.map(c => `<option value="${c.id}" ${existing?.clientId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label>Autor</label><input class="form-control" id="q-author" value="${existing?.author || 'Martin Quiros'}" placeholder="Nombre del autor"/></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Fecha</label><input class="form-control" id="q-date" type="date" value="${(existing?.date || new Date().toISOString()).split('T')[0]}"/></div>
          <div class="form-group"><label>Válido por (días)</label><input class="form-control" id="q-validity" type="number" min="1" value="${existing?.validityDays || 15}" /></div>
        </div>
        <div class="form-group"><label>Comentarios o instrucciones especiales</label><textarea class="form-control" id="q-comments" rows="2" placeholder="Ej: Vivienda de 63 m2 con acabados">${existing?.comments || ''}</textarea></div>
      </div>
    </div>

    <!-- Actividades -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><h3>Descripción de Actividades</h3>
        <button class="btn btn-outline btn-sm" id="add-activity">${icons.plus} Agregar Actividad</button>
      </div>
      <div class="card-body">
        <table class="items-table">
          <thead><tr><th style="width:40px">#</th><th>Actividad a realizar</th><th style="width:44px"></th></tr></thead>
          <tbody id="activities-body"></tbody>
        </table>
      </div>
    </div>

    <!-- Rubros de Precio -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><h3>Rubros de Precio</h3>
        <button class="btn btn-outline btn-sm" id="add-price">${icons.plus} Agregar Rubro</button>
      </div>
      <div class="card-body">
        <table class="items-table">
          <thead><tr><th>Descripción del rubro</th><th style="width:180px">Monto</th><th style="width:44px"></th></tr></thead>
          <tbody id="prices-body"></tbody>
        </table>
        <div class="quotation-totals">
          <div class="totals-box">
            <div class="totals-row total"><span>TOTAL</span><span id="total-display">${formatCurrency(0)}</span></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Notas -->
    <div class="card">
      <div class="card-header"><h3>Nota de Pie</h3></div>
      <div class="card-body">
        <textarea class="form-control" id="q-footer-note" rows="2" placeholder="Nota de calidad o mensaje final">${existing?.footerNote || 'Todo lo cotizado en materiales de primera, nosotros nos preocupamos por usted.'}</textarea>
      </div>
    </div>`;

  renderActivities();
  renderPriceItems();

  document.getElementById('add-activity').onclick = () => { activities.push(''); renderActivities(); };
  document.getElementById('add-price').onclick = () => { priceItems.push({ description: '', amount: 0 }); renderPriceItems(); };
  document.getElementById('q-cancel').onclick = () => navigate('quotations');

  // Lógica del Configurador / Calculadora
  document.getElementById('btn-add-custom-space').onclick = () => {
    const container = document.getElementById('custom-spaces-container');
    const row = document.createElement('div');
    row.className = 'custom-space-row';
    row.style = 'display: flex; align-items: center; gap: 8px; flex-wrap: wrap;';
    row.innerHTML = `
      <input type="checkbox" class="chk-custom" checked />
      <input type="text" class="form-control name-custom" placeholder="Ej: Terraza" style="width: 140px; height: 28px;" />
      <input type="number" class="form-control qty-custom" value="1" min="1" style="width: 55px; height: 28px; padding: 2px 5px;" title="Cantidad" />
      <input type="number" class="form-control price-custom" value="0" min="0" step="0.01" style="width: 130px; height: 28px; padding: 2px 5px;" placeholder="Precio ₡" title="Precio en colones" />
      <button type="button" class="btn btn-outline btn-sm btn-remove-custom" style="padding: 2px 6px; height: 28px;">${icons.x}</button>
    `;
    row.querySelector('.btn-remove-custom').onclick = () => row.remove();
    container.appendChild(row);
  };

  document.getElementById('btn-load-calc').onclick = () => {
    const m2 = parseFloat(document.getElementById('calc-m2').value) || 0;
    const costM2 = parseFloat(document.getElementById('calc-cost-m2').value) || 0;
    const engM2 = parseFloat(document.getElementById('calc-eng-m2').value) || 0;
    const soil = parseFloat(document.getElementById('calc-soil').value) || 0;

    const rooms = [];
    if (document.getElementById('chk-dormitorios').checked) {
      let q = document.getElementById('qty-dormitorios').value;
      rooms.push(`${q} dormitorio${q > 1 ? 's' : ''}`);
    }
    if (document.getElementById('chk-sala').checked) rooms.push('sala');
    if (document.getElementById('chk-comedor').checked) rooms.push('comedor');
    if (document.getElementById('chk-cocina').checked) rooms.push('cocina');
    if (document.getElementById('chk-pilas').checked) rooms.push('cuarto de pilas');
    if (document.getElementById('chk-banos').checked) {
      let bQty = document.getElementById('qty-banos').value;
      rooms.push(`${bQty} baño${bQty > 1 ? 's' : ''}`);
    }

    // Recopilar espacios personalizados con precios
    const customSpaceRubros = [];
    document.querySelectorAll('.custom-space-row').forEach(row => {
      const isChecked = row.querySelector('.chk-custom').checked;
      const name = row.querySelector('.name-custom').value.trim();
      const qty = parseInt(row.querySelector('.qty-custom').value) || 1;
      const price = parseFloat(row.querySelector('.price-custom').value) || 0;
      
      if (isChecked && name) {
        if (qty > 1) {
          rooms.push(`${qty} ${name}`); 
        } else {
          rooms.push(name);
        }
        // Agregar como rubro de precio si tiene precio
        if (price > 0) {
          const label = qty > 1 ? `${name} (x${qty})` : name;
          customSpaceRubros.push({ description: label, amount: price });
        }
      }
    });

    let roomsStr = rooms.join(', ');
    const lastComma = roomsStr.lastIndexOf(',');
    if (lastComma !== -1) {
      roomsStr = roomsStr.substring(0, lastComma) + ' y' + roomsStr.substring(lastComma + 1);
    }

    const newComment = `Proyecto de vivienda llave en mano, el cual incluye mano de obra especializada y materiales de primera calidad. Contempla la construcción de ${m2} m² en block, distribuidos de manera óptima contando con ${roomsStr}. Todo bajo los más altos estándares de calidad y normativas vigentes.`;

    // Asignar a la caja de texto de comentarios
    document.getElementById('q-comments').value = newComment;

    activities = [
      "Trazado, excavacion de huecos y chorrea de losa flotante.",
      "Colocación de bloques de concreto y chorrea de viga corona, de acuerdo a la normativa tecnica establecida para este tipo de estructura.",
      "Estructura de techos, con perling HG de 1.5 y zinc numero 26, con cumbreras, precintas, botaguas y canoas de hierro, de acuerdo a planos constructivos.",
      "Colocacion de sistema electrico de acuerdo a la normativa vigente y planos constructivos.",
      "Repello en paredes externas e internas, con repello grueso y fino.",
      "Estructurado y colocación de tablilla pvc en cielo razo.",
      "Colocacion de malla electrosoldada, chorrea de pisos y colocación de ceramica y enchape de baño.",
      "Colocacion de ventaneria corrediza en color bronce.",
      "Colocación de puertas, llavines, pilas, pintura, asi como detallado en la parte electrica y detallado general.",
      "Acabados en fontaneria que contempla salidas y conexiones.",
      "Acabados sanitarios que contempla tanque septico, drenaje, cajas de registro e instalación en general.",
      "Pluviales contempla, colocación de canoas, bajantes, cajas de registro y tuveria pluvial."
    ];

    // 3 rubros base + los rubros de espacios personalizados con precio
    priceItems = [
      { description: "Costo total de construcción de la vivienda (llave en mano).", amount: m2 * costM2 },
      { description: "Costo de ingenieria de la vivienda, incluye diseño de la casa, firma de planos y presupuesto, tramitar ante CFIA, Municipalidad y supervision en todo el proceso constructivo.", amount: m2 * engM2 },
      { description: "Estudio de suelo", amount: soil },
      ...customSpaceRubros
    ];

    renderActivities();
    renderPriceItems();
    showToast('Datos cargados y comentarios generados', 'success');
  };

  document.getElementById('q-save').onclick = () => {
    const clientId = document.getElementById('q-client').value;
    if (!clientId) { showToast('Selecciona un cliente', 'error'); return; }

    const q = saveQuotation({
      id: existing?.id || undefined,
      number: existing?.number || undefined,
      clientId,
      author: document.getElementById('q-author').value.trim(),
      date: document.getElementById('q-date').value,
      validityDays: parseInt(document.getElementById('q-validity').value) || 15,
      comments: document.getElementById('q-comments').value.trim(),
      activities: activities.filter(a => a.trim()),
      priceItems: priceItems.filter(p => p.description.trim()),
      footerNote: document.getElementById('q-footer-note').value.trim(),
      status: existing?.status || 'pending',
    });
    showToast(isEdit ? 'Cotización actualizada' : 'Cotización creada', 'success');
    navigate('quotations');
  };

  document.getElementById('q-download')?.addEventListener('click', () => {
    const clientId = document.getElementById('q-client').value;
    if (!clientId) { showToast('Selecciona un cliente para descargar', 'error'); return; }

    // Guardar primero con los datos actuales del formulario
    const saved = saveQuotation({
      id: existing?.id || undefined,
      number: existing?.number || undefined,
      clientId,
      author: document.getElementById('q-author').value.trim(),
      date: document.getElementById('q-date').value,
      validityDays: parseInt(document.getElementById('q-validity').value) || 15,
      comments: document.getElementById('q-comments').value.trim(),
      activities: activities.filter(a => a.trim()),
      priceItems: priceItems.filter(p => p.description.trim()),
      footerNote: document.getElementById('q-footer-note').value.trim(),
      status: existing?.status || 'pending',
    });
    showToast('Cotización guardada', 'success');

    // Generar PDF con los datos recién guardados
    const clientObj = clients.find(cl => cl.id === clientId) || {};
    generatePDF(saved, clientObj).then(() => showToast('PDF descargado', 'success'));
  });
}
