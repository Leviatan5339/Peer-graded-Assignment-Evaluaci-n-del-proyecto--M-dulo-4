'use strict';
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Token = require('./token');
const mailer = require('../mailer/mailer');
const config = require('../config');

const Schema = mongoose.Schema;
const reEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const usuarioSchema = new Schema({
  nombre: { type: String, trim: true, required: [true, 'El nombre es obligatorio'] },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    unique: true,
    required: [true, 'El email es obligatorio'],
    validate: { validator: (v) => reEmail.test(v), message: 'Ingresa un email valido' }
  },
  // Los usuarios que entran por Google/Facebook no tienen password propio.
  password: {
    type: String,
    required: [function () { return !this.googleId && !this.facebookId; }, 'El password es obligatorio']
  },
  passwordResetToken: String,
  passwordResetTokenExpires: Date,
  verificado: { type: Boolean, default: false },
  googleId: String,
  facebookId: String
});

usuarioSchema.pre('save', async function () {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
});

usuarioSchema.methods.validPassword = async function (password) {
  if (!this.password || !password) return false;
  return bcrypt.compare(password, this.password);
};

/** Crea el token de verificacion y envia el email de bienvenida. */
usuarioSchema.methods.enviarEmailBienvenida = async function () {
  const token = await Token.create({ _userId: this._id, token: crypto.randomBytes(16).toString('hex') });
  const link = `${config.baseUrl()}/token/confirmation/${token.token}`;
  return mailer.send({
    to: this.email,
    subject: 'Verificacion de cuenta - Red de Bicicletas',
    text: `Hola ${this.nombre},\n\nPara verificar tu cuenta haz clic en este link:\n${link}\n`
  });
};

/** Genera el token de recupero y envia el email con el link para cambiar el password. */
usuarioSchema.methods.enviarEmailResetPassword = async function () {
  this.passwordResetToken = crypto.randomBytes(16).toString('hex');
  this.passwordResetTokenExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hora
  await this.save();
  const link = `${config.baseUrl()}/resetPassword/${this.passwordResetToken}`;
  return mailer.send({
    to: this.email,
    subject: 'Recuperar password - Red de Bicicletas',
    text: `Hola ${this.nombre},\n\nPara cambiar tu password haz clic en este link (vale 1 hora):\n${link}\n`
  });
};

/**
 * Login con Google (OAuth 2.0). Recibe el perfil que entrega passport-google-oauth20.
 *  1) Si ya existe un usuario con ese googleId o con ese email, lo devuelve
 *     (y le vincula el googleId si aun no lo tenia).
 *  2) Si no existe, lo crea ya verificado: Google garantiza el email.
 */
usuarioSchema.statics.findOneOrCreateByGoogle = async function (profile) {
  const email = profile.emails && profile.emails[0] && profile.emails[0].value;
  const condiciones = [{ googleId: profile.id }];
  if (email) condiciones.push({ email: email.toLowerCase() });

  const existente = await this.findOne({ $or: condiciones });
  if (existente) {
    if (!existente.googleId) {
      existente.googleId = profile.id;
      existente.verificado = true;
      await existente.save();
    }
    return existente;
  }
  return this.create({
    googleId: profile.id,
    email: email || `${profile.id}@google.invalid`,
    nombre: profile.displayName || 'Usuario de Google',
    verificado: true
  });
};

/** Igual que el de Google pero para el perfil que entrega passport-facebook-token. */
usuarioSchema.statics.findOneOrCreateByFacebook = async function (profile) {
  const email = profile.emails && profile.emails[0] && profile.emails[0].value;
  const condiciones = [{ facebookId: profile.id }];
  if (email) condiciones.push({ email: email.toLowerCase() });

  const existente = await this.findOne({ $or: condiciones });
  if (existente) {
    if (!existente.facebookId) {
      existente.facebookId = profile.id;
      existente.verificado = true;
      await existente.save();
    }
    return existente;
  }
  return this.create({
    facebookId: profile.id,
    email: email || `${profile.id}@facebook.invalid`,
    nombre: profile.displayName || 'Usuario de Facebook',
    verificado: true
  });
};

module.exports = mongoose.model('Usuario', usuarioSchema);
