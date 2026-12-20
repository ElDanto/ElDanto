/** Address without the protocol, www and a trailing slash */
export const bare = (url: string): string => url.replace(/^(mailto:|tel:|https?:\/\/(www\.)?)/, '').replace(/\/$/, '')
