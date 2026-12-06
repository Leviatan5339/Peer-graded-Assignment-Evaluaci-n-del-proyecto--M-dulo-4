'use strict';
// Lee las variables en cada llamada para que las pruebas puedan cambiarlas.
module.exports = {
  isProd: () => process.env.NODE_ENV === 'production',
  isTest: () => process.env.NODE_ENV === 'test',
  secretKey: () => process.env.SECRET_KEY || 'clave-solo-para-desarrollo',
  baseUrl: () => process.env.HOST || `http://localhost:${process.env.PORT || 3000}`,
  googleEnabled: () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  facebookEnabled: () => Boolean(process.env.FACEBOOK_ID && process.env.FACEBOOK_SECRET)
};
