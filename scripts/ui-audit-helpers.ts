import type { Page, HTTPRequest } from 'puppeteer';

// Next dev keeps an EventSource request open. Wait for application APIs only.
export function trackApplicationRequests(page: Page) {
  const active = new Set<HTTPRequest>();
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) active.clear(); });
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/')) active.add(request); });
  page.on('response', response => active.delete(response.request()));
  page.on('requestfinished', request => active.delete(request));
  page.on('requestfailed', request => active.delete(request));
  return async () => {
    const deadline = Date.now() + 90000;
    let idleSince = Date.now();
    while (Date.now() < deadline) {
      if (active.size) idleSince = Date.now();
      else if (Date.now() - idleSince >= 700) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw Error('Application requests did not settle: ' + Array.from(active, request => new URL(request.url()).pathname).join(', '));
  };
}
