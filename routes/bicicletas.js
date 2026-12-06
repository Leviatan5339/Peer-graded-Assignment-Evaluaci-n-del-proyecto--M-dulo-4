'use strict';
const router = require('express').Router();
const Bicicleta = require('../models/bicicleta');
const { loggedIn } = require('../middleware/auth');

router.use(loggedIn);

router.get('/', async (req, res, next) => {
  try {
    res.render('bicicletas/list', { title: 'Bicicletas', bicis: await Bicicleta.find().sort({ code: 1 }) });
  } catch (err) { next(err); }
});

router.get('/create', (req, res) => res.render('bicicletas/create', { title: 'Nueva bicicleta', errors: {}, bici: {} }));

router.post('/create', async (req, res, next) => {
  const { code, color, modelo, lat, lng } = req.body;
  try {
    const ubicacion = lat && lng ? [Number(lat), Number(lng)] : [];
    await Bicicleta.create({ code, color, modelo, ubicacion });
    res.redirect('/bicicletas');
  } catch (err) {
    if (err.name === 'ValidationError' || err.code === 11000) {
      const errors = err.errors || { code: { message: 'Ya existe una bicicleta con ese codigo.' } };
      return res.status(400).render('bicicletas/create', { title: 'Nueva bicicleta', errors, bici: req.body });
    }
    return next(err);
  }
});

router.post('/:id/delete', async (req, res, next) => {
  try {
    await Bicicleta.findByIdAndDelete(req.params.id);
    res.redirect('/bicicletas');
  } catch (err) { next(err); }
});

module.exports = router;
