/**
 * Company identity lives in `lib/company-data.mjs` so that the prebuild invariant test
 * (`node --test`, no dependencies) can assert that the emitted JSON-LD carries exactly
 * the NAP printed on the Impressum. Re-exported here to keep the existing import path.
 */
export { COMPANY, COMPANY_ADDRESS_LINES } from './company-data.mjs';

/**
 * The former EU online-dispute platform was discontinued in 2025. Its obsolete link
 * must not be restored; the separate consumer-dispute statement lives in the Impressum.
 */
