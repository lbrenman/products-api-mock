require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[${process.env.NODE_ENV || 'development'}] Products API running on port ${PORT}`);
  console.log(`Auth mode: ${process.env.AUTH_MODE || 'apikey'}`);
  console.log(`Data mode: ${process.env.DATA_MODE || 'mock'}`);
});
