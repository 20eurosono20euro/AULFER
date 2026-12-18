import { expect, test, type APIRequestContext } from '@playwright/test';

const ADMIN_TOKEN = 'e2e-admin-token-1234567890';
const KNOWN_VENUE = 'biblioteca-lettere';

function uniqueDeviceId(): string {
  const random = Math.floor(Math.random() * 1_000_000_000).toString(36);
  return 'e2e-' + Date.now().toString(36) + '-' + random;
}

// Il server limita le richieste per IP: ogni richiesta usa un IP diverso per non
// esaurire i budget condivisi tra i test (segnalazioni 6/h, sessioni admin 10/15min).
function fakeIp(label: string): string {
  const a = 10 + (label.length % 200);
  const b = Math.floor(Math.random() * 250);
  const c = Math.floor(Math.random() * 250);
  const d = 1 + Math.floor(Math.random() * 250);
  return a + '.' + b + '.' + c + '.' + d;
}

function headersFor(label: string, device?: string): Record<string, string> {
  const headers: Record<string, string> = { 'x-forwarded-for': fakeIp(label) };
  if (device) headers['x-device-id'] = device;
  return headers;
}

async function postReport(request: APIRequestContext, message: string) {
  // Il server richiede un identificativo dispositivo valido anche per le
  // segnalazioni (anti-abuso): senza header la richiesta e respinta con 400.
  return request.post('/api/reports', {
    headers: { ...headersFor('report-' + message.length), 'x-device-id': uniqueDeviceId() },
    data: { venueId: KNOWN_VENUE, message },
  });
}

test.describe('API: salute, valutazioni e segnalazioni', () => {
  test('GET /api/health risponde 200 con ok true', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(typeof body.time).toBe('string');
  });

  test('GET /api/ratings/:venueId valida dispositivo e sede', async ({ request }) => {
    const device = uniqueDeviceId();
    const response = await request.get('/api/ratings/' + KNOWN_VENUE, {
      headers: headersFor('rating-get', device),
    });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.venueId).toBe(KNOWN_VENUE);
    expect(body.count).toBeGreaterThanOrEqual(0);
    expect(body.mine === null || typeof body.mine === 'number').toBe(true);

    const noDevice = await request.get('/api/ratings/' + KNOWN_VENUE);
    expect(noDevice.status()).toBe(400);
  });

  test('POST /api/ratings registra il voto e GET lo restituisce in mine', async ({ request }) => {
    const device = uniqueDeviceId();
    const headers = headersFor('rating-post', device);
    const posted = await request.post('/api/ratings', {
      headers,
      data: { venueId: KNOWN_VENUE, score: 7 },
    });
    expect(posted.status()).toBe(200);
    const postedBody = await posted.json();
    expect(postedBody.venueId).toBe(KNOWN_VENUE);

    const read = await request.get('/api/ratings/' + KNOWN_VENUE, { headers });
    expect(read.status()).toBe(200);
    const readBody = await read.json();
    expect(readBody.mine).toBe(7);
    expect(readBody.count).toBeGreaterThanOrEqual(1);
  });

  test('POST /api/ratings rifiuta voti fuori scala e non numerici', async ({ request }) => {
    const headers = headersFor('rating-invalid', uniqueDeviceId());
    const tooHigh = await request.post('/api/ratings', { headers, data: { venueId: KNOWN_VENUE, score: 11 } });
    expect(tooHigh.status()).toBe(400);
    const negative = await request.post('/api/ratings', { headers, data: { venueId: KNOWN_VENUE, score: -1 } });
    expect(negative.status()).toBe(400);
    const text = await request.post('/api/ratings', { headers, data: { venueId: KNOWN_VENUE, score: 'cinque' } });
    expect(text.status()).toBe(400);
  });

  test('sede sconosciuta: GET 404, POST 400 e endpoint ignoto 404', async ({ request }) => {
    const headers = headersFor('unknown-venue', uniqueDeviceId());
    const getUnknown = await request.get('/api/ratings/sede-inesistente', { headers });
    expect(getUnknown.status()).toBe(404);
    const postUnknown = await request.post('/api/ratings', { headers, data: { venueId: 'sede-inesistente', score: 5 } });
    expect(postUnknown.status()).toBe(400);
    const unknownEndpoint = await request.get('/api/xyz');
    expect(unknownEndpoint.status()).toBe(404);
  });

  test('POST /api/reports valida la lunghezza del messaggio', async ({ request }) => {
    const tooShort = await postReport(request, 'corto');
    expect(tooShort.status()).toBe(400);

    const valid = await postReport(request, 'La porta della sala studio resta chiusa il sabato.');
    expect(valid.status()).toBe(200);
    const body = await valid.json();
    expect(body.ok).toBe(true);
    const idText = String(body.message).split('#')[1] ?? '';
    expect(Number.parseInt(idText, 10), 'id della segnalazione nella risposta').toBeGreaterThan(0);
  });
});

test.describe('API: amministrazione', () => {
  test('POST /api/admin/session richiede il token e imposta il cookie', async ({ request }) => {
    const missing = await request.post('/api/admin/session', { headers: headersFor('admin-missing') });
    expect(missing.status()).toBe(401);

    const wrong = await request.post('/api/admin/session', {
      headers: { ...headersFor('admin-wrong'), authorization: 'Bearer token-sbagliato-123456' },
    });
    expect(wrong.status()).toBe(401);

    const ok = await request.post('/api/admin/session', {
      headers: { ...headersFor('admin-ok'), authorization: 'Bearer ' + ADMIN_TOKEN },
    });
    expect(ok.status()).toBe(200);
    expect((await ok.json()).ok).toBe(true);
    const cookie = ok.headers()['set-cookie'] ?? '';
    expect(cookie).toContain('fsm_admin=1');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Path=/');
  });

  test('GET /api/admin/reports richiede la sessione amministratore', async ({ request }) => {
    const anonymous = await request.get('/api/admin/reports', { headers: headersFor('admin-reports-anon') });
    expect(anonymous.status()).toBe(401);

    const authorized = await request.get('/api/admin/reports', {
      headers: { ...headersFor('admin-reports-auth'), authorization: 'Bearer ' + ADMIN_TOKEN },
    });
    expect(authorized.status()).toBe(200);
    const body = await authorized.json();
    expect(Array.isArray(body.items)).toBe(true);
  });

  test('POST /api/admin/reports/:id modera una segnalazione reale', async ({ request }) => {
    const created = await postReport(request, 'La sala studio indicata risulta chiusa senza avviso.');
    expect(created.status()).toBe(200);
    const createdBody = await created.json();
    const idText = String(createdBody.message).split('#')[1] ?? '';
    const reportId = Number.parseInt(idText, 10);
    expect(reportId, 'id segnalazione creata').toBeGreaterThan(0);

    const adminHeaders = { ...headersFor('moderation'), authorization: 'Bearer ' + ADMIN_TOKEN };
    const listed = await request.get('/api/admin/reports', { headers: adminHeaders });
    expect(listed.status()).toBe(200);
    const items = (await listed.json()).items as Array<{ id: number; status: string }>;
    const created2 = items.find((item) => item.id === reportId);
    expect(created2, 'la segnalazione appena creata compare in elenco').toBeTruthy();
    expect(created2?.status).toBe('pending');

    const accepted = await request.post('/api/admin/reports/' + reportId, {
      headers: adminHeaders,
      data: { status: 'accepted' },
    });
    expect(accepted.status()).toBe(200);
    expect((await accepted.json()).ok).toBe(true);

    const reloaded = await request.get('/api/admin/reports', { headers: adminHeaders });
    const reloadedItems = (await reloaded.json()).items as Array<{ id: number; status: string }>;
    expect(reloadedItems.find((item) => item.id === reportId)?.status).toBe('accepted');

    const invented = await request.post('/api/admin/reports/' + reportId, {
      headers: adminHeaders,
      data: { status: 'approved' },
    });
    expect(invented.status()).toBe(400);

    const missing = await request.post('/api/admin/reports/999999', {
      headers: adminHeaders,
      data: { status: 'accepted' },
    });
    expect(missing.status()).toBe(404);
  });
});

test.describe('Build servita: worker MapLibre e CSP', () => {
  test('index.html serve il worker MapLibre con MIME javascript e CSP permissiva su worker-src', async ({ request }) => {
    const index = await request.get('/');
    expect(index.status()).toBe(200);
    const html = await index.text();
    expect(html).toContain('Ferrara Study Map');
    const csp = index.headers()['content-security-policy'] ?? '';
    expect(csp, 'la CSP deve consentire i worker').toContain("worker-src 'self' blob:");

    const mainAsset = html.split('"').find((chunk) => chunk.startsWith('/assets/index-') && chunk.endsWith('.js'));
    expect(mainAsset, 'bundle JS principale referenziato da index.html').toBeTruthy();
    if (!mainAsset) throw new Error('bundle principale non trovato in index.html');
    const main = await request.get(mainAsset);
    expect(main.status()).toBe(200);
    const bundle = await main.text();

    // Il bundle puo referenziare il worker come stringa con apici, doppi apici o
    // template literal: si estrae il percorso con una regex invece di fidarsi del
    // tipo di quoting scelto dal bundler.
    const workerMatch = bundle.match(/\/assets\/maplibre-gl-worker-[A-Za-z0-9_-]+\.mjs/);
    const workerAsset = workerMatch ? workerMatch[0] : null;
    expect(workerAsset, 'il bundle deve referenziare il worker hashato di MapLibre').toBeTruthy();
    if (!workerAsset) throw new Error('worker MapLibre non referenziato');
    const normalized = workerAsset;
    const worker = await request.get(normalized);
    expect(worker.status(), 'worker ' + normalized + ' deve essere servito').toBe(200);
    const contentType = worker.headers()['content-type'] ?? '';
    expect(contentType).toContain('javascript');
  });
});

test.describe('API: confini dei voti', () => {
  test('0 e 10 sono voti validi e vengono restituiti come mine', async ({ request }) => {
    for (const score of [0, 10]) {
      const device = uniqueDeviceId();
      const headers = headersFor('rating-bound-' + score, device);
      const posted = await request.post('/api/ratings', {
        headers,
        data: { venueId: KNOWN_VENUE, score },
      });
      expect(posted.status(), 'il voto ' + score + ' deve essere accettato').toBe(200);

      const read = await request.get('/api/ratings/' + KNOWN_VENUE, { headers });
      expect(read.status()).toBe(200);
      const body = await read.json();
      expect(body.mine, 'mine rispecchia il voto ' + score).toBe(score);
    }
  });

  test('i voti intermedi vengono arrotondati al mezzo punto', async ({ request }) => {
    const device = uniqueDeviceId();
    const headers = headersFor('rating-round', device);
    const posted = await request.post('/api/ratings', {
      headers,
      data: { venueId: KNOWN_VENUE, score: 7.3 },
    });
    expect(posted.status()).toBe(200);
    const read = await request.get('/api/ratings/' + KNOWN_VENUE, { headers });
    const body = await read.json();
    expect(body.mine).toBe(7.5);
  });
});

test.describe('API: limite tentativi admin', () => {
  // Verifica non distruttiva: si usa un IP finto dedicato, cosi il budget degli
  // altri test e dell'uso reale non viene consumato per sbaglio.
  test('dopo dieci codici errati arriva 429 e il resto dell API resta sano', async ({ request }) => {
    const limitedIp = '198.51.100.23';
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const response = await request.post('/api/admin/session', {
        headers: {
          'x-forwarded-for': limitedIp,
          authorization: 'Bearer codice-sbagliato-000000',
        },
      });
      statuses.push(response.status());
      if (attempt < 10) {
        expect(response.status(), 'tentativo ' + (attempt + 1) + ' respinto con 401').toBe(401);
        const body = await response.json();
        expect(String(body.error)).toBe('Codice di accesso non valido.');
      }
    }
    expect(statuses.slice(0, 10).every((status) => status === 401), 'primi dieci tentativi 401: ' + statuses.join(',')).toBe(true);
    expect(statuses[10], 'undicesimo tentativo limitato: ' + statuses.join(',')).toBe(429);
    expect(statuses[11], 'dodicesimo tentativo limitato: ' + statuses.join(',')).toBe(429);

    // Il limite e isolato: gli altri endpoint restano operativi.
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    const rating = await request.get('/api/ratings/' + KNOWN_VENUE, {
      headers: headersFor('rating-durante-limite', uniqueDeviceId()),
    });
    expect(rating.status()).toBe(200);

    // Un IP diverso e pulito puo ancora aprire la sessione con il token corretto.
    const clean = await request.post('/api/admin/session', {
      headers: {
        'x-forwarded-for': '198.51.100.24',
        authorization: 'Bearer ' + ADMIN_TOKEN,
      },
    });
    expect(clean.status(), 'accesso corretto da IP pulito').toBe(200);
    expect(clean.headers()['set-cookie'] ?? '').toContain('fsm_admin=1');
  });
});
