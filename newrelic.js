'use strict';
require('dotenv').config({ quiet: true });

/**
 * Configuracion de New Relic. El agente solo se activa si existe
 * NEW_RELIC_LICENSE_KEY (en Heroku); en local queda apagado y no estorba.
 */
exports.config = {
  app_name: [process.env.NEW_RELIC_APP_NAME || 'red-bicicletas'],
  license_key: process.env.NEW_RELIC_LICENSE_KEY || '',
  agent_enabled: Boolean(process.env.NEW_RELIC_LICENSE_KEY) && process.env.NODE_ENV !== 'test',
  logging: { level: 'info', filepath: 'stdout' },
  allow_all_headers: true,
  attributes: {
    exclude: [
      'request.headers.cookie',
      'request.headers.authorization',
      'request.headers.x-access-token',
      'response.headers.set-cookie*'
    ]
  }
};
