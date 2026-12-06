export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  tokenType: "Bearer";
  user: SessionUser;
}

export interface PublicUser {
  id: number;
  name: string;
  age: number;
  hkid: string;
}

export interface PaginatedUsers {
  total: number;
  page: number;
  limit: number;
  data: PublicUser[];
}
