import type { IncomingMessage, ServerResponse } from 'http';
import { handleFounderVerify } from '../_lib/founder.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleFounderVerify(req, res);
}
