export type UserRole = 'ADMIN' | 'USER' | string;

export interface User {
  id: number;
  name: string;
  email: string;
  password?: string;
  phone: string;
  birthday: string;
  avatar?: string;
  gender: boolean;
  role: UserRole;
}

export interface UpdateUserPayload {
  id: number;
  name: string;
  email: string;
  phone: string;
  birthday: string;
  gender: boolean;
  role: UserRole;
}

export interface CreateUserPayload {
  id?: number;
  name: string;
  email: string;
  password: string;
  phone: string;
  birthday: string;
  gender: boolean;
  role: UserRole;
}

