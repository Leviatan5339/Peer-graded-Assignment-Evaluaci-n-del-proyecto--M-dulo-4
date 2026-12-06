// New Relic debe cargarse ANTES que cualquier otro modulo para poder monitorear la app.
require('newrelic');
require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const session = require('express-session');
const morgan = require('morgan');
const config = require('./config');
const passport = require('./config/passport');

const app = express();

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');
app.set('trust proxy', 1); // Heroku esta detras de un proxy HTTPS

if (!config.isTest()) app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Sesiones: en produccion se guardan en Mongo Atlas; en local, en memoria.
const sessionOptions = {
  secret: config.secretKey(),
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7, secure: config.isProd(), httpOnly: true, sameSite: 'lax' }
};
if (config.isProd()) {
  const MongoDBStore = require('connect-mongodb-session')(session);
  const store = new MongoDBStore({ uri: process.env.MONGO_URI, collection: 'sesiones' });
  store.on('error', (err) => console.error('[session] Error en el store:', err.message));
  sessionOptions.store = store;
}
app.use(session(sessionOptions));

app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  res.locals.user = req.user;
  res.locals.flash = req.session && req.session.flash;
  if (req.session) delete req.session.flash;
  next();
});

app.use('/', require('./routes/index'));
app.use('/', require('./routes/sessions'));
app.use('/usuarios', require('./routes/usuarios'));
app.use('/bicicletas', require('./routes/bicicletas'));
app.use('/api/auth', require('./routes/api/auth'));
app.use('/api/bicicletas', require('./routes/api/bicicletas'));

app.use((req, res) => res.status(404).render('error', { mensaje: 'Pagina no encontrada' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(500).json({ status: 'error', message: 'Error interno del servidor.' });
  }
  return res.status(500).render('error', { mensaje: 'Ocurrio un error inesperado.' });
});

module.exports = app;
