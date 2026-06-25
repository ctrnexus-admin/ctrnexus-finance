'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, History, Settings, LogOut, PanelLeftOpen, PanelLeftClose } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/participantes', label: 'Participantes', icon: Users },
  { href: '/fechamentos', label: 'Fechamentos', icon: History },
  { href: '/configuracoes', label: 'Configurações', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)

  return (
    <aside className={cn(
      "z-20 border-r border-border bg-card/50 backdrop-blur-sm hidden md:flex flex-col h-screen sticky top-0 transition-all duration-300 relative group",
      isCollapsed ? "w-20" : "w-64"
    )}>
      <div className={cn("flex w-full pt-4 px-4", isCollapsed ? "justify-center" : "justify-end")}>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="h-8 w-8 text-muted-foreground hover:text-foreground hidden md:flex"
        >
          {isCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </Button>
      </div>

      <div className={cn("px-6 pb-6 pt-2 flex items-center", isCollapsed ? "justify-center" : "gap-2")}>
        <Image src="/ctrlogo.avif" alt="CTR Nexus" width={100} height={100} className="w-10 h-10 object-contain shrink-0" unoptimized />
        {!isCollapsed && (
          <h1 className="text-md font-semibold tracking-tight text-foreground whitespace-nowrap overflow-hidden">
            NEXUS FINANCE
          </h1>
        )}
      </div>
      
      <nav className="flex-1 px-4 space-y-1 overflow-hidden">
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isCollapsed ? item.label : undefined}
              className={cn(
                "flex items-center rounded-md text-base font-medium transition-colors",
                isCollapsed ? "justify-center py-3" : "gap-3 px-3 py-2.5",
                isActive 
                  ? 'bg-accent text-accent-foreground' 
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <item.icon className="w-5 h-5 md:w-6 md:h-6 shrink-0" />
              {!isCollapsed && <span className="whitespace-nowrap">{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border mt-auto flex flex-col gap-2 overflow-hidden">
        <div className={cn("flex w-full", isCollapsed ? "justify-center" : "px-3")}>
          <ThemeToggle isCollapsed={isCollapsed} />
        </div>
        <button
          onClick={() => logout()}
          title={isCollapsed ? 'Sair' : undefined}
          className={cn(
            "flex w-full items-center rounded-md text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors",
            isCollapsed ? "justify-center py-3" : "gap-3 px-3 py-2"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!isCollapsed && <span className="whitespace-nowrap">Sair</span>}
        </button>
      </div>
    </aside>
  )
}
