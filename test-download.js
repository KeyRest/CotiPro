import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.toString()));
  
  await page.goto('http://localhost:5173/#quotations', { waitUntil: 'networkidle2' });
  
  // Inject mock data
  await page.evaluate(() => {
    localStorage.setItem('cotipro_quotations', JSON.stringify([{
      id: 'test-uuid-1234',
      clientId: 'c1',
      number: 1,
      activities: ['Test'],
      priceItems: [{description: 'Test', amount: 100}]
    }]));
    localStorage.setItem('cotipro_clients', JSON.stringify([{
      id: 'c1',
      name: 'Test Client'
    }]));
    location.reload();
  });
  
  await page.waitForNavigation({ waitUntil: 'networkidle2' });

  const client = await page.createCDPSession();
  await client.send('Page.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath: './downloads',
  });
  
  client.on('Page.downloadWillBegin', ({ url, suggestedFilename }) => {
    console.log('DOWNLOAD INTERCEPTED:', suggestedFilename);
  });

  console.log('Clicking download button...');
  await page.evaluate(() => {
    const btn = document.querySelector('.q-pdf');
    if (btn) btn.click();
    else console.log('NO BUTTON FOUND');
  });

  await new Promise(r => setTimeout(r, 8000));
  await browser.close();
})();
