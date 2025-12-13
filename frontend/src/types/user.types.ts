/**
 * User Types
 */

export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
    id: string;
    email: string;
    role: UserRole;
    firstName?: string;
    lastName?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Student extends User {
    role: 'student';
}

export interface Teacher extends User {
    role: 'teacher';
}

export interface Admin extends User {
    role: 'admin';
}

export interface AuthTokens {
    accessToken: string;
    refreshToken?: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterData {
    email: string;
    password: string;
    role: UserRole;
    firstName?: string;
    lastName?: string;
}
