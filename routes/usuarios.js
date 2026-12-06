'use strict';
const router = require('express').Router();
const Usuario = require('../models/usuario');
const { loggedIn } = require('../middleware/auth');

router.get('/create', (req, res) => res.render('usuarios/create', { title: 'Registro', errors: {}, usuario: {} }));

router.post('/create', async (req, res, next) => {
  const { nombre, email, password, confirm_password: confirmacion } = req.body;
  const usuario = { nombre, email };
  if (!password || password.length < 6 || password !== confirmacion) {
    return res.status(400).render('usuarios/create', {
      title: 'Registro', usuario,
      errors: { password: { message: 'El password debe tener al menos 6 caracteres y coincidir con la confirmacion.' } }
    });
  }
  try {
    const nuevo = await Usuario.create({ nombre, email, password });
    const resultado = await nuevo.enviarEmailBienvenida();
    return res.render('usuarios/mensaje', { title: 'Revisa tu email', email: nuevo.email, previewUrl: resultado.previewUrl, enviado: resultado.enviado });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).render('usuarios/create', { title: 'Registro', usuario, errors: err.errors });
    }
    if (err.code === 11000) {
      return res.status(400).render('usuarios/create', { title: 'Registro', usuario, errors: { email: { message: 'Ya existe un usuario con ese email.' } } });
    }
    return next(err);
  }
});

router.get('/', loggedIn, async (req, res, next) => {
  try {
    const usuarios = await Usuario.find().sort({ nombre: 1 });
    res.render('usuarios/list', { title: 'Usuarios', usuarios });
  } catch (err) { next(err); }
});

module.exports = router;
