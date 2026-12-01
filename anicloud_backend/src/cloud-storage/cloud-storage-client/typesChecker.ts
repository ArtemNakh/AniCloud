import { GCSConfig, LocalConfig } from './CloudStorage.config.js';

/**
 * Type guard to verify if a configuration object is a Google Cloud Storage configuration
 * @param config - Configuration object that could be AWS, Azure, GCS, DigitalOcean, Local config
 * @returns True if the config is a valid GCS configuration
 *
 * Checks for required GCS-specific properties:
 * - bucket name
 * - projectId for project identification
 * - credentials for service account credentials
 */
export function isGCSConfig(
  config: GCSConfig | LocalConfig,
): config is GCSConfig {
  return 'bucket' in config && 'projectId' in config && 'credentials' in config;
}

/**
 * Type guard to verify if a configuration object is a Local Storage configuration
 * @param config - Configuration object that could be AWS, Azure, GCS, DigitalOcean, Local config
 * @returns True if the config is a valid Local configuration
 *
 * Checks for required Local-specific properties:
 * - path
 */
export function isLocalConfig(
  config: GCSConfig | LocalConfig,
): config is LocalConfig {
  return 'basePath' in config;
}
