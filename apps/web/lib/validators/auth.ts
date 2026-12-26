import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Introduz um endereço de e-mail válido"),
  password: z.string().min(1, "Introduz a tua palavra-passe"),
})

export const registerSchema = z.object({
  name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres").max(50, "O nome é demasiado longo"),
  username: z.string().min(3, "Usa pelo menos 3 caracteres").max(20, "Usa no máximo 20 caracteres").regex(/^[a-zA-Z0-9_]+$/, "Usa apenas letras, números e underscore"),
  email: z.string().trim().toLowerCase().email("Introduz um endereço de e-mail válido"),
  password: z.string().min(8, "A palavra-passe deve ter pelo menos 8 caracteres").max(100).regex(/[A-Z]/, "Inclui pelo menos uma letra maiúscula").regex(/[0-9]/, "Inclui pelo menos um número"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As palavras-passe não coincidem",
  path: ["confirmPassword"],
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
