import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const uploadDir = process.env.UPLOAD_DIR || './uploads';

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export const saveFile = async (file) => {
  try {
    const fileExt = path.extname(file.originalname);
    const fileName = `${uuidv4()}${fileExt}`;
    const filePath = path.join(uploadDir, fileName);
    
    await fs.promises.writeFile(filePath, file.buffer);
    
    return {
      path: filePath,
      url: `/uploads/${fileName}`
    };
  } catch (error) {
    throw new Error(`Failed to save file: ${error.message}`);
  }
};

export const deleteFile = async (filePath) => {
  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    throw new Error(`Failed to delete file: ${error.message}`);
  }
};

export const getFileStream = (filePath) => {
  return fs.createReadStream(filePath);
};