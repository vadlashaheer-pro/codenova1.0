import type { IncomingMessage, ServerResponse } from 'http';
import { handleSystemStatus } from '../_lib/execution.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleSystemStatus(req, res);
}
