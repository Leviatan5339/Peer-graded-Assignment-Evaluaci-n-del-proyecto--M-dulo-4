'use strict';
const router = require('express').Router();
const Bicicleta = require('../../models/bicicleta');
const { verifyToken } = require('../../middleware/auth');

router.use(verifyToken);

router.get('/', async (req, res, next) => {
  try { res.json({ status: 'ok', bicicletas: await Bicicleta.find().sort({ code: 1 }) }); } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { code, color, modelo, ubicacion } = req.body;
    res.status(201).json({ status: 'ok', bicicleta: await Bicicleta.create({ code, color, modelo, ubicacion }) });
  } catch (err) {
    if (err.name === 'ValidationError' || err.code === 11000) return res.status(400).json({ status: 'error', message: err.message });
    return next(err);
  }
});

router.delete('/:code', async (req, res, next) => {
  try {
    const borrada = await Bicicleta.findOneAndDelete({ code: req.params.code });
    if (!borrada) return res.status(404).json({ status: 'error', message: 'No existe esa bicicleta.' });
    return res.json({ status: 'ok' });
  } catch (err) { return next(err); }
});

module.exports = router;
