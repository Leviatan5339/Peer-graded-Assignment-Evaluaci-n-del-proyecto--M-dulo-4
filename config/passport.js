'use strict';
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const FacebookTokenStrategy = require('passport-facebook-token');
const Usuario = require('../models/usuario');
const config = require('./index');

// --- Login local (email + password) ---
passport.use(new LocalStrategy({ usernameField: 'email' }, async (email, password, done) => {
  try {
    const usuario = await Usuario.findOne({ email: String(email).toLowerCase() });
    if (!usuario || !(await usuario.validPassword(password))) {
      return done(null, false, { message: 'Email o password incorrectos.' });
    }
    if (!usuario.verificado) {
      return done(null, false, { message: 'Tu cuenta aun no esta verificada. Revisa el email de bienvenida.' });
    }
    return done(null, usuario);
  } catch (err) {
    return done(err);
  }
}));

// --- Login con Google (OAuth 2.0) ---
if (config.googleEnabled()) {
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${config.baseUrl()}/auth/google/callback`
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      return done(null, await Usuario.findOneOrCreateByGoogle(profile));
    } catch (err) {
      return done(err);
    }
  }));
}

// --- Validacion del token de Facebook (para la API) ---
// passport-facebook-token recibe un access_token, lo valida contra Facebook
// (Graph API) y, si es valido, entrega el perfil del usuario.
if (config.facebookEnabled()) {
  passport.use(new FacebookTokenStrategy({
    clientID: process.env.FACEBOOK_ID,
    clientSecret: process.env.FACEBOOK_SECRET,
    fbGraphVersion: 'v19.0'
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      return done(null, await Usuario.findOneOrCreateByFacebook(profile));
    } catch (err) {
      return done(err);
    }
  }));
}

passport.serializeUser((usuario, cb) => cb(null, usuario.id));

passport.deserializeUser(async (id, cb) => {
  try {
    cb(null, await Usuario.findById(id));
  } catch (err) {
    cb(err);
  }
});

module.exports = passport;
