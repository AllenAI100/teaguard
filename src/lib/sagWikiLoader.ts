import {
  SagWikiBundle,
  getCompiledSagWikiBundle,
} from "@/lib/sagWikiEngine";

/**
 * Pure in-memory knowledge loader.
 *
 * Returns the build-time compiled bundle (`src/data/generated/kb-bundle.json`)
 * directly in memory with zero runtime dependency on Supabase or external I/O.
 */
export async function loadSagWikiBundle(_options?: {
  forceLocal?: boolean;
}): Promise<SagWikiBundle> {
  return getCompiledSagWikiBundle();
}
