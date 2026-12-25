/**
 * All supported formats, grouped for the UI.
 * `type` is either 'jsbarcode' or 'qrcode' to pick the right renderer.
 */
export const FORMATS = [
  { value: 'auto',        label: 'Auto-detect',    type: 'jsbarcode', numeric: false },
  // 2D
  { value: 'QR',          label: 'QR Code',         type: 'qrcode',    numeric: false },
  // EAN / UPC family
  { value: 'EAN13',       label: 'EAN-13',          type: 'jsbarcode', numeric: true },
  { value: 'EAN8',        label: 'EAN-8',           type: 'jsbarcode', numeric: true },
  { value: 'EAN5',        label: 'EAN-5',           type: 'jsbarcode', numeric: true },
  { value: 'EAN2',        label: 'EAN-2',           type: 'jsbarcode', numeric: true },
  { value: 'UPC',         label: 'UPC-A',           type: 'jsbarcode', numeric: true },
  { value: 'UPCE',        label: 'UPC-E',           type: 'jsbarcode', numeric: true },
  // Code family
  { value: 'CODE128',     label: 'Code 128',        type: 'jsbarcode', numeric: false },
  { value: 'CODE128A',    label: 'Code 128 A',      type: 'jsbarcode', numeric: false },
  { value: 'CODE128B',    label: 'Code 128 B',      type: 'jsbarcode', numeric: false },
  { value: 'CODE128C',    label: 'Code 128 C',      type: 'jsbarcode', numeric: true },
  { value: 'CODE39',      label: 'Code 39',         type: 'jsbarcode', numeric: false },
  { value: 'CODE93',      label: 'Code 93',         type: 'jsbarcode', numeric: false },
  // ITF
  { value: 'ITF14',       label: 'ITF-14',          type: 'jsbarcode', numeric: true },
  { value: 'ITF',         label: 'ITF (Interleaved 2 of 5)', type: 'jsbarcode', numeric: true },
  // MSI
  { value: 'MSI',         label: 'MSI',             type: 'jsbarcode', numeric: true },
  { value: 'MSI10',       label: 'MSI Mod 10',      type: 'jsbarcode', numeric: true },
  { value: 'MSI11',       label: 'MSI Mod 11',      type: 'jsbarcode', numeric: true },
  { value: 'MSI1010',     label: 'MSI Mod 10/10',   type: 'jsbarcode', numeric: true },
  { value: 'MSI1110',     label: 'MSI Mod 11/10',   type: 'jsbarcode', numeric: true },
  // Others
  { value: 'pharmacode',  label: 'Pharmacode',      type: 'jsbarcode', numeric: true },
  { value: 'codabar',     label: 'Codabar',         type: 'jsbarcode', numeric: false },
];

/** Look up a format entry by value. */
export function getFormat(value) {
  return FORMATS.find((f) => f.value === value) || FORMATS[0];
}

/** Is this format a QR code? */
export function isQR(format) {
  return getFormat(format).type === 'qrcode';
}

/** Does this format strictly accept digits only (for mobile inputMode="numeric")? */
export function isNumericFormat(format) {
  return Boolean(getFormat(format).numeric);
}

/**
 * Calculate EAN-13 check digit from 12 digits.
 */
export function calcEAN13CheckDigit(digits12) {
  if (digits12.length !== 12 || !/^\d{12}$/.test(digits12)) return null;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(digits12[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check.toString();
}

/**
 * Calculate EAN-8 check digit from 7 digits.
 */
export function calcEAN8CheckDigit(digits7) {
  if (digits7.length !== 7 || !/^\d{7}$/.test(digits7)) return null;
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    sum += parseInt(digits7[i], 10) * (i % 2 === 0 ? 3 : 1);
  }
  const check = (10 - (sum % 10)) % 10;
  return check.toString();
}

/**
 * Calculate UPC-A check digit from 11 digits.
 */
export function calcUPCACheckDigit(digits11) {
  if (digits11.length !== 11 || !/^\d{11}$/.test(digits11)) return null;
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    sum += parseInt(digits11[i], 10) * (i % 2 === 0 ? 3 : 1);
  }
  const check = (10 - (sum % 10)) % 10;
  return check.toString();
}

/**
 * Calculate ITF-14 check digit from 13 digits.
 */
export function calcITF14CheckDigit(digits13) {
  if (digits13.length !== 13 || !/^\d{13}$/.test(digits13)) return null;
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    sum += parseInt(digits13[i], 10) * (i % 2 === 0 ? 3 : 1);
  }
  const check = (10 - (sum % 10)) % 10;
  return check.toString();
}

const UPCE_EXPANSIONS = [
  'XX00000XXX',
  'XX10000XXX',
  'XX20000XXX',
  'XXX00000XX',
  'XXXX00000X',
  'XXXXX00005',
  'XXXXX00006',
  'XXXXX00007',
  'XXXXX00008',
  'XXXXX00009',
];

function calcUPCECheckDigit(middle6, numberSystem) {
  if (!/^\d{6}$/.test(middle6) || !/^[01]$/.test(numberSystem)) return null;
  const expansion = UPCE_EXPANSIONS[parseInt(middle6[5], 10)];
  let expanded = '';
  let idx = 0;
  for (let i = 0; i < expansion.length; i++) {
    expanded += expansion[i] === 'X' ? middle6[idx++] : expansion[i];
  }
  return calcUPCACheckDigit(numberSystem + expanded);
}

/**
 * Determine the JsBarcode format string from our format enum.
 * If 'auto', pick based on digit length.
 */
export function resolveFormat(digits, format) {
  if (format && format !== 'auto') return format;

  // Auto-detect from content
  if (/^\d{14}$/.test(digits)) return 'ITF14';
  if (/^\d{13}$/.test(digits)) return 'EAN13';
  if (/^\d{12}$/.test(digits)) return 'UPC';
  if (/^\d{8}$/.test(digits)) return 'EAN8';
  return 'CODE128';
}

const MSI_FORMATS = new Set(['MSI', 'MSI10', 'MSI11', 'MSI1010', 'MSI1110']);
// eslint-disable-next-line no-control-regex
const CODE128_RE = /^[\x00-\x7F\xC8-\xD3]+$/;
// eslint-disable-next-line no-control-regex
const CODE128A_RE = /^[\x00-\x5F\xC8-\xCF]+$/;
const CODE128B_RE = /^[\x20-\x7F\xC8-\xCF]+$/;
const CODE39_RE = /^[0-9A-Z\-. $/+%]+$/;
const CODE93_RE = /^[0-9A-Z\-. $/+%]+$/;
const CODABAR_BODY_RE = /^[0-9\-$:./+]+$/;
const CODABAR_WRAPPED_RE = /^[A-Da-d][0-9\-$:./+]+[A-Da-d]$/;

/**
 * Validates rawDigits against format, auto-appends check digits where the
 * user is one digit short, and returns a structured result for the UI.
 *
 * Returns:
 *   {
 *     normalized:     string | null  — null means "do not render"
 *     resolvedFormat: string | null
 *     status:         string         — informational message (blue)
 *     error:          string | null  — validation error (red)
 *   }
 */
export function getStatus(rawDigits, format) {
  const digits = rawDigits.trim();
  if (!digits) return { normalized: null, resolvedFormat: null, status: '', error: null };

  const onlyDigits = /^\d+$/.test(digits);

  function isValidCheck(fmt, full) {
    const payloadLen = { EAN13: 12, EAN8: 7, UPC: 11, ITF14: 13 }[fmt];
    if (!payloadLen || full.length !== payloadLen + 1) return false;
    let expected;
    if (fmt === 'EAN13') expected = calcEAN13CheckDigit(full.slice(0, 12));
    else if (fmt === 'EAN8') expected = calcEAN8CheckDigit(full.slice(0, 7));
    else if (fmt === 'ITF14') expected = calcITF14CheckDigit(full.slice(0, 13));
    else expected = calcUPCACheckDigit(full.slice(0, 11));
    return expected === full[payloadLen];
  }

  // ── Auto ────────────────────────────────────────────────────────────────
  if (format === 'auto') {
    if (onlyDigits) {
      if (digits.length === 13) {
        return isValidCheck('EAN13', digits)
          ? { normalized: digits, resolvedFormat: 'EAN13', status: 'Auto: detected EAN-13 (valid)', error: null }
          : { normalized: null,   resolvedFormat: 'EAN13', status: '', error: 'EAN-13: invalid check digit' };
      }
      if (digits.length === 12) {
        return isValidCheck('UPC', digits)
          ? { normalized: digits, resolvedFormat: 'UPC', status: 'Auto: detected UPC-A (valid)', error: null }
          : { normalized: null,   resolvedFormat: 'UPC', status: '',
              error: 'UPC-A: invalid check digit — select EAN-13 to auto-add a check digit' };
      }
      if (digits.length === 8) {
        return isValidCheck('EAN8', digits)
          ? { normalized: digits, resolvedFormat: 'EAN8', status: 'Auto: detected EAN-8 (valid)', error: null }
          : { normalized: null,   resolvedFormat: 'EAN8', status: '', error: 'EAN-8: invalid check digit' };
      }
      if (digits.length === 14) {
        return isValidCheck('ITF14', digits)
          ? { normalized: digits, resolvedFormat: 'ITF14', status: 'Auto: detected ITF-14 (valid)', error: null }
          : { normalized: null,   resolvedFormat: 'ITF14', status: '', error: 'ITF-14: invalid check digit' };
      }
    }
    if (!CODE128_RE.test(digits)) {
      return {
        normalized: null,
        resolvedFormat: 'CODE128',
        status: '',
        error: 'Code 128: ASCII characters only (switch to QR Code for Unicode or emoji)',
      };
    }
    // Partial numeric, alpha, or any other length → Code 128
    return { normalized: digits, resolvedFormat: 'CODE128', status: 'Auto: Code 128', error: null };
  }

  // ── EAN-13 ──────────────────────────────────────────────────────────────
  if (format === 'EAN13') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'EAN13', status: '', error: 'EAN-13: digits only' };
    if (digits.length === 12) {
      const check = calcEAN13CheckDigit(digits);
      return { normalized: digits + check, resolvedFormat: 'EAN13',
               status: `EAN-13: added check digit ${check}`, error: null };
    }
    if (digits.length === 13) {
      return isValidCheck('EAN13', digits)
        ? { normalized: digits, resolvedFormat: 'EAN13', status: 'EAN-13: valid', error: null }
        : { normalized: null,   resolvedFormat: 'EAN13', status: '', error: 'EAN-13: invalid check digit' };
    }
    if (digits.length > 13)
      return { normalized: null, resolvedFormat: 'EAN13', status: '', error: 'EAN-13: too many digits (max 13)' };
    return { normalized: null, resolvedFormat: 'EAN13',
             status: 'EAN-13: enter 12 digits (check digit auto-added) or 13', error: null };
  }

  // ── UPC-A ───────────────────────────────────────────────────────────────
  if (format === 'UPC') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'UPC', status: '', error: 'UPC-A: digits only' };
    if (digits.length === 11) {
      const check = calcUPCACheckDigit(digits);
      return { normalized: digits + check, resolvedFormat: 'UPC',
               status: `UPC-A: added check digit ${check}`, error: null };
    }
    if (digits.length === 12) {
      return isValidCheck('UPC', digits)
        ? { normalized: digits, resolvedFormat: 'UPC', status: 'UPC-A: valid', error: null }
        : { normalized: null,   resolvedFormat: 'UPC', status: '', error: 'UPC-A: invalid check digit' };
    }
    if (digits.length > 12)
      return { normalized: null, resolvedFormat: 'UPC', status: '', error: 'UPC-A: too many digits (max 12)' };
    return { normalized: null, resolvedFormat: 'UPC',
             status: 'UPC-A: enter 11 digits (check digit auto-added) or 12', error: null };
  }

  // ── EAN-8 ───────────────────────────────────────────────────────────────
  if (format === 'EAN8') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'EAN8', status: '', error: 'EAN-8: digits only' };
    if (digits.length === 7) {
      const check = calcEAN8CheckDigit(digits);
      return { normalized: digits + check, resolvedFormat: 'EAN8',
               status: `EAN-8: added check digit ${check}`, error: null };
    }
    if (digits.length === 8) {
      return isValidCheck('EAN8', digits)
        ? { normalized: digits, resolvedFormat: 'EAN8', status: 'EAN-8: valid', error: null }
        : { normalized: null,   resolvedFormat: 'EAN8', status: '', error: 'EAN-8: invalid check digit' };
    }
    if (digits.length > 8)
      return { normalized: null, resolvedFormat: 'EAN8', status: '', error: 'EAN-8: too many digits (max 8)' };
    return { normalized: null, resolvedFormat: 'EAN8',
             status: 'EAN-8: enter 7 digits (check digit auto-added) or 8', error: null };
  }

  // ── EAN-5 & EAN-2 ───────────────────────────────────────────────────────
  if (format === 'EAN5') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'EAN5', status: '', error: 'EAN-5: digits only' };
    if (digits.length === 5)
      return { normalized: digits, resolvedFormat: 'EAN5', status: 'EAN-5: valid', error: null };
    if (digits.length > 5)
      return { normalized: null, resolvedFormat: 'EAN5', status: '', error: 'EAN-5: must be exactly 5 digits' };
    return { normalized: null, resolvedFormat: 'EAN5', status: 'EAN-5: enter 5 digits', error: null };
  }

  if (format === 'EAN2') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'EAN2', status: '', error: 'EAN-2: digits only' };
    if (digits.length === 2)
      return { normalized: digits, resolvedFormat: 'EAN2', status: 'EAN-2: valid', error: null };
    if (digits.length > 2)
      return { normalized: null, resolvedFormat: 'EAN2', status: '', error: 'EAN-2: must be exactly 2 digits' };
    return { normalized: null, resolvedFormat: 'EAN2', status: 'EAN-2: enter 2 digits', error: null };
  }

  // ── UPC-E ───────────────────────────────────────────────────────────────
  if (format === 'UPCE') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'UPCE', status: '', error: 'UPC-E: digits only' };
    if (digits.length === 6)
      return { normalized: digits, resolvedFormat: 'UPCE', status: 'UPC-E: valid (6-digit payload)', error: null };
    if (digits.length === 7)
      return { normalized: null, resolvedFormat: 'UPCE', status: '', error: 'UPC-E: enter 6 or 8 digits (7 digits is ambiguous)' };
    if (digits.length === 8) {
      if (digits[0] !== '0' && digits[0] !== '1') {
        return { normalized: null, resolvedFormat: 'UPCE', status: '', error: 'UPC-E: 8-digit codes must start with 0 or 1' };
      }
      const expected = calcUPCECheckDigit(digits.slice(1, 7), digits[0]);
      return expected === digits[7]
        ? { normalized: digits, resolvedFormat: 'UPCE', status: 'UPC-E: valid', error: null }
        : { normalized: null, resolvedFormat: 'UPCE', status: '', error: 'UPC-E: invalid check digit' };
    }
    if (digits.length > 8)
      return { normalized: null, resolvedFormat: 'UPCE', status: '', error: 'UPC-E: too many digits (must be 6 or 8)' };
    return { normalized: null, resolvedFormat: 'UPCE', status: 'UPC-E: enter 6 or 8 digits', error: null };
  }

  // ── ITF-14 & ITF ────────────────────────────────────────────────────────
  if (format === 'ITF14') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'ITF14', status: '', error: 'ITF-14: digits only' };
    if (digits.length === 13) {
      const check = calcITF14CheckDigit(digits);
      return { normalized: digits + check, resolvedFormat: 'ITF14',
               status: `ITF-14: added check digit ${check}`, error: null };
    }
    if (digits.length === 14) {
      return isValidCheck('ITF14', digits)
        ? { normalized: digits, resolvedFormat: 'ITF14', status: 'ITF-14: valid', error: null }
        : { normalized: null, resolvedFormat: 'ITF14', status: '', error: 'ITF-14: invalid check digit' };
    }
    if (digits.length > 14)
      return { normalized: null, resolvedFormat: 'ITF14', status: '', error: 'ITF-14: too many digits (max 14)' };
    return { normalized: null, resolvedFormat: 'ITF14',
             status: 'ITF-14: enter 13 digits (check digit auto-added) or 14', error: null };
  }

  if (format === 'ITF') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'ITF', status: '', error: 'ITF: digits only' };
    if (digits.length % 2 !== 0)
      return { normalized: null, resolvedFormat: 'ITF', status: '', error: 'ITF: requires an even number of digits' };
    return { normalized: digits, resolvedFormat: 'ITF', status: '', error: null };
  }

  // ── Code 128 family ─────────────────────────────────────────────────────
  if (format === 'CODE128') {
    if (!CODE128_RE.test(digits))
      return { normalized: null, resolvedFormat: 'CODE128', status: '',
               error: 'Code 128: ASCII characters only (switch to QR Code for Unicode or emoji)' };
    return { normalized: digits, resolvedFormat: 'CODE128', status: '', error: null };
  }

  if (format === 'CODE128A') {
    if (!CODE128A_RE.test(digits))
      return { normalized: null, resolvedFormat: 'CODE128A', status: '',
               error: 'Code 128 A: uppercase letters, digits, and basic ASCII symbols only (no lowercase)' };
    return { normalized: digits, resolvedFormat: 'CODE128A', status: '', error: null };
  }

  if (format === 'CODE128B') {
    if (!CODE128B_RE.test(digits))
      return { normalized: null, resolvedFormat: 'CODE128B', status: '',
               error: 'Code 128 B: printable ASCII characters only' };
    return { normalized: digits, resolvedFormat: 'CODE128B', status: '', error: null };
  }

  if (format === 'CODE128C') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'CODE128C', status: '', error: 'Code 128 C: digits only' };
    if (digits.length % 2 !== 0)
      return { normalized: null, resolvedFormat: 'CODE128C', status: '', error: 'Code 128 C: requires an even number of digits' };
    return { normalized: digits, resolvedFormat: 'CODE128C', status: '', error: null };
  }

  // ── Code 39 & Code 93 ───────────────────────────────────────────────────
  if (format === 'CODE39') {
    const upper = digits.toUpperCase();
    if (!CODE39_RE.test(upper))
      return { normalized: null, resolvedFormat: 'CODE39', status: '',
               error: 'Code 39: letters A–Z, digits 0–9, space, and - . $ / + % only' };
    return { normalized: upper, resolvedFormat: 'CODE39', status: '', error: null };
  }

  if (format === 'CODE93') {
    if (!CODE93_RE.test(digits))
      return { normalized: null, resolvedFormat: 'CODE93', status: '',
               error: 'Code 93: uppercase A–Z, digits 0–9, space, and - . $ / + % only' };
    return { normalized: digits, resolvedFormat: 'CODE93', status: '', error: null };
  }

  // ── MSI family ──────────────────────────────────────────────────────────
  if (MSI_FORMATS.has(format)) {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: format, status: '',
               error: `${getFormat(format).label}: digits only` };
    return { normalized: digits, resolvedFormat: format, status: '', error: null };
  }

  // ── Pharmacode ──────────────────────────────────────────────────────────
  if (format === 'pharmacode') {
    if (!onlyDigits)
      return { normalized: null, resolvedFormat: 'pharmacode', status: '',
               error: 'Pharmacode: whole numbers only (3–131070)' };
    const value = Number(digits);
    if (!Number.isSafeInteger(value) || value < 3 || value > 131070)
      return { normalized: null, resolvedFormat: 'pharmacode', status: '',
               error: 'Pharmacode: must be a whole number from 3 to 131070' };
    return { normalized: digits, resolvedFormat: 'pharmacode', status: '', error: null };
  }

  // ── Codabar ─────────────────────────────────────────────────────────────
  if (format === 'codabar') {
    if (!CODABAR_BODY_RE.test(digits) && !CODABAR_WRAPPED_RE.test(digits))
      return { normalized: null, resolvedFormat: 'codabar', status: '',
               error: 'Codabar: digits 0–9 and - $ : / . + only (optionally wrapped in A–D)' };
    return { normalized: digits, resolvedFormat: 'codabar', status: '', error: null };
  }

  // ── QR Code ─────────────────────────────────────────────────────────────
  if (format === 'QR') {
    return { normalized: digits, resolvedFormat: 'QR', status: '', error: null };
  }

  return { normalized: digits, resolvedFormat: format, status: '', error: null };
}

/**
 * Shift a barcode by `delta` steps in the numeric sequence.
 * For EAN/UPC formats the payload (all digits except the check digit) is
 * incremented and the check digit is recalculated automatically.
 * For other purely-numeric formats the whole string is treated as the number.
 * Returns null when the shift is not applicable or would overflow/underflow.
 */
function _shiftSequence(digits, format, delta) {
  const resolved = resolveFormat(digits, format);

  if (resolved === 'EAN13' && /^\d{13}$/.test(digits)) {
    const next = BigInt(digits.slice(0, 12)) + delta;
    if (next < 0n) return null;
    const nextStr = next.toString().padStart(12, '0');
    if (nextStr.length !== 12) return null;
    const check = calcEAN13CheckDigit(nextStr);
    return check !== null ? nextStr + check : null;
  }

  if (resolved === 'EAN8' && /^\d{8}$/.test(digits)) {
    const next = BigInt(digits.slice(0, 7)) + delta;
    if (next < 0n) return null;
    const nextStr = next.toString().padStart(7, '0');
    if (nextStr.length !== 7) return null;
    const check = calcEAN8CheckDigit(nextStr);
    return check !== null ? nextStr + check : null;
  }

  if (resolved === 'UPC' && /^\d{12}$/.test(digits)) {
    const next = BigInt(digits.slice(0, 11)) + delta;
    if (next < 0n) return null;
    const nextStr = next.toString().padStart(11, '0');
    if (nextStr.length !== 11) return null;
    const check = calcUPCACheckDigit(nextStr);
    return check !== null ? nextStr + check : null;
  }

  if (/^\d+$/.test(digits)) {
    const next = BigInt(digits) + delta;
    if (next < 0n) return null;
    const nextStr = next.toString().padStart(digits.length, '0');
    if (nextStr.length > digits.length) return null; // overflow
    return nextStr;
  }

  return null;
}

/**
 * Returns the next barcode in the numeric sequence.
 * For EAN/UPC the check digit is recalculated automatically.
 * Returns null if not applicable.
 */
export function nextInSequence(digits, format) {
  return _shiftSequence(digits, format, 1n);
}

/**
 * Returns the previous barcode in the numeric sequence.
 * Returns null if not applicable or would go below zero.
 */
export function prevInSequence(digits, format) {
  return _shiftSequence(digits, format, -1n);
}

/**
 * Normalize digits: auto-append check digits for EAN/UPC when the user
 * types one digit short.
 */
export function normalizeDigits(digits, format) {
  const resolved = resolveFormat(digits, format);

  // EAN-13: 12 digits → add check digit
  if (resolved === 'EAN13' && digits.length === 12 && /^\d{12}$/.test(digits)) {
    return digits + calcEAN13CheckDigit(digits);
  }
  // EAN-8: 7 digits → add check digit
  if (resolved === 'EAN8' && digits.length === 7 && /^\d{7}$/.test(digits)) {
    return digits + calcEAN8CheckDigit(digits);
  }
  // UPC-A: 11 digits → add check digit
  if (resolved === 'UPC' && digits.length === 11 && /^\d{11}$/.test(digits)) {
    return digits + calcUPCACheckDigit(digits);
  }
  // ITF-14: 13 digits → add check digit
  if (resolved === 'ITF14' && digits.length === 13 && /^\d{13}$/.test(digits)) {
    return digits + calcITF14CheckDigit(digits);
  }

  return digits;
}
