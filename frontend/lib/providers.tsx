'use client'

import * as React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { Toaster } from '@/components/ui/toaster'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { CommandPalette } from '@/components/CommandPalette/CommandPalette'
import { useCommandPalette } from '@/hooks/useCommandPalette'
import { useAuthStore } from '@/lib/store/auth-store'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
})

export function Providers({ children }: { children: React.ReactNode }) {
  const palette = useCommandPalette()
  const user = useAuthStore((state) => state.user)

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <NextThemesProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <CommandPalette
            isOpen={palette.isOpen}
            onClose={palette.close}
            user={user}
          />
          <Toaster />
        </NextThemesProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
