'use strict';
const router = require('express').Router();
const passport = require('passport');
const Usuario = require('../../models/usuario');
const config = require('../../config');
const { firmarToken } = require('../../middleware/auth');

const datosUsuario = (u) => ({ id: u.id, nombre: u.nombre, email: u.email });

// POST /api/auth/authenticate  { email, password } -> JWT
router.post('/authenticate', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase();
    const usuario = await Usuario.findOne({ email });
    if (!usuario || !(await usuario.validPassword(req.body.password))) {
      return res.status(401).json({ status: 'error', message: 'Email o password incorrectos.' });
    }
    if (!usuario.verificado) {
      return res.status(401).json({ status: 'error', message: 'La cuenta aun no esta verificada.' });
    }
    return res.json({ status: 'ok', message: 'Usuario autenticado.', data: { usuario: datosUsuario(usuario), token: firmarToken(usuario) } });
  } catch (err) { return next(err); }
});

function facebookConfigurado(req, res, next) {
  if (config.facebookEnabled()) return next();
  return res.status(503).json({ status: 'error', message: 'Login con Facebook no configurado (faltan FACEBOOK_ID y FACEBOOK_SECRET).' });
}

// POST /api/auth/facebook_token  { access_token } -> valida el token con Facebook y devuelve nuestro JWT.
// Si Facebook rechaza el token, passport responde 401 y nunca llega al handler.
router.post('/facebook_token', facebookConfigurado, passport.authenticate('facebook-token', { session: false }), (req, res) => {
  res.json({ status: 'ok', message: 'Token de Facebook valido.', data: { usuario: datosUsuario(req.user), token: firmarToken(req.user) } });
});

module.exports = router;
