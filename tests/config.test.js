const fs = require('fs');
const path = require('path');
const { getMongoUri } = require('../config/database');

describe('Configuracion por ambiente', () => {
  const original = { ...process.env };
  afterEach(() => { process.env = { ...original }; });

  test('en desarrollo usa Mongo local', () => {
    process.env.NODE_ENV = 'development';
    process.env.MONGO_URI = 'mongodb+srv://no-deberia-usarse';
    expect(getMongoUri()).toBe('mongodb://127.0.0.1:27017/red_bicicletas');
  });

  test('en test usa una base local separada', () => {
    process.env.NODE_ENV = 'test';
    expect(getMongoUri()).toContain('red_bicicletas_test');
  });

  test('en produccion usa MONGO_URI (Mongo Atlas)', () => {
    process.env.NODE_ENV = 'production';
    process.env.MONGO_URI = 'mongodb+srv://usuario:clave@cluster.mongodb.net/red_bicicletas';
    expect(getMongoUri()).toBe(process.env.MONGO_URI);
  });

  test('en produccion sin MONGO_URI falla con un mensaje claro', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.MONGO_URI;
    expect(() => getMongoUri()).toThrow(/MONGO_URI/);
  });

  test('app.js carga newrelic como primer require', () => {
    const codigo = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
    const primera = codigo.split('\n').find((l) => l.trim() && !l.trim().startsWith('//'));
    expect(primera.trim()).toBe("require('newrelic');");
  });
});

describe('Mailer', () => {
  const original = { ...process.env };
  afterEach(() => { process.env = { ...original }; jest.resetModules(); });

  test('en test no sale a internet (transporte JSON)', async () => {
    const mailer = require('../mailer/mailer');
    const r = await mailer.send({ to: 'a@b.com', subject: 's', text: 't' });
    expect(r).toMatchObject({ enviado: true, proveedor: 'json' });
  });

  test('en produccion usa SendGrid (SMTP smtp.sendgrid.net)', async () => {
    process.env.NODE_ENV = 'production';
    process.env.SENDGRID_API_KEY = 'SG.clave-falsa';
    jest.resetModules();
    const mailer = require('../mailer/mailer');
    const { proveedor, transporter } = await mailer.getTransporter();
    expect(proveedor).toBe('sendgrid');
    expect(transporter.options.host).toBe('smtp.sendgrid.net');
    expect(transporter.options.auth.user).toBe('apikey');
  });

  test('en produccion sin SENDGRID_API_KEY no revienta: reporta el error', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.SENDGRID_API_KEY;
    jest.resetModules();
    const mailer = require('../mailer/mailer');
    const r = await mailer.send({ to: 'a@b.com', subject: 's', text: 't' });
    expect(r.enviado).toBe(false);
  });
});
