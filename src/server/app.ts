import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { apiRouter } from './routes.ts';

/**
 * Builds the Express app without binding a port or serving the client bundle.
 *
 * Two callers: `server.ts` (long-lived process on Render, a VPS or locally, which
 * adds the Vite middleware or the built `dist/` on top) and `api/index.ts` (the
 * Vercel serverless entry point, where the CDN serves `dist/` and this app only
 * answers `/api/*`).
 */
export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false, // the app is also embedded as a preview inside partner dashboards
    }),
  );

  // The raw bytes are kept alongside the parsed body: provider webhooks sign the
  // exact request body (XPay signs `${timestamp}.${rawBody}`), and re-serialising
  // parsed JSON changes whitespace and key order, which breaks the HMAC.
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(buf);
      },
    }),
  );
  app.use('/api/v1', apiRouter);

  // Unknown API paths answer JSON. Without this the SPA catch-all in server.ts
  // answers index.html with a 200, so a typo or a stale health-check path looks
  // healthy to monitoring.
  app.use('/api', (req: Request, res: Response) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: `No API route for ${req.method} ${req.originalUrl}.` },
    });
  });

  // Malformed JSON and other API errors must answer JSON, not Express' HTML page.
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = (err as { status?: number; statusCode?: number }).status
      ?? (err as { statusCode?: number }).statusCode
      ?? 500;
    if (status === 400) {
      res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Request body is not valid JSON.' },
      });
      return;
    }
    console.error('Unhandled API error:', err);
    res.status(status).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' } });
  });

  return app;
}
