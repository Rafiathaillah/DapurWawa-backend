import { User } from '@prisma/client';

export interface UserResponse {
  id: number;
  name: string;
  email: string;
  bio: string | null;
  createdAt: Date;
}

export interface AuthResponse {
  accessToken: string;
  user: UserResponse;
}

export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    createdAt: user.createdAt,
  };
}
