'use client'

import { useTransition } from 'react'
import { login } from '@/app/actions/auth'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card'
import { toast } from 'sonner'
import Image from 'next/image'

export function LoginForm() {
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await login(formData)
      if (result?.error) {
        toast.error(result.error)
      }
    })
  }

  return (
    <Card className="w-full max-w-md mx-auto border-border/50 bg-card/50 backdrop-blur-xl shadow-2xl">
      <CardHeader className="space-y-2 text-center pb-8">
        <div className="w-16 h-16 rounded-xl mx-auto flex items-center justify-center mb-4 shadow-lg shadow-accent/20 overflow-hidden">
          <Image src="/ctrlogo.avif" alt="CTR Nexus" width={64} height={64} className="w-full h-full object-contain" unoptimized />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight">CTR Nexus Finance</CardTitle>
        <CardDescription className="text-muted-foreground">
          Entre com suas credenciais de acesso
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="seu@email.com"
              required
              className="bg-background/50 border-border/50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              className="bg-background/50 border-border/50"
            />
          </div>
          <Button type="submit" className="w-full mt-4 h-11" disabled={isPending}>
            {isPending ? 'Entrando...' : 'Acessar Sistema'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
