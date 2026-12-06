'use strict';
const app = require('../app');
const { connect } = require('../config/database');

const port = process.env.PORT || 3000;

connect()
  .then(() => app.listen(port, () => console.log(`[app] Escuchando en el puerto ${port} (NODE_ENV=${process.env.NODE_ENV || 'development'})`)))
  .catch((err) => {
    console.error('[app] No se pudo iniciar:', err.message);
    process.exit(1);
  });
