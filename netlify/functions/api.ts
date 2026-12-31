import { handleApiRequest } from '../../server/apiCore';

/**
 * Netlify Functions v2 entrypoint handling all /api/* routes when
 * deployed on Netlify. Uses stateless HMAC-signed session tokens so
 * admin login works reliably across serverless invocations.
 */
export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  let parsedBody: unknown = undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const rawText = await request.text();
      if (rawText.trim().length > 0) {
        try {
          parsedBody = JSON.parse(rawText);
        } catch {
          return new Response(
            JSON.stringify({ error: 'Invalid JSON request body.' }),
            {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            }
          );
        }
      }
    }
  }

  const clientIp =
    request.headers.get('x-nf-client-connection-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  try {
    const result = await handleApiRequest({
      method,
      pathname: url.pathname,
      authorization: request.headers.get('authorization') || undefined,
      clientIp,
      body: parsedBody,
    });

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: {
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Netlify function API error:', err);
    return new Response(
      JSON.stringify({ error: 'Unexpected server error. Please try again.' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

export const config = {
  path: '/api/*',
};
