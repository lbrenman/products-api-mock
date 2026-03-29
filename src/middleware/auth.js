/**
 * Auth middleware — mode controlled by AUTH_MODE env var:
 *
 *   apikey (default) — validates x-api-key header against API_KEY env var
 *   none             — no authentication, all requests allowed (development only)
 */
function auth(req, res, next) {
  const mode = process.env.AUTH_MODE || 'apikey';

  switch (mode) {
    case 'none':
      return next();

    case 'apikey': {
      const key = req.headers['x-api-key'];
      if (!key) {
        return res.status(401).json({ error: 'Missing x-api-key header' });
      }
      if (key !== process.env.API_KEY) {
        return res.status(401).json({ error: 'Invalid API key' });
      }
      return next();
    }

    default:
      return res.status(401).json({ error: `Unsupported AUTH_MODE: ${mode}` });
  }
}

module.exports = auth;
