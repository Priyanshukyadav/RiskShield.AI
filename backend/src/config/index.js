const dotenv = require('dotenv');
const joi = require('joi');
const path = require('path');

// Load environment variables from backend/.env and root .env
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../../../.env') });

const envVarsSchema = joi.object({
  NODE_ENV: joi.string().valid('development', 'production', 'test').default('development'),
  PORT: joi.number().default(3000),
  MONGODB_URI: joi.string().required().description('MongoDB connection URI'),
  JWT_SECRET: joi.string().required().description('JWT Secret Key'),
  ML_SERVICE_URL: joi.string().required().description('ML Service URL'),
  AI_PROVIDER: joi.string().valid('openai', 'fallback').default('fallback'),
  OPENAI_API_KEY: joi.string().allow('').optional(),
  AI_MODEL: joi.string().allow('').optional(),
  RAZORPAY_KEY_ID: joi.string().allow('').optional(),
  RAZORPAY_KEY_SECRET: joi.string().allow('').optional()
}).unknown().required();

const { value: envVars, error } = envVarsSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

process.env.NODE_ENV = envVars.NODE_ENV;

module.exports = {
  env: envVars.NODE_ENV,
  port: envVars.PORT,
  mongodb: {
    uri: envVars.MONGODB_URI,
    options: {}
  },
  jwt: {
    secret: envVars.JWT_SECRET,
    expiresIn: '24h'
  },
  mlService: {
    url: envVars.ML_SERVICE_URL
  },
  ai: {
    provider: envVars.AI_PROVIDER,
    openaiApiKey: envVars.OPENAI_API_KEY,
    model: envVars.AI_MODEL
  },
  razorpay: {
    keyId: envVars.RAZORPAY_KEY_ID,
    keySecret: envVars.RAZORPAY_KEY_SECRET
  }
};
