// Pruebas que NO necesitan Mongo: paginas, redirecciones, JWT y Facebook sin token.
const request = require('supertest');
const app = require('../app');

describe('Vistas publicas', () => {
  test.each(['/', '/login', '/usuarios/create', '/forgotPassword'])('GET %s responde 200', async (ruta) => {
    const res = await request(app).get(ruta);
    expect(res.status).toBe(200);
    expect(res.text).toContain('<html');
  });

  test('el login muestra el boton de Google cuando esta configurado', async () => {
    const res = await request(app).get('/login');
    expect(res.text).toContain('/auth/google');
  });

  test('GET /health responde ok', async () => {
    const res = await request(app).get('/health');
    expect(res.body.status).toBe('ok');
  });

  test('ruta inexistente responde 404', async () => {
    expect((await request(app).get('/no-existe')).status).toBe(404);
  });
});

describe('Acceso sin sesion', () => {
  test.each(['/bicicletas', '/usuarios', '/bicicletas/create'])('%s redirige a /login', async (ruta) => {
    const res = await request(app).get(ruta);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });
});

describe('Login con Google', () => {
  test('GET /auth/google redirige a accounts.google.com con el client_id', async () => {
    const res = await request(app).get('/auth/google');
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('accounts.google.com');
    expect(res.headers.location).toContain('client_id=google-id-de-prueba');
    expect(decodeURIComponent(res.headers.location)).toContain('/auth/google/callback');
  });
});

describe('API protegida con JWT', () => {
  test('sin token responde 401', async () => {
    const res = await request(app).get('/api/bicicletas');
    expect(res.status).toBe(401);
    expect(res.body.status).toBe('error');
  });

  test('con token falso responde 401', async () => {
    const res = await request(app).get('/api/bicicletas').set('x-access-token', 'token.falso.123');
    expect(res.status).toBe(401);
  });
});

describe('Validacion del token de Facebook', () => {
  test('POST /api/auth/facebook_token sin access_token responde 401', async () => {
    const res = await request(app).post('/api/auth/facebook_token').send({});
    expect(res.status).toBe(401);
  });
});
