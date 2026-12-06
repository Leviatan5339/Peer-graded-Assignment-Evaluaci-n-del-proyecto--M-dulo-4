'use strict';
const mongoose = require('mongoose');

/**
 * Elige la base de datos segun el ambiente:
 *  - production -> MONGO_URI (Mongo Atlas, configurada en Heroku)
 *  - test       -> Mongo local, base red_bicicletas_test
 *  - desarrollo -> Mongo local, base red_bicicletas
 */
function getMongoUri() {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.MONGO_URI) {
      throw new Error('Falta la variable MONGO_URI en produccion (cadena de conexion de Mongo Atlas).');
    }
    return process.env.MONGO_URI;
  }
  if (process.env.NODE_ENV === 'test') {
    return process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/red_bicicletas_test';
  }
  return process.env.MONGO_URI_LOCAL || 'mongodb://127.0.0.1:27017/red_bicicletas';
}

async function connect() {
  const uri = getMongoUri();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const destino = process.env.NODE_ENV === 'production' ? 'Mongo Atlas (produccion)' : `Mongo local (${mongoose.connection.name})`;
  console.log(`[db] Conectado a ${destino}`);
  return mongoose.connection;
}

module.exports = { connect, getMongoUri };
