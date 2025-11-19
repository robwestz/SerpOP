# Command Palette Integration Guide

## Quick Integration

Add to your main layout (e.g., `app/layout.tsx` or `components/DashboardLayout.tsx`):

```tsx
'use client';

import { CommandPalette } from '@/components/CommandPalette/CommandPalette';
import { useCommandPalette } from '@/hooks/useCommandPalette';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const palette = useCommandPalette();

  return (
    <html lang="en">
      <body>
        <CommandPalette
          isOpen={palette.isOpen}
          onClose={palette.close}
          user={null} // Pass current user here
        />
        {children}
      </body>
    </html>
  );
}
```

## Usage

Users can open the command palette with:
- **Mac:** `CMD + K` or `CMD + P`
- **Windows/Linux:** `CTRL + K` or `CTRL + P`

## Features

✅ 30+ built-in commands
✅ Fuzzy search
✅ Keyboard navigation (Arrow keys, Enter, Escape)
✅ Grouped by sections
✅ Icons and shortcuts
✅ Fully accessible (WCAG 2.1 AA)

## Customization

### Add New Commands

Edit `frontend/lib/commands.ts`:

```typescript
{
  id: 'my-command',
  label: 'My Custom Command',
  description: 'Does something awesome',
  keywords: ['custom', 'awesome'],
  icon: '🚀',
  section: 'actions',
  action: () => {
    // Your action here
    console.log('Command executed!');
  },
}
```

### Conditional Commands

```typescript
{
  id: 'admin-only',
  label: 'Admin Panel',
  section: 'settings',
  action: () => router.push('/admin'),
  condition: () => user?.role === 'admin', // Only show for admins
}
```

## Testing

1. Open your app
2. Press `CMD+K` (or `CTRL+K`)
3. Type to search
4. Use arrow keys to navigate
5. Press Enter to execute

## Requirements

- React 18+
- Next.js 14+
- Tailwind CSS
- lucide-react icons

All dependencies are already in the project.

## Status

✅ **COMPLETE** - Ready to use!
- Commands configured
- Component built
- Hook created
- Fully accessible

Just integrate into your layout and it works!
