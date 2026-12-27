"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { registerSchema, type RegisterInput } from "@/lib/validators/auth"
import { trpc } from "@/lib/trpc/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FalaBrand } from "@/components/brand/FalaBrand"

export default function RegisterPage() {
  const router = useRouter()
  const [serverError, setServerError] = useState("")
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) })
  const registerMutation = trpc.user.register.useMutation()

  const onSubmit = async (data: RegisterInput) => {
    setServerError("")
    try {
      await registerMutation.mutateAsync(data)
      const result = await signIn("credentials", { email: data.email, password: data.password, redirect: false })
      if (result?.error) { setServerError("A conta foi criada. Entra agora com o teu e-mail e palavra-passe."); router.push("/login" + window.location.search); return }
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl")
      const destination = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/posts"
      window.location.assign(destination)
      router.refresh()
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err ? String((err as { message: unknown }).message) : ""
      if (/already in use|email/i.test(message)) setServerError("Este endereço de e-mail já está associado a uma conta.")
      else if (/username|taken/i.test(message)) setServerError("Este nome de utilizador já está ocupado.")
      else setServerError("Não foi possível criar a conta agora. Confirma a ligação e tenta novamente.")
    }
  }

  return (
    <Card className="fala-auth-card w-full border-0 shadow-none">
      <CardHeader className="space-y-3 px-7 pb-4 pt-7 sm:px-9">
        <div className="mb-1 lg:hidden"><FalaBrand compact /></div>
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#b58a00]">O teu lugar começa aqui</p>
        <CardTitle className="text-[32px] font-semibold tracking-[-.055em] text-[#111b3a] dark:text-[#f8fafc]">Cria o teu espaço.</CardTitle>
        <CardDescription className="text-sm leading-6">Uma conta tua, para partilhares ideias e encontrares novas perspetivas.</CardDescription>
      </CardHeader>
      <CardContent className="px-7 sm:px-9">
        {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" && <Button type="button" variant="outline" className="mb-4 h-12 w-full rounded-xl border-[#e7e9ef] bg-white" onClick={() => signIn("google", { callbackUrl: new URLSearchParams(window.location.search).get("callbackUrl") || "/posts" })}>Criar conta com Google</Button>}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          {serverError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">{serverError}</div>}
          <div className="space-y-1.5">
            <Label htmlFor="name">Como te chamas?</Label>
            <Input id="name" autoComplete="name" placeholder="O teu nome" className="fala-auth-input" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">Escolhe um nome de utilizador</Label>
            <Input id="username" autoComplete="username" placeholder="ex.: ana_silva" className="fala-auth-input" {...register("username")} />
            {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Endereço de e-mail</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="nome@exemplo.com" className="fala-auth-input" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="password">Palavra-passe</Label>
              <Input id="password" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" className="fala-auth-input" {...register("password")} />
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Repete a palavra-passe</Label>
              <Input id="confirmPassword" type="password" autoComplete="new-password" placeholder="Confirma-a" className="fala-auth-input" {...register("confirmPassword")} />
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
            </div>
          </div>
          <p className="pt-1 text-[11px] leading-5 text-muted-foreground">A mesma conta também funciona no Me Faça Entender. Usa sempre este mesmo e-mail e palavra-passe.</p>
          <Button type="submit" className="fala-auth-submit mt-1 w-full" disabled={isSubmitting}>{isSubmitting ? "A preparar o teu espaço..." : "Criar conta no Fala!"}</Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center px-7 pb-7 pt-4 sm:px-9">
        <div className="space-y-3 text-center"><p className="text-sm text-muted-foreground">Já tens conta? <Link href="/login" className="font-semibold text-[#a67c00] hover:underline">Iniciar sessão</Link></p><p className="text-xs text-muted-foreground">Ainda não queres registar-te? <Link href="/posts" className="font-semibold text-[#a67c00] hover:underline">Explorar como visitante</Link></p></div>
      </CardFooter>
    </Card>
  )
}
