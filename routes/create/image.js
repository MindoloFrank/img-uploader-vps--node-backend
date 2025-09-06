const express = require('express');
const fs = require('fs');
const path = require('path');
const formidable = require('formidable');
const ImageSchema = require('../../Schemas/Image'); // adjust path if needed

const router = express.Router();

const uploadDir = path.join(__dirname, "../../uploads");

// Ensure upload dir exists
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Upload route
router.post("/", async (req, res) => {
  try {
    console.log("📩 Received upload request");

    const form = formidable({
      uploadDir,
      keepExtensions: true,
      multiples: false,
    });

    form.parse(req, async (err, fields, files) => {
      if (err) {
        console.error("❌ Upload error:", err);
        return res.status(500).json({ error: "File upload failed", failed: true });
      }

      console.log("✅ Parsed Files:", files);

      const file = files.image || files[Object.keys(files)[0]];
      if (!file) return res.status(400).json({ error: "No file uploaded", failed: true });

      // Generate new unique name
      const newFileName =  file.newFilename;
      const newPath = path.join(uploadDir, newFileName);

      // Move file to final destination
      await fs.promises.rename(file.filepath, newPath);
 let payload = {
        filename: newFileName,
        originalName: file.originalFilename,
        mimeType: file.mimetype,
        size: file.size,
        url: `/uploads/${newFileName}`,
        created: new Date(),
      }
      if(fields?.platform){
        payload.platform = fields.platform
        if(typeof fields.platform !== 'string'){
          return res.status(400).json({ error: "Platform must be a string", failed: true });
        }

        if(fields.platform.trim()?.length < 1 || fields.platform.trim()?.length > 50){
          return res.status(400).json({ error: "Platform length must be more than 1 characters and less than 50 characters", failed: true });
        }
      }
      // Save to MongoDB
      const imageDoc = await ImageSchema.create(payload);

      return res.json({
        success: true,
        failed: false,
        image: imageDoc,
      });
    });
  } catch (error) {
    console.error("⚠️ Upload route error:", error);
    return res.status(500).json({ failed: true, message: error.message });
  }
});

module.exports = router;
