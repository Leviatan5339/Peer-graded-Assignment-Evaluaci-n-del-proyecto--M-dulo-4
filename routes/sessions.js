'use strict';
const router = require('express').Router();
const passport = require('passport');
const Usuario = require('../models/usuario');
const Token = require('../models/token');
const config = require('../config');

function flash(req, type, text) { req.session.flash = { type, text }; }

// ---------- Login / logout ----------
router.get('/login', (req, res) => {
  const mensajes = req.session.messages || [];
  req.session.messages = [];
  res.render('session/login', { title: 'Iniciar sesion', error: mensajes[mensajes.length - 1], googleEnabled: config.googleEnabled() });
});

router.post('/login', passport.authenticate('local', {
  successRedirect: '/bicicletas',
  failureRedirect: '/login',
  failureMessage: true
}));

router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    flash(req, 'ok', 'Cerraste sesion.');
    return res.redirect('/login');
  });
});

// ---------- Login con Google ----------
function googleConfigurado(req, res, next) {
  if (config.googleEnabled()) return next();
  return res.status(503).render('error', { mensaje: 'El login con Google no esta configurado (faltan GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET).' });
}

router.get('/auth/google', googleConfigurado, passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get('/auth/google/callback', googleConfigurado, passport.authenticate('google', {
  successRedirect: '/bicicletas',
  failureRedirect: '/login',
  failureMessage: true
}));

// ---------- Verificacion de email ----------
router.get('/token/confirmation/:token', async (req, res, next) => {
  try {
    const token = await Token.findOne({ token: req.params.token });
    if (!token) {
      return res.status(400).render('error', { mensaje: 'El link de verificacion no es valido o ya vencio.' });
    }
    const usuario = await Usuario.findById(token._userId);
    if (!usuario) return res.status(400).render('error', { mensaje: 'No existe el usuario de este link.' });
    usuario.verificado = true;
    await usuario.save();
    flash(req, 'ok', 'Cuenta verificada. Ya puedes iniciar sesion.');
    return res.redirect('/login');
  } catch (err) { return next(err); }
});

// ---------- Recuperar password ----------
router.get('/forgotPassword', (req, res) => res.render('session/forgotPassword', { title: 'Recuperar password' }));

router.post('/forgotPassword', async (req, res, next) => {
  try {
    const usuario = await Usuario.findOne({ email: String(req.body.email || '').toLowerCase() });
    let previewUrl = null;
    if (usuario) previewUrl = (await usuario.enviarEmailResetPassword()).previewUrl;
    // Mismo mensaje exista o no el email, para no revelar quien esta registrado.
    res.render('session/forgotPasswordMensaje', { title: 'Revisa tu email', previewUrl });
  } catch (err) { next(err); }
});

async function usuarioPorTokenReset(token) {
  return Usuario.findOne({ passwordResetToken: token, passwordResetTokenExpires: { $gt: new Date() } });
}

router.get('/resetPassword/:token', async (req, res, next) => {
  try {
    const usuario = await usuarioPorTokenReset(req.params.token);
    if (!usuario) return res.status(400).render('error', { mensaje: 'El link para cambiar el password no es valido o ya vencio.' });
    return res.render('session/resetPassword', { title: 'Nuevo password', token: req.params.token });
  } catch (err) { return next(err); }
});

router.post('/resetPassword/:token', async (req, res, next) => {
  try {
    const usuario = await usuarioPorTokenReset(req.params.token);
    if (!usuario) return res.status(400).render('error', { mensaje: 'El link para cambiar el password no es valido o ya vencio.' });
    const { password, confirm_password: confirmacion } = req.body;
    if (!password || password.length < 6 || password !== confirmacion) {
      return res.status(400).render('session/resetPassword', {
        title: 'Nuevo password', token: req.params.token,
        error: 'El password debe tener al menos 6 caracteres y coincidir con la confirmacion.'
      });
    }
    usuario.password = password;
    usuario.passwordResetToken = undefined;
    usuario.passwordResetTokenExpires = undefined;
    await usuario.save();
    flash(req, 'ok', 'Password actualizado. Inicia sesion con el nuevo.');
    return res.redirect('/login');
  } catch (err) { return next(err); }
});

module.exports = router;
