"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { loginSchema, type LoginInput } from "@/lib/validators/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { FalaBrand } from "@/components/brand/FalaBrand"

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState("")
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginInput) => {
    setError("")
    try {
      const result = await signIn("credentials", { email: data.email, password: data.password, redirect: false })
      if (result?.error) { setError("O e-mail ou a palavra-passe não estão corretos."); return }
      const callbackUrl = new URLSearchParams(window.location.search).get("callbackUrl")
      const destination = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/posts"
      window.location.assign(destination)
      router.refresh()
    } catch {
      setError("Não foi possível iniciar sessão neste momento. Tenta novamente.")
    }
  }

  return (
    <Card className="fala-auth-card w-full border-0 shadow-none">
      <CardHeader className="space-y-3 px-7 pb-5 pt-8 sm:px-9">
        <div className="mb-2 lg:hidden"><FalaBrand compact /></div>
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#b58a00]">Que bom ter-te de volta</p>
        <CardTitle className="text-[32px] font-semibold tracking-[-.055em] text-[#111b3a] dark:text-[#f8fafc]">Entra no Fala!.</CardTitle>
        <CardDescription className="text-sm leading-6">Continua as conversas e as ideias que te interessam.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5 px-7 sm:px-9">
        {process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true" && <Button type="button" variant="outline" className="h-12 w-full rounded-xl border-[#e7e9ef] bg-white" onClick={() => signIn("google", { callbackUrl: new URLSearchParams(window.location.search).get("callbackUrl") || "/posts" })}>Continuar com Google</Button>}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div className="space-y-2">
            <Label htmlFor="email">Endereço de e-mail</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="nome@exemplo.com" className="fala-auth-input" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between"><Label htmlFor="password">Palavra-passe</Label></div>
            <Input id="password" type="password" autoComplete="current-password" placeholder="A tua palavra-passe" className="fala-auth-input" {...register("password")} />
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>
          <Button type="submit" className="fala-auth-submit w-full" disabled={isSubmitting}>{isSubmitting ? "A entrar..." : "Entrar na comunidade"}</Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center px-7 pb-8 pt-3 sm:px-9">
        <div className="space-y-3 text-center"><p className="text-sm text-muted-foreground">Ainda não tens conta? <Link href="/register" onClick={(event) => { event.preventDefault(); window.location.assign("/register" + window.location.search) }} className="font-semibold text-[#a67c00] hover:underline">Criar a minha conta</Link></p><p className="text-xs text-muted-foreground">Só queres espreitar? <Link href="/posts" className="font-semibold text-[#a67c00] hover:underline">Entrar como visitante</Link></p></div>
      </CardFooter>
    </Card>
  )
}
