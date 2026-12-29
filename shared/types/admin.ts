export interface AdminUser {
    id: string
    username: string
    role: 'root' | 'admin' | 'moderator' | 'guest'
}
