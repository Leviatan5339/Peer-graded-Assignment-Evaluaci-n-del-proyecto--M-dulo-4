'use strict';
const router = require('express').Router();

router.get('/', (req, res) => res.render('index', { title: 'Red de Bicicletas' }));

// Util para monitoreo (New Relic / Heroku): responde sin tocar la base de datos.
router.get('/health', (req, res) => res.json({ status: 'ok', env: process.env.NODE_ENV || 'development' }));

module.exports = router;
