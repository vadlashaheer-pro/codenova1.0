import type { IncomingMessage, ServerResponse } from 'http';
import { handleFounderSession } from '../_lib/founder.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleFounderSession(req, res);
}
