const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const ImageSchema = require('./Schemas/Image')

// Import models
const UsersModel = require('./Schemas/users');
const ImageUploadRoute = require('./routes/create/image')

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use('/uploads', express.static('uploads'));

const port =  4300;

// // MongoDB connection
mongoose.connect(
  'mongodb+srv://serengetilabs:B8JzPVcD06msTXA3@mapil.m0uodtg.mongodb.net/imageServer',
  { useNewUrlParser: true, useUnifiedTopology: true ,
    monitorCommands: true},
  (err) => {
    if (err) {
      console.error('MongoDB connection error:', err);
    } else {
      console.log('MongoDB connected 😋');
    }
  }
);


//MongoDB connection
// mongoose.connect(process.env.MONGODB_URI , {
//   useNewUrlParser: true,
//   useUnifiedTopology: true,
//   monitorCommands: true
// })
// .then(() => {
//   console.log('MongoDB Offline connected successfully 😎');
// })
// .catch(err => console.error('MongoDB connection error:', err));


// upload image route
app.use('/api/uploadImage',ImageUploadRoute)
app.use('/api/deleteImage',require('./routes/delete/image'))
app.use('/api/images',require('./routes/get/images'))
app.use('/img',require('./routes/stream/image'))


// Health check route
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'API server is running',
    version: '1.0.0'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    failed: true,
    message: 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start the server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`API Documentation: http://localhost:${port}/api-docs`);
});
