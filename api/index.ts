import { createApp } from '../src/server/app.ts';

/**
 * Vercel serverless entry point.
 *
 * `vercel.json` rewrites `/api/(.*)` here, so this function answers the same
 * `/api/v1/*` routes as the long-lived server. The built client in `dist/` is
 * served by Vercel's CDN instead of Express, so this app never touches it.
 */
const app = createApp();

export default app;
