require('dotenv').config();

function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') {
    const error = new Error('JWT_SECRET is not configured');
    error.status = 500;
    throw error;
  }
  return 'dev-only-rang-secret';
}

module.exports = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rang',
  jwtSecret,
  webhookSecret: () => process.env.REVENUECAT_WEBHOOK_SECRET || '',
};
