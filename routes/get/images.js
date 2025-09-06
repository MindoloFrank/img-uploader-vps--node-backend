const express = require('express');
const path = require('path');
const router = express.Router();
const ImageModel = require('../../Schemas/Image'); // adjust path if needed

router.get('/', async (req, res) => {
  try {
    const images = await ImageModel.find().sort({ created: -1 });
    res.json({failed:false, results:images, count: images.length, message: 'Images fetched successfully' });
  } catch (error) {
    console.error("Error fetching images:", error);
    res.status(500).json({ failed:true,errorObject:error,error: 'Error fetching image' });
  }
});


module.exports = router;