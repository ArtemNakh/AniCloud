/**
 * Supported storage provider types
 * @type {("local"|"gcloud")}
 * - local: Local filesystem storage
 * - gcloud: Google Cloud Storage
 */
export type ClientProvider = 'local' | 'gcloud';

/**
 * Google Cloud Storage configuration
 * @interface GCSConfig
 * @property {string} bucket - The name of the GCS bucket
 * @property {string} projectId - Google Cloud project ID
 * @property {string} credentials - Credentials service account key file in Base64
 */
export interface GCSConfig {
  bucket: string;
  projectId: string;
  credentials: string;
}

/**
 * Local Storage configuration
 *
 * @interface GCSConfig
 * @property {string} bucket - The name of the GCS bucket
 */
export interface LocalConfig {
  basePath: string;
}
