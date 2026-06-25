'use client'

import { Menu } from 'lucide-react'
import { Button } from '../ui/button'
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '../ui/sheet'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { LayoutDashboard, Users, History, Settings, LogOut } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { useState } from 'react'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/participantes', label: 'Participantes', icon: Users },
  { href: '/fechamentos', label: 'Fechamentos', icon: History },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

export function Header() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  
  const currentItem = navItems.find(item => item.href === pathname)
  const title = currentItem ? currentItem.label : 'CTR Nexus'

  return (
    <header className="h-14 border-b border-border bg-background/80 backdrop-blur-md flex items-center px-4 md:px-6 sticky top-0 z-10">
      {/* Mobile hamburger menu removido: usando BottomNav */}
      <h2 className="text-lg font-medium text-foreground">{title}</h2>
    </header>
  )
}
