const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const healthRouter = require('./routes/health');
const apiDocsRouter = require('./routes/apidocs');
const productsRouter = require('./routes/products');
const auth = require('./middleware/auth');

const app = express();

// Required when running behind a reverse proxy (Codespaces, ngrok, load balancers).
// Tells Express to trust the X-Forwarded-For header so express-rate-limit
// can correctly identify client IPs without throwing ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false })); // CSP off so Swagger UI assets load
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.LOG_LEVEL === 'debug' ? 'dev' : 'combined'));
}

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false }, // suppress proxy header warning — handled by trust proxy above
  message: { error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// Unauthenticated routes
app.use('/health', healthRouter);
app.use('/api-docs', apiDocsRouter);

// Authenticated routes
app.use('/products', auth, productsRouter);

app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

module.exports = app;
