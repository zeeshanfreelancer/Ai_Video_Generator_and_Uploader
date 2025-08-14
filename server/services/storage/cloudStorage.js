import { Storage } from '@google-cloud/storage';

const storage = new Storage({
  projectId: process.env.GCP_PROJECT_ID,
  keyFilename: process.env.GCP_KEY_FILE
});

const bucket = storage.bucket(process.env.GCP_BUCKET_NAME);

export const uploadFile = async (filePath, destination) => {
  await bucket.upload(filePath, {
    destination,
    public: true
  });
  return `https://storage.googleapis.com/${bucket.name}/${destination}`;
};

export const deleteFile = async (fileUrl) => {
  const fileName = fileUrl.split('/').pop();
  await bucket.file(fileName).delete();
};