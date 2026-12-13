import type { IncomingMessage, ServerResponse } from 'http';
import { handleAiAssist } from '../_lib/ai.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleAiAssist(req, res);
}
