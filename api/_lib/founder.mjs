import crypto from 'crypto';
import { checkRateLimit, readJsonBody, requireMethod, sendJson } from './http.mjs';

export const FOUNDER_DEDICATION = {
  name: 'MR. SHAREEF',
  title: 'FOUNDER OF APPLOGIC',
  badge: 'Exclusive Tribute Edition',
  welcomeLine: 'Welcome to Your Exclusive Experience.',
  message:
    'This exclusive experience is dedicated to Mr. Shareef, Founder of AppLogic. A celebration of creativity, innovation, leadership and the endless possibilities of technology.',
};

function getConfiguredFounderCode() {
  const envCode = process.env.FOUNDER_ACCESS_CODE?.trim();
  return envCode && envCode.length > 0 ? envCode : '242464';
}

function getFounderSessionSecret() {
  const envSecret = process.env.FOUNDER_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length > 0) return envSecret;
  // Deterministic fallback keeps verified sessions valid across stateless Vercel cold starts
  return crypto
    .createHash('sha256')
    .update(`codenova-exclusive-session-v1:${getConfiguredFounderCode()}`, 'utf8')
    .digest('hex');
}

function timingSafeCodeMatch(candidate, expected) {
  const hashA = crypto.createHash('sha256').update(String(candidate), 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(String(expected), 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function signFounderToken() {
  const payload = Buffer.from(
    JSON.stringify({
      edition: 'founder',
      iat: Date.now(),
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getFounderSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyFounderToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getFounderSessionSecret())
    .update(payload)
    .digest('base64url');
  return timingSafeCodeMatch(sig, expectedSig);
}

export async function handleFounderVerify(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const allowed = checkRateLimit(req, res, {
    maxRequests: 10,
    bucketPrefix: 'founder_verify',
    windowMs: 5 * 60_000,
    customMessage: 'Too many access-code attempts. Please wait a few minutes and try again.',
  });
  if (!allowed) return;

  let body;
  try {
    body = await readJsonBody(req, 16 * 1024);
  } catch (err) {
    sendJson(res, err?.statusCode || 400, {
      verified: false,
      error: err?.message || 'Invalid request payload.',
    });
    return;
  }

  const rawCode = typeof body?.code === 'string' ? body.code.trim() : '';
  if (!rawCode || rawCode.length > 64) {
    sendJson(res, 401, {
      verified: false,
      error: "That isn't the right code. Please try again.",
    });
    return;
  }

  const expectedCode = getConfiguredFounderCode();
  if (!timingSafeCodeMatch(rawCode, expectedCode)) {
    sendJson(res, 401, {
      verified: false,
      error: "That isn't the right code. Please try again.",
    });
    return;
  }

  sendJson(res, 200, {
    verified: true,
    token: signFounderToken(),
    dedication: FOUNDER_DEDICATION,
  });
}

export async function handleFounderSession(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const authHeader = typeof req?.headers?.authorization === 'string' ? req.headers.authorization : '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!verifyFounderToken(token)) {
    sendJson(res, 401, { verified: false });
    return;
  }

  sendJson(res, 200, {
    verified: true,
    dedication: FOUNDER_DEDICATION,
  });
}
