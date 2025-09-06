const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const ImageModel = require('../../Schemas/Image'); // adjust path if needed

router.delete('/:id', async (req, res) => {
  try {
    console.log("🗑️ Received delete request for ID:", req.params.id);
    const image = await ImageModel.findById(req.params.id);
    if (!image) return res.status(404).json({ error: 'Image not found',failed:true });

    const filePath = path.join(__dirname, '../../uploads', image.filename);

    // Remove file from disk
    await fs.promises.unlink(filePath);

    // Remove from DB
    await image.deleteOne();

    res.json({failed:false, message: 'Image deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting image',failed:true });
  }
});

module.exports = router;