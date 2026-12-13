// Shared HTTP, telemetry, JSON body parsing, and rate-limiting utilities
// Compatible with both Vercel Serverless Functions (Node.js) and local Express server.

export const serverMetrics = {
  startedAt: new Date().toISOString(),
  totalExecutions: 0,
  failedExecutions: 0,
  totalAiRequests: 0,
  failedAiRequests: 0,
  recentErrors: [],
  rateLimitHits: 0,
};

export function recordError(endpoint, message, languageId) {
  serverMetrics.recentErrors.unshift({
    timestamp: new Date().toISOString(),
    endpoint,
    message: String(message || 'Unknown error').slice(0, 300),
    languageId,
  });
  if (serverMetrics.recentErrors.length > 40) {
    serverMetrics.recentErrors.pop();
  }
}

export function getClientIp(req) {
  const xff = req?.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff.length > 0) {
    return String(xff[0]).split(',')[0].trim();
  }
  const realIp = req?.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req?.socket?.remoteAddress || 'unknown';
}

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  if (res.writableEnded) return;
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.end(JSON.stringify(payload));
}

export function requireMethod(req, res, allowedMethods) {
  const method = String(req?.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', [...allowedMethods, 'OPTIONS'].join(', '));
    res.end();
    return false;
  }
  if (!allowedMethods.includes(method)) {
    sendJson(
      res,
      405,
      { error: `Method ${method} is not allowed on this endpoint.` },
      { Allow: allowedMethods.join(', ') }
    );
    return false;
  }
  return true;
}

export async function readJsonBody(req, maxBytes = 512 * 1024) {
  // Vercel and Express (with express.json) often pre-parse req.body
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      return req.body;
    }
    const rawStr = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    if (Buffer.byteLength(rawStr, 'utf8') > maxBytes) {
      const err = new Error('Request payload exceeds maximum allowed size.');
      err.statusCode = 413;
      throw err;
    }
    if (!rawStr.trim()) return {};
    try {
      return JSON.parse(rawStr);
    } catch {
      const err = new Error('Invalid JSON request payload.');
      err.statusCode = 400;
      throw err;
    }
  }

  // Fallback for raw Node.js IncomingMessage streams
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        settled = true;
        const err = new Error('Request payload exceeds maximum allowed size.');
        err.statusCode = 413;
        reject(err);
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON request payload.');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

export function getQueryParam(req, name) {
  if (req?.query && req.query[name] !== undefined) {
    const val = req.query[name];
    return Array.isArray(val) ? String(val[0]) : String(val);
  }
  try {
    const parsed = new URL(req?.url || '/', 'http://localhost');
    return parsed.searchParams.get(name);
  } catch {
    return null;
  }
}

const rateBuckets = new Map();

export function checkRateLimit(req, res, { maxRequests, bucketPrefix, windowMs = 60_000, customMessage }) {
  const ip = getClientIp(req);
  const key = `${bucketPrefix}:${ip}`;
  const now = Date.now();

  let bucket = rateBuckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    rateBuckets.set(key, bucket);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

  // Periodic cleanup to keep memory bounded
  if (rateBuckets.size > 2000) {
    for (const [k, b] of rateBuckets.entries()) {
      if (b.timestamps.length === 0 || now - b.timestamps[b.timestamps.length - 1] > windowMs) {
        rateBuckets.delete(k);
      }
    }
  }

  if (bucket.timestamps.length >= maxRequests) {
    serverMetrics.rateLimitHits += 1;
    sendJson(res, 429, {
      error:
        customMessage ||
        `Rate limit exceeded (${maxRequests} requests per ${Math.round(windowMs / 1000)}s). Please wait briefly before retrying.`,
    });
    return false;
  }

  bucket.timestamps.push(now);
  return true;
}

export function isSafeRelativeFilePath(filePath) {
  if (!filePath || typeof filePath !== 'string' || filePath.length > 160) return false;
  if (filePath.startsWith('/') || filePath.startsWith('\\') || filePath.includes('..')) return false;
  if (filePath.includes('\0')) return false;
  return /^[a-zA-Z0-9._\-/]+$/.test(filePath);
}
