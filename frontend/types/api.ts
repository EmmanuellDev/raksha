export interface ApiErrorBody {
  error: { code: string; message: string; request_id: string | null };
}

export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface HealthStatus {
  status: "ok";
  database: "ok";
}
