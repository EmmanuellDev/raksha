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

export type Language = "or" | "hi" | "en";

export interface AuthUser {
  id: number;
  name: string;
  phone: string;
  phone_verified: boolean;
  family_id: number | null;
}

export interface Family {
  id: number;
  name: string;
  district: string;
  preferred_language: Language;
  safety_score: number;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: AuthUser;
}

export interface AccessTokenResponse {
  access_token: string;
  token_type: "bearer";
}

export interface MeResponse {
  user: AuthUser;
  family: Family | null;
}

export interface RegisterRequest {
  firebase_id_token: string;
  name: string;
  pin: string;
  family: { name: string; district: string; preferred_language: Language };
}

export interface LoginRequest {
  phone: string;
  pin: string;
}
