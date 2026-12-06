'use strict';
const jwt = require('jsonwebtoken');
const config = require('../config');

/** Rutas web: sin sesion -> redirige al login. */
function loggedIn(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  return res.redirect('/login');
}

/** Rutas de la API: exige el header x-access-token con un JWT valido. */
function verifyToken(req, res, next) {
  const token = req.headers['x-access-token'];
  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Falta el header x-access-token.' });
  }
  jwt.verify(token, config.secretKey(), (err, decoded) => {
    if (err) return res.status(401).json({ status: 'error', message: 'Token invalido o vencido.' });
    req.userId = decoded.id;
    return next();
  });
}

function firmarToken(usuario) {
  return jwt.sign({ id: usuario.id }, config.secretKey(), { expiresIn: '7d' });
}

module.exports = { loggedIn, verifyToken, firmarToken };
