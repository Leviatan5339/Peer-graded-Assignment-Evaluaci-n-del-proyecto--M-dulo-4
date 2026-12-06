'use strict';
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const bicicletaSchema = new Schema({
  code: { type: Number, required: [true, 'El codigo es obligatorio'], unique: true },
  color: { type: String, trim: true, required: [true, 'El color es obligatorio'] },
  modelo: { type: String, trim: true, required: [true, 'El modelo es obligatorio'] },
  ubicacion: { type: [Number], default: [] }
});

module.exports = mongoose.model('Bicicleta', bicicletaSchema);
