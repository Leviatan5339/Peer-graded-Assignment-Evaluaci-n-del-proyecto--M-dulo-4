'use strict';
const nodemailer = require('nodemailer');

let transporterPromise = null;

/**
 * Produccion -> SendGrid (SMTP, usuario literal "apikey" y la API key como password)
 * Test       -> transporte JSON (no sale a internet)
 * Desarrollo -> cuenta de prueba de Ethereal (se imprime link de vista previa)
 */
async function buildTransporter() {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.SENDGRID_API_KEY) {
      throw new Error('Falta SENDGRID_API_KEY en produccion.');
    }
    return { proveedor: 'sendgrid', transporter: nodemailer.createTransport({
      host: 'smtp.sendgrid.net',
      port: 587,
      auth: { user: 'apikey', pass: process.env.SENDGRID_API_KEY }
    }) };
  }
  if (process.env.NODE_ENV === 'test') {
    return { proveedor: 'json', transporter: nodemailer.createTransport({ jsonTransport: true }) };
  }
  const cuenta = await nodemailer.createTestAccount();
  return { proveedor: 'ethereal', transporter: nodemailer.createTransport({
    host: cuenta.smtp.host,
    port: cuenta.smtp.port,
    secure: cuenta.smtp.secure,
    auth: { user: cuenta.user, pass: cuenta.pass }
  }) };
}

function getTransporter() {
  if (!transporterPromise) {
    transporterPromise = buildTransporter().catch((err) => { transporterPromise = null; throw err; });
  }
  return transporterPromise;
}

/** Envia un email. Nunca lanza error: devuelve { enviado, previewUrl, proveedor }. */
async function send({ to, subject, text }) {
  try {
    const { proveedor, transporter } = await getTransporter();
    const from = process.env.EMAIL_FROM || 'no-reply@red-bicicletas.test';
    const info = await transporter.sendMail({ from, to, subject, text });
    const previewUrl = proveedor === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) console.log(`[mail] Ethereal - vista previa: ${previewUrl}`);
    else console.log(`[mail] Enviado por ${proveedor} a ${to}`);
    return { enviado: true, previewUrl, proveedor };
  } catch (err) {
    console.error('[mail] No se pudo enviar el email:', err.message);
    return { enviado: false, previewUrl: null, error: err.message };
  }
}

module.exports = { send, getTransporter };
