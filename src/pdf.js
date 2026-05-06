import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export async function generatePDF(quotation, client) {
  const qNumber = String(quotation.id).padStart(4, '0');
  let clientName = client.name || 'Cliente';
  clientName = clientName.replace(/\s+/g, '_') || 'Cliente';
  const fileName = `${clientName}_COT-${qNumber}.pdf`;

  // Overlay de carga
  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100vw';
  overlay.style.height = '100vh';
  overlay.style.backgroundColor = 'rgba(255,255,255,0.95)';
  overlay.style.zIndex = '9998';
  overlay.style.display = 'flex';
  overlay.style.flexDirection = 'column';
  overlay.style.justifyContent = 'center';
  overlay.style.alignItems = 'center';
  overlay.style.fontFamily = 'Arial, sans-serif';
  overlay.style.color = '#203a60';
  overlay.innerHTML = `
    <h2 style="margin: 0 0 10px 0;">Generando Cotización de Lujo...</h2>
    <p style="margin: 0; color: #64748b;">Estructurando páginas perfectas...</p>
  `;
  document.body.appendChild(overlay);

  // Funciones de utilidad
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });
  };
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC' }).format(amount);
  };

  const activities = Array.isArray(quotation.activities)
    ? quotation.activities.filter(a => a && a.trim() !== '')
    : (typeof quotation.activities === 'string' ? quotation.activities.split('\n') : []).filter(a => a.trim() !== '');
  const priceItems = quotation.priceItems || [];
  const total = priceItems.reduce((acc, item) => acc + (parseFloat(item.amount) || 0), 0);

  // Cargar imagen del logo antes de empezar
  const logoUrl = '/logof.png';
  let logoHtml = '';
  try {
    await new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        logoHtml = `<img src="${canvas.toDataURL('image/png')}" style="max-width: 130px; max-height: 80px; object-fit: contain;" />`;
        resolve();
      };
      img.onerror = resolve; // Continue without logo if it fails
      img.src = logoUrl;
    });
  } catch(e) {}
  if (!logoHtml) {
    logoHtml = `<div style="width: 130px; height: 80px; display: flex; align-items: center; font-weight: bold; font-size: 14px; color: #0c96c7;">TECNO CONST.</div>`;
  }

  // Dimensiones A4 a 96DPI
  const PAGE_WIDTH = 794;
  const PAGE_HEIGHT = 1123;
  const PADDING = 40; // padding interno
  const MAX_CONTENT_HEIGHT = PAGE_HEIGHT - (PADDING * 2);

  // Contenedor de trabajo oculto
  const workContainer = document.createElement('div');
  workContainer.style.position = 'absolute';
  workContainer.style.top = '0';
  workContainer.style.left = '0';
  workContainer.style.zIndex = '9999';
  workContainer.style.width = `${PAGE_WIDTH}px`;
  workContainer.style.backgroundColor = '#ffffff';
  workContainer.style.color = '#203a60';
  workContainer.style.fontFamily = '"Helvetica Neue", Helvetica, Arial, sans-serif';
  document.body.appendChild(workContainer);

  const pages = [];
  let currentPage = null;
  let currentContent = null;

  const createNewPage = () => {
    const page = document.createElement('div');
    page.style.width = `${PAGE_WIDTH}px`;
    page.style.height = `${PAGE_HEIGHT}px`;
    page.style.backgroundColor = '#ffffff';
    page.style.padding = `${PADDING}px`;
    page.style.boxSizing = 'border-box';
    page.style.position = 'relative';

    const content = document.createElement('div');
    page.appendChild(content);

    workContainer.appendChild(page);
    pages.push(page);
    currentPage = page;
    currentContent = content;
  };

  const addBlockToPage = (htmlBlock) => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlBlock;
    currentContent.appendChild(tempDiv);

    // Revisar si se desborda
    if (currentContent.offsetHeight > MAX_CONTENT_HEIGHT) {
      // Remover y pasar a nueva página
      currentContent.removeChild(tempDiv);
      createNewPage();
      currentContent.appendChild(tempDiv);
    }
  };

  // ----- EMPEZAR CONSTRUCCIÓN -----
  createNewPage();

  // 1. HEADER
  addBlockToPage(`
    <table style="width: 100%; border-bottom: 2px solid #0c96c7; padding-bottom: 20px; margin-bottom: 30px;">
      <tr>
        <td style="width: 140px; vertical-align: middle;">${logoHtml}</td>
        <td style="vertical-align: middle; padding-left: 15px;">
          <h1 style="margin: 0; font-size: 26px; color: #203a60; font-weight: 800; letter-spacing: 1px;">TECNO CONSTRUCCIONES</h1>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #64748b; letter-spacing: 2px; text-transform: uppercase;">Construcción · Diseño Arquitectónico</p>
        </td>
        <td style="text-align: right; vertical-align: middle;">
          <h2 style="margin: 0; font-size: 32px; color: #0c96c7; font-weight: 300; letter-spacing: 2px;">COTIZACIÓN</h2>
          <p style="margin: 8px 0 0 0; font-size: 14px; font-weight: bold; color: #203a60;">N° COT-${qNumber}</p>
          <p style="margin: 2px 0 0 0; font-size: 13px; color: #64748b;">${formatDate(quotation.date || quotation.createdAt)}</p>
        </td>
      </tr>
    </table>
  `);

  // 2. INFO CLIENTE
  addBlockToPage(`
    <table style="width: 100%; margin-bottom: 35px;">
      <tr>
        <td style="width: 50%; padding: 20px; background-color: #f8fafc; border-left: 3px solid #203a60;">
          <p style="margin: 0 0 8px 0; font-size: 10px; font-weight: bold; color: #64748b; letter-spacing: 1.5px; text-transform: uppercase;">Preparado para</p>
          <p style="margin: 0 0 5px 0; font-size: 18px; font-weight: 700; color: #203a60;">${client.name || 'N/A'}</p>
          ${client.rtn ? `<p style="margin: 0 0 4px 0; font-size: 13px; color: #475569;">ID/RTN: <span style="color:#203a60">${client.rtn}</span></p>` : ''}
          ${client.phone ? `<p style="margin: 0 0 4px 0; font-size: 13px; color: #475569;">Teléfono: <span style="color:#203a60">${client.phone}</span></p>` : ''}
          ${client.email ? `<p style="margin: 0 0 4px 0; font-size: 13px; color: #475569;">Correo: <span style="color:#203a60">${client.email}</span></p>` : ''}
        </td>
        <td style="width: 4%;"></td>
        <td style="width: 46%; padding: 20px; background-color: #f8fafc; border-left: 3px solid #0c96c7; vertical-align: top;">
          <p style="margin: 0 0 8px 0; font-size: 10px; font-weight: bold; color: #64748b; letter-spacing: 1.5px; text-transform: uppercase;">Detalles de la Oferta</p>
          <p style="margin: 0 0 6px 0; font-size: 13px; color: #475569;"><strong>Elaborado por:</strong> <span style="color:#203a60">${quotation.author || 'Tecno Construcciones'}</span></p>
          <p style="margin: 0 0 6px 0; font-size: 13px; color: #475569;"><strong>Validez:</strong> <span style="color:#203a60">${quotation.validityDays || 15} días</span></p>
        </td>
      </tr>
    </table>
  `);

  // 3. OBSERVACIONES
  if (quotation.comments) {
    addBlockToPage(`
      <div style="margin-bottom: 30px; padding: 15px 20px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 4px;">
        <p style="margin: 0 0 5px 0; font-size: 11px; font-weight: bold; color: #203a60; text-transform: uppercase; letter-spacing: 1px;">Observaciones Generales</p>
        <p style="margin: 0; font-size: 13px; color: #475569; line-height: 1.5;">${quotation.comments}</p>
      </div>
    `);
  }

  // 4. ACTIVIDADES (UNO POR UNO PARA NO CORTAR)
  if (activities.length > 0) {
    addBlockToPage(`
      <h3 style="margin: 0 0 15px 0; font-size: 14px; font-weight: 700; color: #203a60; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">Alcance del Proyecto</h3>
    `);
    
    activities.forEach((act, idx) => {
      addBlockToPage(`
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 5px;">
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 10px; width: 40px; font-size: 13px; color: #0c96c7; font-weight: bold; vertical-align: top;">${String(idx + 1).padStart(2, '0')}.</td>
            <td style="padding: 8px 10px; font-size: 13.5px; color: #334155; line-height: 1.4; vertical-align: top;">${act}</td>
          </tr>
        </table>
      `);
    });
    addBlockToPage(`<div style="height: 20px;"></div>`);
  }

  // 5. PRECIOS (UNO POR UNO)
  addBlockToPage(`
    <h3 style="margin: 0 0 15px 0; font-size: 14px; font-weight: 700; color: #203a60; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">Desglose de Inversión</h3>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 5px;">
      <thead>
        <tr>
          <th style="background-color: #203a60; color: #ffffff; padding: 12px 15px; text-align: left; font-size: 12px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase;">Descripción de Rubros</th>
          <th style="background-color: #203a60; color: #ffffff; padding: 12px 15px; text-align: right; font-size: 12px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; width: 180px;">Costo Estimado</th>
        </tr>
      </thead>
    </table>
  `);

  priceItems.forEach((item, idx) => {
    addBlockToPage(`
      <table style="width: 100%; border-collapse: collapse;">
        <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 15px; font-size: 13.5px; font-weight: 500; color: #203a60;">${item.description}</td>
          <td style="padding: 15px; font-size: 14px; font-weight: 600; color: #203a60; text-align: right; width: 180px;">${formatCurrency(item.amount || 0)}</td>
        </tr>
      </table>
    `);
  });

  // 6. TOTAL
  addBlockToPage(`
    <table style="width: 100%; margin-top: 20px; margin-bottom: 30px;">
      <tr>
        <td style="width: 55%;"></td>
        <td style="width: 45%; background-color: #203a60; padding: 20px; border-radius: 4px;">
          <table style="width: 100%;">
            <tr>
              <td style="font-size: 14px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; vertical-align: middle;">Inversión Total</td>
              <td style="font-size: 24px; font-weight: 800; color: #ffffff; text-align: right; vertical-align: middle;">${formatCurrency(total)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `);

  // 7. FOOTER NOTE & SIGNATURE
  const footerNoteHtml = quotation.footerNote ? `
    <div style="margin-bottom: 40px; padding: 20px; background-color: #fefce8; border: 1px solid #fef08a; border-left: 4px solid #0c96c7;">
      <p style="margin: 0; font-size: 12.5px; color: #451a03; line-height: 1.5; font-style: italic;">${quotation.footerNote}</p>
    </div>` : '';

  addBlockToPage(`
    ${footerNoteHtml}
    <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 25px; text-align: center;">
      <p style="margin: 0; font-size: 14px; font-weight: bold; color: #203a60; text-transform: uppercase; letter-spacing: 1.5px;">TECNO CONSTRUCCIONES</p>
    </div>
  `);

  try {
    window.scrollTo(0, 0);
    await new Promise(r => setTimeout(r, 500));

    // Generar PDF usando jsPDF y html2canvas de forma pura, página por página
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) pdf.addPage();
      
      const canvas = await html2canvas(pages[i], {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    }

    pdf.save(fileName);
  } catch (err) {
    console.error('Error al generar PDF:', err);
    alert('Error al generar el PDF. Revisa la consola.');
  } finally {
    document.body.removeChild(workContainer);
    document.body.removeChild(overlay);
  }
}
