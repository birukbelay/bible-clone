/**
 * Web-only replacement for expo-sqlite's AccessHandlePoolVFS (OPFS).
 *
 * On web, this app never persists databases through expo-sqlite:
 * - Bible & Strong's DBs are opened in memory with deserializeDatabaseAsync()
 * - Downloaded/imported Bibles are stored in IndexedDB ("fyn-bibles")
 * - User data (notes, highlights, plans, etc.) uses WatermelonDB + IndexedDB
 * - Settings use localStorage
 *
 * expo-sqlite's worker still initializes AccessHandlePoolVFS unconditionally on
 * first call, which fails with UnknownError in private/incognito tabs (and with
 * stale/locked OPFS handles) and then throws "Invalid VFS state" on every retry.
 * Swapping it for MemoryVFS avoids touching OPFS entirely.
 */
export { MemoryVFS as AccessHandlePoolVFS } from '../node_modules/expo-sqlite/web/wa-sqlite/MemoryVFS';
