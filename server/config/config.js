import dotenv from 'dotenv';
import { cleanEnv, str, num, url, bool } from 'envalid';
import path from 'path';
import { fileURLToPath } from 'url';

// ES Modules path fix
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Validate environment variables
const env = cleanEnv(process.env, {
  NODE_ENV: str({
    choices: ['development', 'test', 'production'],
    default: 'development'
  }),
  PORT: num({ default: 5000 }),
  MONGO_URI: str(),
  JWT_SECRET: str(),
  JWT_EXPIRE: str({ default: '30d' }),
  COOKIE_EXPIRE: num({ default: 30 }),
  FRONTEND_URL: url({ default: 'http://localhost:3000' }),
  SMTP_HOST: str(),
  SMTP_PORT: num(),
  SMTP_USERNAME: str(),
  SMTP_PASSWORD: str(),
  EMAIL_FROM: str(),
  CLOUDINARY_CLOUD_NAME: str(),
  CLOUDINARY_API_KEY: str(),
  CLOUDINARY_API_SECRET: str(),
  MAX_FILE_UPLOAD: num({ default: 1000000 }), // 1MB
  RATE_LIMIT_WINDOW_MS: num({ default: 15 * 60 * 1000 }), // 15 minutes
  RATE_LIMIT_MAX: num({ default: 100 }),
  LOG_LEVEL: str({
    choices: ['error', 'warn', 'info', 'debug'],
    default: 'info'
  }),
  SENTRY_DSN: str({ default: '' }),
  REDIS_URL: str({ default: 'redis://localhost:6379' })
});

// Export configurations
const config = {
  env: env.NODE_ENV,
  port: env.PORT,
  database: {
    uri: env.MONGO_URI + (env.NODE_ENV === 'test' ? '-test' : ''),
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      autoIndex: env.NODE_ENV === 'development'
    }
  },
  jwt: {
    secret: env.JWT_SECRET,
    expire: env.JWT_EXPIRE,
    cookieExpire: env.COOKIE_EXPIRE
  },
  email: {
    smtp: {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      auth: {
        user: env.SMTP_USERNAME,
        pass: env.SMTP_PASSWORD
      }
    },
    from: env.EMAIL_FROM
  },
  cloudinary: {
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET
  },
  uploads: {
    directory: path.join(__dirname, '../uploads'),
    maxFileSize: env.MAX_FILE_UPLOAD
  },
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX
  },
  logging: {
    level: env.LOG_LEVEL,
    sentryDsn: env.SENTRY_DSN
  },
  redis: {
    url: env.REDIS_URL
  },
  frontend: {
    url: env.FRONTEND_URL
  }
};

// Throw error if required fields are missing in production
if (config.env === 'production') {
  const requiredFields = ['MONGODB_URI', 'JWT_SECRET', 'SMTP_HOST', 'SMTP_USERNAME', 'SMTP_PASSWORD'];
  requiredFields.forEach(field => {
    if (!process.env[field]) {
      throw new Error(`Missing required environment variable: ${field}`);
    }
  });
}

export default config;
export { env };