const express = require('express');
const path = require('path');
const router = express.Router();
const ImageModel = require('../../Schemas/Image'); // adjust path if needed


router.get('/:id', async (req, res) => {
  try {
    const image = await ImageModel.findById(req.params.id);
    if (!image) return res.status(404).json({failed:true, error: 'Image not found' });
    
    res.sendFile(path.join(__dirname, '../../uploads', image.filename));
  } catch (error) {
    res.status(500).json({failed:true, error: 'Error fetching image' });
  }
});


module.exports = router;
