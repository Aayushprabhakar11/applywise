import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env') });

const { default: app } = await import('./app.js');
const port = Number(process.env.PORT) || 5000;

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  throw new Error('MONGODB_URI and JWT_SECRET must be set in the environment.');
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  app.listen(port, () => console.log(`Applywise API listening on port ${port}`));
} catch (error) {
  console.error('Unable to connect to MongoDB:', error.message);
  process.exitCode = 1;
}
