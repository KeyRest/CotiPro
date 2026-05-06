import { createClient } from '@supabase/supabase-js';

// ===== SUPABASE CLIENT =====
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// ===== DATA STORE (Offline-first approach) =====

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

// Inicializa la app descargando datos de Supabase a la cachÃ© local
export async function initStore() {
  try {
    const [clientsRes, quotesRes] = await Promise.all([
      supabase.from('clients').select('*'),
      supabase.from('quotations').select('*')
    ]);

    if (clientsRes.data) {
      // Map snake_case to camelCase
      const clients = clientsRes.data.map(c => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        email: c.email,
        address: c.address,
        createdAt: c.created_at,
        updatedAt: c.updated_at
      }));
      save(STORAGE_KEYS.clients, clients);
    }

    if (quotesRes.data) {
      const quotes = quotesRes.data.map(q => ({
        id: q.id,
        number: q.number,
        clientId: q.client_id,
        author: q.author,
        date: q.date,
        validityDays: q.validity_days,
        comments: q.comments,
        activities: q.activities,
        priceItems: q.price_items,
        footerNote: q.footer_note,
        status: q.status,
        createdAt: q.created_at,
        updatedAt: q.updated_at
      }));
      save(STORAGE_KEYS.quotations, quotes);
      
      // Actualizar el contador interno si hace falta
      const maxNumber = quotes.reduce((max, q) => Math.max(max, q.number || 0), 0);
      save(STORAGE_KEYS.counter, maxNumber);
    }
  } catch (error) {
    console.error("Error sincronizando con Supabase al inicio:", error);
  }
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
  // Guardar en local (sÃ­ncrono, UI rÃ¡pido)
  save(STORAGE_KEYS.clients, clients);
  
  // Guardar en la nube (background)
  supabase.from('clients').upsert({
    id: client.id,
    name: client.name,
    phone: client.phone,
    email: client.email,
    address: client.address,
    created_at: client.createdAt,
    updated_at: client.updatedAt
  }).then(({error}) => { if(error) console.error("Sync error:", error); });

  return client;
}

export function deleteClient(id) {
  const clients = getClients().filter(c => c.id !== id);
  save(STORAGE_KEYS.clients, clients);
  
  // Borrar en la nube
  supabase.from('clients').delete().eq('id', id).then();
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
  // Guardar en local
  save(STORAGE_KEYS.quotations, quotations);

  // Guardar en la nube (background)
  supabase.from('quotations').upsert({
    id: quotation.id,
    number: quotation.number,
    client_id: quotation.clientId,
    author: quotation.author,
    date: quotation.date,
    validity_days: quotation.validityDays,
    comments: quotation.comments,
    activities: quotation.activities,
    price_items: quotation.priceItems,
    footer_note: quotation.footerNote,
    status: quotation.status,
    created_at: quotation.createdAt,
    updated_at: quotation.updatedAt
  }).then(({error}) => { if(error) console.error("Sync error:", error); });

  return quotation;
}

export function deleteQuotation(id) {
  const quotations = getQuotations().filter(q => q.id !== id);
  save(STORAGE_KEYS.quotations, quotations);

  // Borrar en la nube
  supabase.from('quotations').delete().eq('id', id).then();
}

// ===== HELPERS =====
export function formatCurrency(amount) {
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC' }).format(amount);
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const userTimezoneOffset = d.getTimezoneOffset() * 60000;
  const localDate = new Date(d.getTime() + userTimezoneOffset);
  return new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' }).format(localDate);
}

export function formatDateInput(dateStr) {
  if (!dateStr) return '';
  return dateStr.split('T')[0];
}
