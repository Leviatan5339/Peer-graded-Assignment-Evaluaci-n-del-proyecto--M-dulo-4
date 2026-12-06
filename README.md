# Red de Bicicletas - Modulo 4

Proyecto Express + MongoDB con registro, login (Passport local y Google OAuth), API con JWT,
validacion de token de Facebook, despliegue en Heroku con Mongo Atlas, emails por SendGrid
y monitoreo con New Relic.

## Como cubre la rubrica

| # | Punto | Donde esta |
|---|-------|-----------|
| 1 | App publicada en Heroku | `Procfile`, `package.json` (engines), URL en la entrega |
| 2 | Usuario en Mongo (Atlas / Compass) | coleccion `usuarios` de la base `red_bicicletas` |
| 3 | `NODE_ENV=production` y `MONGO_URI` | `heroku config`, leidas en `config/database.js` |
| 4 | Mongo local en desarrollo | `config/database.js` (`mongodb://127.0.0.1:27017/red_bicicletas`) |
| 5 | En Heroku usa Mongo Atlas | `config/database.js` + sesiones en Atlas (`app.js`) |
| 6 | Local envia mails por Ethereal | `mailer/mailer.js` (rama desarrollo) |
| 7 | Produccion envia mails por SendGrid | `mailer/mailer.js` (rama production, SMTP smtp.sendgrid.net) |
| 8 | `findOneOrCreateByGoogle` | `models/usuario.js`, usado en `config/passport.js` |
| 9 | Validacion del token de Facebook | `config/passport.js` (passport-facebook-token) + `POST /api/auth/facebook_token` |
| 10 | `require('newrelic')` en app.js | primera linea de `app.js`, config en `newrelic.js` |

## Desarrollo local

1. `npm install`
2. Copia `.env.example` como `.env` y cambia `SECRET_KEY`.
3. Con MongoDB corriendo: `npm start` y abre http://localhost:3000
4. Pruebas: `npm test` (necesitan Mongo local) o `npm run test:sin-db`.

## Postman

Importa `postman/red_bicicletas.postman_collection.json`, cambia `TU_EMAIL` y `TU_PASSWORD`
en la peticion 1 y `TU_ACCESS_TOKEN_DE_FACEBOOK` en la 2.

## Nota sobre el despliegue
Heroku exige tarjeta de pago para crear apps, asi que desplegue en Render (plan gratis). El proyecto sigue listo para Heroku: incluye Procfile y lee NODE_ENV y MONGO_URI del ambiente.
