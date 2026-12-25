import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import JsBarcode from 'jsbarcode';
import {
  FORMATS,
  getStatus,
  isNumericFormat,
  normalizeDigits,
} from '../src/services/barcode.js';

describe('barcode format metadata', () => {
  it('lists 22 creatable formats plus auto', () => {
    assert.equal(FORMATS.length, 23);
    assert.equal(FORMATS.filter((f) => f.value !== 'auto').length, 22);
  });

  it('marks numeric inputMode only for strictly numeric formats', () => {
    const textFormats = ['auto', 'QR', 'CODE128', 'CODE128A', 'CODE128B', 'CODE39', 'CODE93', 'codabar'];
    const numericFormats = [
      'EAN13', 'EAN8', 'EAN5', 'EAN2', 'UPC', 'UPCE', 'CODE128C',
      'ITF14', 'ITF', 'MSI', 'MSI10', 'MSI11', 'MSI1010', 'MSI1110', 'pharmacode',
    ];
    for (const fmt of textFormats) {
      assert.equal(isNumericFormat(fmt), false, `${fmt} should use text inputMode`);
    }
    for (const fmt of numericFormats) {
      assert.equal(isNumericFormat(fmt), true, `${fmt} should use numeric inputMode`);
    }
  });
});

describe('explicit symbology validation', () => {
  const validCases = [
    ['EAN13', '4006381333931', '4006381333931'],
    ['EAN13', '400638133393', '4006381333931'],
    ['EAN8', '96385074', '96385074'],
    ['EAN8', '9638507', '96385074'],
    ['EAN5', '12345', '12345'],
    ['EAN2', '42', '42'],
    ['UPC', '036000291452', '036000291452'],
    ['UPC', '03600029145', '036000291452'],
    ['UPCE', '012345', '012345'],
    ['UPCE', '01234565', '01234565'],
    ['CODE128', 'BOX-1234', 'BOX-1234'],
    ['CODE128A', 'BOX-1234', 'BOX-1234'],
    ['CODE128B', 'Box-1234', 'Box-1234'],
    ['CODE128C', '123456', '123456'],
    ['CODE39', 'shelf-42', 'SHELF-42'],
    ['CODE93', 'LOT93', 'LOT93'],
    ['ITF14', '1001234500001', '10012345000017'],
    ['ITF14', '10012345000017', '10012345000017'],
    ['ITF', '123456', '123456'],
    ['MSI', '12345', '12345'],
    ['MSI10', '12345', '12345'],
    ['MSI11', '12345', '12345'],
    ['MSI1010', '12345', '12345'],
    ['MSI1110', '12345', '12345'],
    ['pharmacode', '1234', '1234'],
    ['codabar', '40156', '40156'],
    ['codabar', 'A40156B', 'A40156B'],
  ];

  for (const [format, input, expected] of validCases) {
    it(`accepts valid ${format} (${input}) and encodes in JsBarcode`, () => {
      const result = getStatus(input, format);
      assert.equal(result.error, null);
      assert.equal(result.normalized, expected);
      assert.equal(normalizeDigits(input, format), format === 'CODE39' ? input : expected);
      const out = {};
      assert.doesNotThrow(() => JsBarcode(out, result.normalized, { format }));
    });
  }

  const invalidCases = [
    ['EAN13', '4006381333932', /check digit/i],
    ['EAN8', '96385075', /check digit/i],
    ['EAN5', '123456', /5 digits/i],
    ['EAN5', '12A45', /digits only/i],
    ['EAN2', '123', /2 digits/i],
    ['UPC', '036000291453', /check digit/i],
    ['UPCE', '1234567', /ambiguous/i],
    ['UPCE', '21234565', /start with 0 or 1/i],
    ['UPCE', '01234567', /check digit/i],
    ['CODE128', 'héllo🎉', /ASCII/i],
    ['auto', 'héllo🎉', /ASCII/i],
    ['CODE128A', 'abc', /no lowercase/i],
    ['CODE128B', 'line\nbreak', /printable ASCII/i],
    ['CODE128C', '123', /even/i],
    ['CODE128C', '12A4', /digits only/i],
    ['CODE39', 'BAD@CHAR', /Code 39/i],
    ['CODE93', 'lowercase', /uppercase/i],
    ['ITF14', '10012345000018', /check digit/i],
    ['auto', '10012345000018', /ITF-14.*check digit/i],
    ['ITF', '123', /even/i],
    ['MSI', '12AB', /digits only/i],
    ['MSI10', '12AB', /digits only/i],
    ['pharmacode', '2', /3 to 131070/i],
    ['pharmacode', '131071', /3 to 131070/i],
    ['pharmacode', '12abc', /whole numbers/i],
    ['codabar', 'HELLO', /Codabar/i],
    ['codabar', 'A123E', /Codabar/i],
  ];

  for (const [format, input, pattern] of invalidCases) {
    it(`rejects invalid ${format} (${JSON.stringify(input)})`, () => {
      const result = getStatus(input, format);
      assert.equal(result.normalized, null);
      assert.match(result.error || '', pattern);
    });
  }
});

describe('service worker install without /website-analytics.js', () => {
  it('succeeds even when /website-analytics.js is blocked and excludes it from precache', async () => {
    const swCode = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
    const listeners = {};
    const added = [];
    const putUrls = [];

    const mockCache = {
      async add(url) {
        if (url.includes('website-analytics')) {
          throw new TypeError('Failed to fetch (blocked by adblocker)');
        }
        added.push(url);
      },
      async put(url) {
        putUrls.push(url);
      },
    };

    const html = [
      '<!doctype html><html><head>',
      '<link rel="manifest" href="/manifest.json" />',
      '<link rel="apple-touch-icon" href="/icon-192.png" />',
      '<script type="module" src="/assets/index-abc.js"></script>',
      '<link rel="stylesheet" href="/assets/index-abc.css">',
      '<script defer src="/website-analytics.js" referrerpolicy="origin"></script>',
      '</head><body></body></html>',
    ].join('');

    const context = {
      URL,
      Promise,
      caches: {
        async open() { return mockCache; },
        async keys() { return []; },
        async delete() { return true; },
        async match() { return undefined; },
      },
      fetch: async (url) => {
        if (url === '/') {
          return {
            ok: true,
            clone() {
              return { text: async () => html };
            },
          };
        }
        throw new Error(`Unexpected fetch: ${url}`);
      },
      self: {
        location: { origin: 'https://barcoder.joshsalway.com' },
        addEventListener(type, fn) { listeners[type] = fn; },
        skipWaiting() {},
        clients: { claim: async () => {} },
      },
    };

    vm.runInNewContext(swCode, context);
    assert.equal(typeof listeners.install, 'function');

    let installPromise;
    listeners.install({ waitUntil(p) { installPromise = p; } });
    await installPromise;

    assert.ok(added.includes('/assets/index-abc.js'));
    assert.ok(added.includes('/assets/index-abc.css'));
    assert.ok(!added.includes('/website-analytics.js'));
    assert.ok(putUrls.includes('/'));

    // Fetch handler should bypass /website-analytics.js completely
    let responded = false;
    listeners.fetch({
      request: { method: 'GET', url: 'https://barcoder.joshsalway.com/website-analytics.js' },
      waitUntil() {},
      respondWith() { responded = true; },
    });
    assert.equal(responded, false);
  });
});
