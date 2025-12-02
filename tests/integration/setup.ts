/**
 * Setup file for integration tests
 * Loads environment variables from .env file
 */
import dotenv from 'dotenv';
import path from 'path';

// Load .env file from project root
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Validate required environment variables
const requiredVars = ['PACKAGE_ID'];
const missingVars = requiredVars.filter((varName) => !process.env[varName]);

if (missingVars.length > 0) {
  console.warn(
    `⚠️  Warning: Missing environment variables: ${missingVars.join(', ')}\n` +
    'Some tests may be skipped. See tests/integration/.env.example for required variables.'
  );
}

