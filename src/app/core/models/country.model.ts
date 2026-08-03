/** Mirrors backend `Country` entity — `code` is the natural key, not a UUID. */
export interface Country {
  code: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCountryRequest {
  code: string;
  name: string;
}

export interface UpdateCountryRequest {
  name: string;
}
