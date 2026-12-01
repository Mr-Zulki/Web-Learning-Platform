export * from "./schema/index.js";

export {
  initDb,
  getDb,
  getSqlClient,
  closeDb,
  isDbInitialized,
  type AppSchema,
  type AppDatabase,
  type DatabaseConfig,
  type InitializedDb
} from "./client.js";

export {
  verifyDatabaseConnectivity,
  type VerifyResult
} from "./verify.js";

export {
  categorizeDatabaseError,
  createDatabaseHealthChecker,
  type DatabaseErrorCategory,
  type DatabaseHealthChecker,
  type DatabaseHealthOptions,
  type DatabaseHealthResult
} from "./health.js";
