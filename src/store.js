// ===== DATA STORE (localStorage, ready for Supabase migration) =====

// Fallback para contextos no seguros (HTTP sin SSL)
function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

const STORAGE_KEYS = {
  clients: 'cotipro_clients',
  quotations: 'cotipro_quotations',
  counter: 'cotipro_counter',
};

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) || null; }
  catch { return null; }
}
function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ===== CLIENTS =====
export function getClients() {
  return load(STORAGE_KEYS.clients) || [];
}

export function getClient(id) {
  return getClients().find(c => c.id === id) || null;
}

export function saveClient(client) {
  const clients = getClients();
  if (client.id) {
    const idx = clients.findIndex(c => c.id === client.id);
    if (idx >= 0) clients[idx] = { ...clients[idx], ...client, updatedAt: new Date().toISOString() };
  } else {
    client.id = generateUUID();
    client.createdAt = new Date().toISOString();
    client.updatedAt = client.createdAt;
    clients.push(client);
  }
  save(STORAGE_KEYS.clients, clients);
  return client;
}

export function deleteClient(id) {
  const clients = getClients().filter(c => c.id !== id);
  save(STORAGE_KEYS.clients, clients);
}

// ===== QUOTATIONS =====
export function getQuotations() {
  return load(STORAGE_KEYS.quotations) || [];
}

export function getQuotation(id) {
  return getQuotations().find(q => q.id === id) || null;
}

function getNextNumber() {
  const counter = (load(STORAGE_KEYS.counter) || 0) + 1;
  save(STORAGE_KEYS.counter, counter);
  return counter;
}

export function saveQuotation(quotation) {
  const quotations = getQuotations();
  if (quotation.id) {
    const idx = quotations.findIndex(q => q.id === quotation.id);
    if (idx >= 0) quotations[idx] = { ...quotations[idx], ...quotation, updatedAt: new Date().toISOString() };
  } else {
    quotation.id = generateUUID();
    quotation.number = getNextNumber();
    quotation.createdAt = new Date().toISOString();
    quotation.updatedAt = quotation.createdAt;
    quotation.status = quotation.status || 'pending';
    quotations.push(quotation);
  }
  save(STORAGE_KEYS.quotations, quotations);
  return quotation;
}

export function deleteQuotation(id) {
  const quotations = getQuotations().filter(q => q.id !== id);
  save(STORAGE_KEYS.quotations, quotations);
}

// ===== HELPERS =====
export function formatCurrency(amount) {
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC' }).format(amount);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  // Convertir respetando zona horaria local
  const d = new Date(dateStr);
  const userTimezoneOffset = d.getTimezoneOffset() * 60000;
  const localDate = new Date(d.getTime() + userTimezoneOffset);
  
  return new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' }).format(localDate);
}

export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  return dateStr.split('T')[0];
}
