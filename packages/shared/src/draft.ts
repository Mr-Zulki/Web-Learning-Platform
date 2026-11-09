/**
 * Draft contracts for CodeCraft workspace code persistence.
 *
 * Provides contracts for saving, retrieving, and serializing challenge drafts.
 */

/**
 * HTML and CSS source file contents in the code editor.
 * Exactly matches existing frontend EditorFiles contract.
 */
export interface EditorFiles {
  html: string;
  css: string;
  js?: string;
}

/**
 * Immutable blank editor files object.
 */
export const EMPTY_EDITOR_FILES: Readonly<EditorFiles> = Object.freeze({
  html: "",
  css: ""
});

/**
 * Saved draft contract for a challenge workspace.
 */
export interface ChallengeDraft {
  challengeId: string;
  files: EditorFiles;
  updatedAt: string;
}

/**
 * Persistence record for drafts saved to database/local storage.
 */
export interface UserDraftRecord {
  userId: string;
  challengeId: string;
  html: string;
  css: string;
  js?: string | null;
  updatedAt: string;
}

/**
 * Request payload for saving a challenge draft.
 */
export interface SaveDraftRequest {
  challengeId: string;
  files: EditorFiles;
}

/**
 * Formats a storage key for draft caching, matching existing frontend convention.
 */
export function formatDraftStorageKey(userId: string | null | undefined, challengeId: string): string {
  return `${userId ?? "anon"}:${challengeId}`;
}
