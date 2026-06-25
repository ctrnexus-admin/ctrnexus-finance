"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

import { cn } from "@/lib/utils"

export function ThemeToggle({ isCollapsed }: { isCollapsed?: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <div className="h-9 w-full rounded-full bg-muted/50 animate-pulse" />
  }

  if (isCollapsed) {
    return (
      <button 
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="h-9 w-9 rounded-full flex items-center justify-center hover:bg-accent hover:text-accent-foreground outline-hidden transition-colors"
        title="Trocar tema"
      >
        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        <span className="sr-only">Trocar tema</span>
      </button>
    )
  }

  return (
    <div className="flex bg-muted/50 p-1 rounded-full border border-border/50 items-center w-full shadow-inner">
      <button 
        onClick={() => setTheme('light')} 
        className={cn(
          "flex-1 flex items-center justify-center gap-2 rounded-full py-1.5 px-3 text-sm font-medium transition-all duration-300 outline-none", 
          theme === 'light' 
            ? 'bg-background shadow-md text-foreground scale-100' 
            : 'text-muted-foreground hover:text-foreground scale-95 hover:scale-100'
        )}
      >
        <Sun className="h-4 w-4" /> Claro
      </button>
      <button 
        onClick={() => setTheme('dark')} 
        className={cn(
          "flex-1 flex items-center justify-center gap-2 rounded-full py-1.5 px-3 text-sm font-medium transition-all duration-300 outline-none", 
          theme === 'dark' 
            ? 'bg-background shadow-md text-foreground scale-100' 
            : 'text-muted-foreground hover:text-foreground scale-95 hover:scale-100'
        )}
      >
        <Moon className="h-4 w-4" /> Escuro
      </button>
    </div>
  )
}
