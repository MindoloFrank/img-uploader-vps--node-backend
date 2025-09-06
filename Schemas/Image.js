const mongoose = require('mongoose');

const Schema = new mongoose.Schema({
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  url: { type: String, required: true },
  created: { type: Date, default: Date.now },
  lastModified:{ type: Date, default: Date.now },
  platform:{ type: String, default: null }
});


const ImageSchema= mongoose.model('Image', Schema);
module.exports = ImageSchema;
