import { handleRequest } from './router';
import { Env } from './types/env';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return handleRequest(request, env);
  },
};
