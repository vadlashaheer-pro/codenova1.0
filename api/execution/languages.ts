import type { IncomingMessage, ServerResponse } from 'http';
import { handleExecutionLanguages } from '../_lib/execution.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleExecutionLanguages(req, res);
}
