import type { IncomingMessage, ServerResponse } from 'http';
import { handleExecuteBatch } from '../_lib/execution.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleExecuteBatch(req, res);
}
