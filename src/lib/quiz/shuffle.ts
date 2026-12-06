export function randomIndex(n: number): number {
  const limit = 0x100000000 - (0x100000000 % n)
  const buf = new Uint32Array(1)
  do crypto.getRandomValues(buf)
  while (buf[0] >= limit)
  return buf[0] % n
}

export function shuffled(length: number): number[] {
  const order = Array.from({ length }, (_, i) => i)
  for (let i = length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
