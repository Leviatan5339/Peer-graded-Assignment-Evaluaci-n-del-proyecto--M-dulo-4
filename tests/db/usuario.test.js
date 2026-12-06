// Pruebas que SI necesitan Mongo local corriendo (usan la base red_bicicletas_test).
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../../app');
const { connect } = require('../../config/database');
const Usuario = require('../../models/usuario');
const Token = require('../../models/token');
const Bicicleta = require('../../models/bicicleta');

beforeAll(async () => { await connect(); await Promise.all([Usuario.init(), Bicicleta.init(), Token.init()]); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
beforeEach(async () => {
  await Promise.all([Usuario.deleteMany({}), Token.deleteMany({}), Bicicleta.deleteMany({})]);
});

describe('Modelo Usuario', () => {
  test('guarda el password encriptado y verificado=false por defecto', async () => {
    const u = await Usuario.create({ nombre: 'Ana', email: 'ANA@mail.com', password: 'secreto1' });
    expect(u.email).toBe('ana@mail.com');
    expect(u.password).not.toBe('secreto1');
    expect(u.verificado).toBe(false);
    expect(await u.validPassword('secreto1')).toBe(true);
    expect(await u.validPassword('otro')).toBe(false);
  });

  test('rechaza email invalido y email repetido', async () => {
    await expect(Usuario.create({ nombre: 'X', email: 'no-es-email', password: 'secreto1' })).rejects.toThrow();
    await Usuario.create({ nombre: 'A', email: 'a@mail.com', password: 'secreto1' });
    await expect(Usuario.create({ nombre: 'B', email: 'a@mail.com', password: 'secreto1' })).rejects.toThrow();
  });
});

describe('findOneOrCreateByGoogle', () => {
  const perfil = { id: 'g-123', displayName: 'Beto Google', emails: [{ value: 'beto@gmail.com' }] };

  test('crea un usuario verificado si no existe', async () => {
    const u = await Usuario.findOneOrCreateByGoogle(perfil);
    expect(u.googleId).toBe('g-123');
    expect(u.email).toBe('beto@gmail.com');
    expect(u.verificado).toBe(true);
    expect(u.password).toBeUndefined();
  });

  test('si ya existe por googleId, no duplica', async () => {
    const a = await Usuario.findOneOrCreateByGoogle(perfil);
    const b = await Usuario.findOneOrCreateByGoogle(perfil);
    expect(b.id).toBe(a.id);
    expect(await Usuario.countDocuments()).toBe(1);
  });

  test('si existe un usuario local con ese email, le vincula el googleId', async () => {
    const local = await Usuario.create({ nombre: 'Beto', email: 'beto@gmail.com', password: 'secreto1' });
    const u = await Usuario.findOneOrCreateByGoogle(perfil);
    expect(u.id).toBe(local.id);
    expect(u.googleId).toBe('g-123');
    expect(u.verificado).toBe(true);
  });
});

describe('findOneOrCreateByFacebook', () => {
  test('crea y luego reutiliza al usuario', async () => {
    const perfil = { id: 'fb-9', displayName: 'Cris FB', emails: [{ value: 'cris@mail.com' }] };
    const a = await Usuario.findOneOrCreateByFacebook(perfil);
    const b = await Usuario.findOneOrCreateByFacebook(perfil);
    expect(a.id).toBe(b.id);
    expect(a.facebookId).toBe('fb-9');
  });
});

describe('Registro, verificacion y recupero por email', () => {
  test('registrar crea usuario sin verificar y un token de verificacion', async () => {
    const res = await request(app).post('/usuarios/create').type('form')
      .send({ nombre: 'Dani', email: 'dani@mail.com', password: 'secreto1', confirm_password: 'secreto1' });
    expect(res.status).toBe(200);
    const u = await Usuario.findOne({ email: 'dani@mail.com' });
    expect(u.verificado).toBe(false);
    const t = await Token.findOne({ _userId: u._id });
    expect(t).not.toBeNull();

    await request(app).get(`/token/confirmation/${t.token}`).expect(302);
    expect((await Usuario.findById(u._id)).verificado).toBe(true);
  });

  test('un usuario sin verificar no puede iniciar sesion', async () => {
    await Usuario.create({ nombre: 'Eli', email: 'eli@mail.com', password: 'secreto1' });
    const res = await request(app).post('/login').type('form').send({ email: 'eli@mail.com', password: 'secreto1' });
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  test('forgotPassword + resetPassword cambia el password', async () => {
    const u = await Usuario.create({ nombre: 'Fer', email: 'fer@mail.com', password: 'viejo123', verificado: true });
    await request(app).post('/forgotPassword').type('form').send({ email: 'fer@mail.com' }).expect(200);
    const conToken = await Usuario.findById(u._id);
    expect(conToken.passwordResetToken).toBeTruthy();
    await request(app).post(`/resetPassword/${conToken.passwordResetToken}`).type('form')
      .send({ password: 'nuevo1234', confirm_password: 'nuevo1234' }).expect(302);
    expect(await (await Usuario.findById(u._id)).validPassword('nuevo1234')).toBe(true);
  });
});

describe('Login web y API con JWT', () => {
  beforeEach(async () => {
    await Usuario.create({ nombre: 'Gabi', email: 'gabi@mail.com', password: 'secreto1', verificado: true });
    await Bicicleta.create({ code: 1, color: 'rojo', modelo: 'urbana' });
  });

  test('login con password incorrecto no entra; con el correcto accede a /bicicletas', async () => {
    const agent = request.agent(app);
    const mal = await agent.post('/login').type('form').send({ email: 'gabi@mail.com', password: 'mala' });
    expect(mal.headers.location).toBe('/login');
    await agent.get('/bicicletas').expect(302);

    await agent.post('/login').type('form').send({ email: 'gabi@mail.com', password: 'secreto1' }).expect(302);
    const ok = await agent.get('/bicicletas');
    expect(ok.status).toBe(200);
    expect(ok.text).toContain('urbana');
  });

  test('POST /api/auth/authenticate devuelve token y la API lo acepta', async () => {
    const auth = await request(app).post('/api/auth/authenticate').send({ email: 'gabi@mail.com', password: 'secreto1' });
    expect(auth.status).toBe(200);
    const token = auth.body.data.token;
    const lista = await request(app).get('/api/bicicletas').set('x-access-token', token);
    expect(lista.status).toBe(200);
    expect(lista.body.bicicletas).toHaveLength(1);
  });

  test('authenticate con password malo responde 401', async () => {
    const res = await request(app).post('/api/auth/authenticate').send({ email: 'gabi@mail.com', password: 'mala' });
    expect(res.status).toBe(401);
  });
});
