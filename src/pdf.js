import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { formatCurrency, formatDate, getClient } from './store.js';

export async function generatePDF(quotation) {
  const client = getClient(quotation.clientId) || {};
  const activities = quotation.activities || [];
  const priceItems = quotation.priceItems || [];
  const total = priceItems.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
  const qNumber = String(quotation.number).padStart(4, '0');
  
  // Nombre de archivo seguro
  let clientName = (client.name || 'Cliente').replace(/[^a-zA-Z0-9\s]/g, '').trim();
  clientName = clientName.replace(/\s+/g, '_') || 'Cliente';
  const fileName = `${clientName}_COT-${qNumber}.pdf`;

  // Contenedor temporal visible para html2canvas (posición fija fuera de vista)
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '0';
  container.style.top = '0';
  container.style.width = '794px'; // Ancho A4 a 96dpi
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#1e293b';
  container.style.fontFamily = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  container.style.padding = '50px';
  container.style.boxSizing = 'border-box';
  container.style.zIndex = '-9999';
  container.style.opacity = '1'; // Debe ser visible para html2canvas

  container.innerHTML = `
    <!-- HEADER -->
    <table style="width: 100%; margin-bottom: 25px; border-collapse: collapse;">
      <tr>
        <td style="width: 100px; vertical-align: top;">
          <img id="pdf-logo" src="/logof.png" style="max-width: 120px; max-height: 80px; object-fit: contain;" crossorigin="anonymous" />
        </td>
        <td style="vertical-align: top; padding-top: 10px;">
          <h1 style="margin: 0; font-size: 24px; color: #1e3a5f;">TECNO CONSTRUCCIONES</h1>
          <p style="margin: 5px 0 0 0; font-size: 12px; color: #64748b;">Construcción · Remodelación · Diseño Arquitectónico</p>
        </td>
        <td style="text-align: right; vertical-align: top; width: 220px;">
          <h2 style="margin: 0; font-size: 26px; color: #2563eb;">PRESUPUESTO</h2>
          <table style="width: 100%; margin-top: 10px; border-collapse: collapse;">
            <tr>
              <td style="font-size: 12px; color: #64748b; text-align: right; padding-right: 10px;">Fecha:</td>
              <td style="font-size: 12px; font-weight: bold; text-align: right; white-space: nowrap;">${formatDate(quotation.date || quotation.createdAt)}</td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #64748b; text-align: right; padding-right: 10px;">N°:</td>
              <td style="font-size: 12px; font-weight: bold; text-align: right;">COT-${qNumber}</td>
            </tr>
            <tr>
              <td style="font-size: 12px; color: #64748b; text-align: right; padding-right: 10px;">ID Cliente:</td>
              <td style="font-size: 12px; font-weight: bold; text-align: right;">${(client.rtn || qNumber)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- DIVIDER -->
    <div style="height: 4px; background-color: #2563eb; margin-bottom: 25px;"></div>

    <!-- CLIENT / AUTHOR -->
    <table style="width: 100%; margin-bottom: 25px; border-collapse: collapse;">
      <tr>
        <td style="width: 48%; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; vertical-align: top;">
          <p style="margin: 0 0 5px 0; font-size: 11px; font-weight: bold; color: #2563eb;">FACTURAR A</p>
          <p style="margin: 0 0 5px 0; font-size: 14px; font-weight: bold;">${client.name || 'N/A'}</p>
          ${client.phone ? `<p style="margin: 0 0 3px 0; font-size: 12px; color: #475569;">Tel: ${client.phone}</p>` : ''}
          ${client.email ? `<p style="margin: 0 0 3px 0; font-size: 12px; color: #475569;">${client.email}</p>` : ''}
        </td>
        <td style="width: 4%;"></td>
        <td style="width: 48%; background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 15px; vertical-align: top;">
          <p style="margin: 0 0 5px 0; font-size: 11px; font-weight: bold; color: #2563eb;">AUTOR</p>
          <p style="margin: 0; font-size: 14px; font-weight: bold;">${quotation.author || 'Tecno Construcciones'}</p>
        </td>
      </tr>
    </table>

    <!-- VALIDITY & COMMENTS -->
    <table style="width: 100%; margin-bottom: 25px; border-collapse: collapse;">
      <tr>
        <td style="width: 48%; vertical-align: top;">
          <p style="margin: 0 0 5px 0; font-size: 11px; font-weight: bold; color: #64748b;">VÁLIDO POR</p>
          <p style="margin: 0; font-size: 13px; font-weight: bold;">${quotation.validityDays || 15} días</p>
        </td>
        <td style="width: 4%;"></td>
        <td style="width: 48%; vertical-align: top;">
          <p style="margin: 0 0 5px 0; font-size: 11px; font-weight: bold; color: #64748b;">COMENTARIOS</p>
          <p style="margin: 0; font-size: 13px; color: #334155;">${quotation.comments || '—'}</p>
        </td>
      </tr>
    </table>

    <!-- ACTIVITIES -->
    <table style="width: 100%; margin-bottom: 25px; border-collapse: collapse; border: 1px solid #e2e8f0;">
      <thead>
        <tr>
          <th style="background-color: #2563eb; color: #ffffff; padding: 10px; text-align: center; font-size: 12px; width: 50px; border-right: 1px solid #60a5fa;">N°</th>
          <th style="background-color: #2563eb; color: #ffffff; padding: 10px; text-align: left; font-size: 12px;">Actividades a realizar</th>
        </tr>
      </thead>
      <tbody>
        ${activities.map((act, idx) => `
          <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding: 10px; font-size: 13px; text-align: center; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">${idx + 1}</td>
            <td style="padding: 10px; font-size: 13px; border-bottom: 1px solid #e2e8f0;">${act}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- PRICES -->
    <table style="width: 100%; margin-bottom: 20px; border-collapse: collapse; border: 1px solid #e2e8f0;">
      <thead>
        <tr>
          <th style="background-color: #1e3a5f; color: #ffffff; padding: 10px; text-align: left; font-size: 12px; border-right: 1px solid #334155;">Descripción de Rubros</th>
          <th style="background-color: #1e3a5f; color: #ffffff; padding: 10px; text-align: right; font-size: 12px; width: 150px;">Costo</th>
        </tr>
      </thead>
      <tbody>
        ${priceItems.map((item, idx) => `
          <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding: 10px; font-size: 13px; font-weight: bold; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">${item.description}</td>
            <td style="padding: 10px; font-size: 13px; font-weight: bold; text-align: right; border-bottom: 1px solid #e2e8f0;">${formatCurrency(item.amount || 0)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- TOTAL -->
    <table style="width: 100%; margin-bottom: 30px; border-collapse: collapse;">
      <tr>
        <td style="width: 60%;"></td>
        <td style="width: 40%; background-color: #f1f5f9; padding: 15px; border-left: 4px solid #2563eb;">
          <table style="width: 100%;">
            <tr>
              <td style="font-size: 18px; font-weight: bold; color: #1e3a5f;">TOTAL:</td>
              <td style="font-size: 18px; font-weight: bold; color: #1e3a5f; text-align: right;">${formatCurrency(total)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- FOOTER NOTE -->
    ${quotation.footerNote ? `
    <div style="margin-bottom: 30px; padding: 15px; background-color: #eff6ff; border-left: 4px solid #3b82f6;">
      <p style="margin: 0; font-size: 12px; color: #1e3a5f; font-style: italic;">${quotation.footerNote}</p>
    </div>` : ''}

    <!-- FOOTER -->
    <div style="border-top: 2px solid #e2e8f0; padding-top: 20px; text-align: center;">
      <p style="margin: 0; font-size: 12px; color: #64748b; font-weight: bold;">info@tecnoconstrucciones.com</p>
      <p style="margin: 8px 0 0 0; font-size: 13px; font-weight: bold; color: #2563eb; text-transform: uppercase;">¡Gracias por su confianza!</p>
    </div>
  `;

  document.body.appendChild(container);

  try {
    // Esperar a que el logo cargue
    const img = container.querySelector('#pdf-logo');
    if (img && !img.complete) {
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
      });
    }

    // Pequeña pausa para que el navegador renderice todo
    await new Promise(r => setTimeout(r, 300));

    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: container.scrollWidth,
      height: container.scrollHeight,
      scrollX: 0,
      scrollY: 0
    });

    const imgData = canvas.toDataURL('image/png');
    
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const MARGIN = 12; // mm — margen uniforme en los 4 lados
    const pageW = 210;  // A4 ancho mm
    const pageH = 297;  // A4 alto mm
    const usableW = pageW - (MARGIN * 2);
    const usableH = pageH - (MARGIN * 2);

    // Calcular la altura proporcional de la imagen al ancho utilizable
    const imgWidth = usableW;
    const imgHeight = (canvas.height * usableW) / canvas.width;

    let yOffset = 0;
    let page = 0;

    while (yOffset < imgHeight) {
      if (page > 0) {
        pdf.addPage();
      }

      // Recortar la porción de imagen correspondiente a esta página
      const sourceY = (yOffset / imgHeight) * canvas.height;
      const sourceH = Math.min(
        (usableH / imgHeight) * canvas.height,
        canvas.height - sourceY
      );
      const destH = Math.min(usableH, imgHeight - yOffset);

      // Crear un canvas recortado para esta página
      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceH;
      const ctx = pageCanvas.getContext('2d');
      ctx.drawImage(canvas, 0, sourceY, canvas.width, sourceH, 0, 0, canvas.width, sourceH);

      const pageImgData = pageCanvas.toDataURL('image/png');
      pdf.addImage(pageImgData, 'PNG', MARGIN, MARGIN, imgWidth, destH);

      yOffset += usableH;
      page++;
    }

    pdf.save(fileName);

  } catch (err) {
    console.error('Error al generar PDF:', err);
    alert('Error al generar el PDF. Revisa la consola.');
  } finally {
    document.body.removeChild(container);
  }
}
