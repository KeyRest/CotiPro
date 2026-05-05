// Simple hash-based router
const listeners = [];
let current = '';

export function navigate(page) {
  window.location.hash = '#' + page;
}

export function currentPage() {
  return (window.location.hash || '#dashboard').slice(1);
}

export function onNavigate(fn) {
  listeners.push(fn);
}

function handleChange() {
  const page = currentPage();
  if (page !== current) {
    current = page;
    listeners.forEach(fn => fn(page));
  }
}

window.addEventListener('hashchange', handleChange);
window.addEventListener('load', handleChange);
