// Acesso de visitante durante os primeiros 30 dias do lançamento (26/12/2026).
// Se a data pública de lançamento mudar, atualizar este prazo.
export const GUEST_ACCESS_END = new Date("2027-01-25T23:59:59.999Z")
export const isGuestAccessActive = () => Date.now() <= GUEST_ACCESS_END.getTime()
