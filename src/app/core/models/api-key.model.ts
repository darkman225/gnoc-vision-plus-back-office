/** Mirrors backend `ApiKey` entity — never carries the hashed/raw key value. */
export interface ApiKey {
  id: string;
  name: string;
  scopes: string[];
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface CreateApiKeyRequest {
  name: string;
  scopes: string[];
}

/** Only the create response ever carries the raw key, and only once. */
export interface CreatedApiKey extends ApiKey {
  rawKey: string;
}
