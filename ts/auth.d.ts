export interface User {
    id: number;
    name: string;
    email: string;
    password: string;
    role: "admin" | "manager" | "viewer";
}
export declare function getSession(): User | null;
export declare function saveSession(user: User): void;
export declare function clearSession(): void;
export declare function requireAuth(): boolean;
export declare function redirectIfLoggedIn(): void;
export declare function initLogin(): void;
export declare function initRegister(): void;
