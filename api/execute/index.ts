import type { IncomingMessage, ServerResponse } from 'http';
import { handleExecute } from '../_lib/execution.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleExecute(req, res);
}
