export const plural = (number: number, one: string, some: string, many: string): string => {
    // languages with two forms, like English, use the first one for 1 only: 31 technologies
    if (some === many) return `${number} ${Math.abs(number) === 1 ? one : many}`
    const n = Math.abs(number) % 100, n1 = n % 10
    if ((n > 10 && n < 20) || n === 0) return `${number} ${many}`
    if (n1 > 1 && n1 < 5) return `${number} ${some}`
    if (n1 === 1) return `${number} ${one}`
    return `${number} ${many}`
}
