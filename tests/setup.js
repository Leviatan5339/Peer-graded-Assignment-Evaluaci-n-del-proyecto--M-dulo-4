// Variables falsas para que las estrategias de Google y Facebook se registren en las pruebas.
process.env.NODE_ENV = 'test';
process.env.SECRET_KEY = 'clave-de-pruebas';
process.env.HOST = 'http://localhost:3000';
process.env.GOOGLE_CLIENT_ID = 'google-id-de-prueba';
process.env.GOOGLE_CLIENT_SECRET = 'google-secret-de-prueba';
process.env.FACEBOOK_ID = 'facebook-id-de-prueba';
process.env.FACEBOOK_SECRET = 'facebook-secret-de-prueba';
