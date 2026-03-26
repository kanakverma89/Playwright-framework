/**
 * Global teardown runs once after all tests complete.
 */

import { logger } from '../utils/logger';

async function globalTeardown(): Promise<void> {
  logger.info('🏁 Test suite completed. Running teardown...');
  // Add any cleanup logic here (e.g., DB cleanup, temp file removal)
  logger.info('✅ Teardown complete.');
}

export default globalTeardown;
