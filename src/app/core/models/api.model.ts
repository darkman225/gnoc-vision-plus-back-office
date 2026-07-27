/** Every paginated list response — contract §5. */
export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** Default Nest error shape — contract §5. */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
}
