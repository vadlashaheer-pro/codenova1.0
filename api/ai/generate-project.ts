import type { IncomingMessage, ServerResponse } from 'http';
import { handleAiGenerateProject } from '../_lib/ai.mjs';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return handleAiGenerateProject(req, res);
}
