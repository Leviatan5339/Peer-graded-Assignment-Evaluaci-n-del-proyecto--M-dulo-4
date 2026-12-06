'use strict';
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const tokenSchema = new Schema({
  _userId: { type: Schema.Types.ObjectId, required: true, ref: 'Usuario' },
  token: { type: String, required: true },
  createdAt: { type: Date, required: true, default: Date.now, expires: 43200 } // 12 horas
});

module.exports = mongoose.model('Token', tokenSchema);
