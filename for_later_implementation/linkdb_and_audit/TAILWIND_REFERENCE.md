# 🎨 LinkDB GUI - Tailwind CSS Reference

**Design tokens, Tailwind classes, and styling reference**

**Version:** 1.0  
**Date:** 2025-11-12  
**Tailwind Version:** 4.0

---

## 📋 Table of Contents

1. [Color Palette](#color-palette)
2. [Typography System](#typography-system)
3. [Spacing System](#spacing-system)
4. [Common Class Patterns](#common-class-patterns)
5. [Responsive Design](#responsive-design)
6. [Dark Mode](#dark-mode)
7. [Component Styling Examples](#component-styling-examples)

---

## 🎨 Color Palette

### Primary Colors

#### Light Mode
```css
Primary Blue:     #2563EB  (blue-600)  --color-primary-blue-600
Primary Hover:    #1D4ED8  (blue-700)  --color-primary-blue-700
Primary Light:    #3B82F6  (blue-500)  --color-primary-blue-500
Focus Ring:       #3B82F6              --color-primary-focus-ring-light
```

#### Dark Mode
```css
Primary Blue:     #3B82F6  (blue-500)  --color-primary-blue-dark-500
Primary Hover:    #2563EB  (blue-600)  --color-primary-blue-dark-600
Primary Light:    #60A5FA  (blue-400)  --color-primary-blue-dark-400
Focus Ring:       #60A5FA              --color-primary-focus-ring-dark
```

**Tailwind Classes:**
```tsx
// Primary button
bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600

// Primary text/links
text-blue-600 dark:text-blue-400
```

---

### Background Colors

#### Light Mode
```css
Page Background:      #F3F4F6  (gray-100)   bg-gray-100
Card Background:      #FFFFFF  (white)      bg-white
Hover State:          #F9FAFB  (gray-50)    bg-gray-50
Secondary Background: #F3F4F6  (gray-100)   bg-gray-100
```

#### Dark Mode
```css
Page Background:      #111827  (gray-900)   dark:bg-gray-900
Card Background:      #1F2937  (gray-800)   dark:bg-gray-800
Hover State:          #374151  (gray-700)   dark:bg-gray-700
Secondary Background: #1F2937  (gray-800)   dark:bg-gray-800
Elevated:             #030712  (gray-950)   dark:bg-gray-950
```

**Common Pattern:**
```tsx
className="bg-white dark:bg-gray-800"
```

---

### Text Colors

#### Light Mode
```css
Primary Text:    #111827  (gray-900)  text-gray-900
Secondary Text:  #4B5563  (gray-700)  text-gray-700
Muted Text:      #6B7280  (gray-600)  text-gray-600
Disabled Text:   #9CA3AF  (gray-400)  text-gray-400
```

#### Dark Mode
```css
Primary Text:    #F9FAFB  (gray-100)  dark:text-gray-100
Secondary Text:  #D1D5DB  (gray-300)  dark:text-gray-300
Muted Text:      #9CA3AF  (gray-400)  dark:text-gray-400
Disabled Text:   #6B7280  (gray-600)  dark:text-gray-600
```

**Common Pattern:**
```tsx
className="text-gray-900 dark:text-gray-100"
```

---

### Border Colors

#### Light Mode
```css
Default Border:  #E5E7EB  (gray-200)  border-gray-200
Input Border:    #D1D5DB  (gray-300)  border-gray-300
Divider:         #E5E7EB  (gray-200)  border-gray-200
```

#### Dark Mode
```css
Default Border:  #374151  (gray-700)  dark:border-gray-700
Input Border:    #4B5563  (gray-600)  dark:border-gray-600
Divider:         #374151  (gray-700)  dark:border-gray-700
```

**Common Pattern:**
```tsx
className="border border-gray-200 dark:border-gray-700"
```

---

### Status Colors

#### Success (Green)
```css
Light Mode:
  Text:       #10B981  (green-500)  text-green-500
  Background: #D1FAE5  (green-100)  bg-green-100
  Badge Text: #047857  (green-800)  text-green-800

Dark Mode:
  Text:       #34D399  (green-400)  dark:text-green-400
  Background: rgba(6, 78, 59, 0.3)  dark:bg-green-900/30
  Badge Text: #6EE7B7  (green-300)  dark:text-green-300
```

**Badge Pattern:**
```tsx
className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
```

#### Warning (Yellow)
```css
Light Mode:
  Text:       #F59E0B  (yellow-500)  text-yellow-500
  Background: #FEF3C7  (yellow-100)  bg-yellow-100
  Badge Text: #92400E  (yellow-800)  text-yellow-800

Dark Mode:
  Text:       #FBBF24  (yellow-400)  dark:text-yellow-400
  Background: rgba(120, 53, 15, 0.3)  dark:bg-yellow-900/30
  Badge Text: #FCD34D  (yellow-300)  dark:text-yellow-300
```

#### Danger (Red)
```css
Light Mode:
  Text:       #EF4444  (red-500)  text-red-500
  Background: #FEE2E2  (red-100)  bg-red-100
  Badge Text: #991B1B  (red-800)  text-red-800

Dark Mode:
  Text:       #F87171  (red-400)  dark:text-red-400
  Background: rgba(127, 29, 29, 0.3)  dark:bg-red-900/30
  Badge Text: #FCA5A5  (red-300)  dark:text-red-300
```

#### Info (Blue)
```css
Light Mode:
  Text:       #3B82F6  (blue-500)  text-blue-500
  Background: #DBEAFE  (blue-100)  bg-blue-100
  Badge Text: #1E40AF  (blue-800)  text-blue-800

Dark Mode:
  Text:       #60A5FA  (blue-400)  dark:text-blue-400
  Background: rgba(30, 58, 138, 0.3)  dark:bg-blue-900/30
  Badge Text: #93C5FD  (blue-300)  dark:text-blue-300
```

---

## ✍️ Typography System

### Font Family
```css
/* System font stack (from globals.css) */
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, ...
```

### Font Sizes & Line Heights

⚠️ **IMPORTANT:** Do NOT use Tailwind font size classes unless specifically requested!

Typography is handled by default HTML element styling in `globals.css`.

**Default sizes (do not override):**
```css
h1: 30px / 1.25 line-height
h2: 24px / 1.3 line-height
h3: 20px / 1.4 line-height
h4: 18px / 1.5 line-height
p:  16px / 1.5 line-height
small: 14px / 1.5 line-height
```

**Only use these if specifically needed:**
```tsx
text-xs     12px
text-sm     14px
text-base   16px
text-lg     18px
text-xl     20px
text-2xl    24px
text-3xl    30px
```

### Font Weights

⚠️ **IMPORTANT:** Do NOT use font weight classes unless specifically requested!

**If needed:**
```tsx
font-normal    400
font-medium    500
font-semibold  600
font-bold      700
```

---

## 📏 Spacing System

**Base:** 8px grid

### Spacing Scale
```
0     0px      (0)
1     4px      (0.5 × 8px)
2     8px      (1 × 8px)
3     12px     (1.5 × 8px)
4     16px     (2 × 8px)
5     20px     (2.5 × 8px)
6     24px     (3 × 8px)
8     32px     (4 × 8px)
10    40px     (5 × 8px)
12    48px     (6 × 8px)
16    64px     (8 × 8px)
20    80px     (10 × 8px)
24    96px     (12 × 8px)
32    128px    (16 × 8px)
```

### Common Spacing Uses

#### Padding
```tsx
p-0     0px
p-1     4px
p-2     8px
p-3     12px
p-4     16px
p-6     24px   ← MOST COMMON (Card padding)
p-8     32px   ← Page content padding

// Directional
px-4    16px horizontal
py-2    8px vertical
pt-4    16px top
pb-4    16px bottom
pl-4    16px left
pr-4    16px right
```

#### Margin
```tsx
m-0     0px
m-2     8px
m-4     16px
m-6     24px
m-8     32px

// Auto centering
mx-auto   horizontal centering
```

#### Gap (Flexbox/Grid)
```tsx
gap-2   8px
gap-4   16px
gap-6   24px   ← MOST COMMON
gap-8   32px
```

### Standard Measurements

**Card:**
- Padding: `p-6` (24px)
- Border radius: `rounded-lg` (8px)

**Page Content:**
- Padding: `p-8` (32px)
- Max width: `max-w-7xl` (1280px)

**Grid:**
- Gap: `gap-6` (24px)

**Button:**
- Padding: `px-4 py-2` (16px × 8px)
- Border radius: `rounded-lg` (8px)

**Input:**
- Padding: `px-4 py-2` (16px × 8px)
- Border radius: `rounded-lg` (8px)

---

## 🎯 Common Class Patterns

### Card Component
```tsx
className="
  bg-white dark:bg-gray-800
  border border-gray-200 dark:border-gray-700
  rounded-lg
  p-6
  shadow-sm
"
```

### Button Primary
```tsx
className="
  px-4 py-2
  bg-blue-600 hover:bg-blue-700
  dark:bg-blue-500 dark:hover:bg-blue-600
  text-white
  rounded-lg
  transition-colors
"
```

### Button Secondary
```tsx
className="
  px-4 py-2
  bg-gray-200 hover:bg-gray-300
  dark:bg-gray-700 dark:hover:bg-gray-600
  text-gray-900 dark:text-gray-100
  rounded-lg
  transition-colors
"
```

### Input Field
```tsx
className="
  w-full
  px-4 py-2
  bg-white dark:bg-gray-800
  border border-gray-300 dark:border-gray-600
  rounded-lg
  text-gray-900 dark:text-gray-100
  focus:ring-2 focus:ring-blue-500
  focus:outline-none
"
```

### Badge
```tsx
// Success
className="
  px-2.5 py-0.5
  bg-green-100 dark:bg-green-900/30
  text-green-800 dark:text-green-300
  text-xs
  rounded-full
"

// Warning
className="
  px-2.5 py-0.5
  bg-yellow-100 dark:bg-yellow-900/30
  text-yellow-800 dark:text-yellow-300
  text-xs
  rounded-full
"

// Danger
className="
  px-2.5 py-0.5
  bg-red-100 dark:bg-red-900/30
  text-red-800 dark:text-red-300
  text-xs
  rounded-full
"
```

### Table Row (Hoverable)
```tsx
className="
  border-b border-gray-200 dark:border-gray-700
  hover:bg-gray-50 dark:hover:bg-gray-700/50
  cursor-pointer
  transition-colors
"
```

### Navigation Item (Active)
```tsx
// Active
className="
  flex items-center gap-3
  px-4 py-2
  bg-blue-50 dark:bg-blue-900/20
  text-blue-600 dark:text-blue-400
  rounded-lg
"

// Inactive
className="
  flex items-center gap-3
  px-4 py-2
  text-gray-700 dark:text-gray-300
  hover:bg-gray-100 dark:hover:bg-gray-700
  rounded-lg
  transition-colors
"
```

---

## 📱 Responsive Design

### Breakpoints
```css
sm:   640px   /* Small tablet */
md:   768px   /* Tablet */
lg:   1024px  /* Desktop */
xl:   1280px  /* Large desktop */
2xl:  1536px  /* Extra large desktop */
```

### Common Responsive Patterns

#### Grid Layout
```tsx
className="
  grid 
  grid-cols-1        // Mobile: 1 column
  md:grid-cols-2     // Tablet: 2 columns
  lg:grid-cols-4     // Desktop: 4 columns
  gap-6
"
```

#### Flex Direction
```tsx
className="
  flex 
  flex-col           // Mobile: vertical
  md:flex-row        // Tablet+: horizontal
  gap-4
"
```

#### Hide/Show Elements
```tsx
// Hide on mobile, show on desktop
className="hidden lg:block"

// Show on mobile, hide on desktop
className="block lg:hidden"
```

#### Responsive Padding
```tsx
className="
  p-4               // Mobile: 16px
  md:p-6            // Tablet: 24px
  lg:p-8            // Desktop: 32px
"
```

#### Responsive Text Size (if needed)
```tsx
className="
  text-sm           // Mobile: 14px
  md:text-base      // Tablet: 16px
  lg:text-lg        // Desktop: 18px
"
```

---

## 🌓 Dark Mode

### How it Works

Dark mode is activated by adding the `dark` class to `<html>` element:

```typescript
// Enable dark mode
document.documentElement.classList.add('dark');

// Disable dark mode
document.documentElement.classList.remove('dark');
```

### Styling Pattern

**Always provide both light and dark variants:**

```tsx
className="
  bg-white dark:bg-gray-800
  text-gray-900 dark:text-gray-100
  border-gray-200 dark:border-gray-700
"
```

### Dark Mode Checklist

For every component:
- [ ] Background colors have `dark:` variant
- [ ] Text colors have `dark:` variant
- [ ] Border colors have `dark:` variant
- [ ] Hover states work in both modes
- [ ] Charts use appropriate colors
- [ ] Icons/SVGs visible in both modes

### Testing Dark Mode

1. Toggle theme in app header
2. Press `Cmd/Ctrl + /`
3. Check all components
4. Verify readability
5. Check contrast ratios

---

## 💼 Component Styling Examples

### Full Card Example
```tsx
<div className="
  bg-white dark:bg-gray-800
  border border-gray-200 dark:border-gray-700
  rounded-lg
  p-6
  shadow-sm
  hover:shadow-md
  transition-shadow
">
  <h3 className="
    text-gray-900 dark:text-gray-100
    mb-4
  ">
    Card Title
  </h3>
  <p className="
    text-gray-600 dark:text-gray-400
  ">
    Card content goes here
  </p>
</div>
```

### Full Button Example
```tsx
<button className="
  px-4 py-2
  bg-blue-600 hover:bg-blue-700
  dark:bg-blue-500 dark:hover:bg-blue-600
  text-white
  rounded-lg
  font-medium
  transition-colors
  focus:outline-none
  focus:ring-2
  focus:ring-blue-500
  focus:ring-offset-2
  dark:focus:ring-offset-gray-900
  disabled:opacity-50
  disabled:cursor-not-allowed
">
  Click Me
</button>
```

### Full Input Example
```tsx
<input
  type="text"
  placeholder="Enter text..."
  className="
    w-full
    px-4 py-2
    bg-white dark:bg-gray-800
    border border-gray-300 dark:border-gray-600
    rounded-lg
    text-gray-900 dark:text-gray-100
    placeholder-gray-400 dark:placeholder-gray-500
    focus:outline-none
    focus:ring-2
    focus:ring-blue-500
    focus:border-transparent
    transition-all
  "
/>
```

---

## 🎨 Shadows

```tsx
shadow-sm    Small shadow (cards)
shadow       Default shadow
shadow-md    Medium shadow (elevated cards)
shadow-lg    Large shadow (modals, dropdowns)
shadow-xl    Extra large shadow
shadow-2xl   Largest shadow

// Dark mode variants
dark:shadow-none
dark:shadow-sm
```

**Common usage:**
```tsx
// Card
className="shadow-sm hover:shadow-md transition-shadow"

// Modal
className="shadow-lg"
```

---

## 📐 Border Radius

```tsx
rounded-none     0px
rounded-sm       2px
rounded          4px
rounded-md       6px
rounded-lg       8px    ← MOST COMMON
rounded-xl       12px
rounded-2xl      16px
rounded-3xl      24px
rounded-full     9999px (perfect circle)
```

**Standard uses:**
- Cards: `rounded-lg` (8px)
- Buttons: `rounded-lg` (8px)
- Inputs: `rounded-lg` (8px)
- Badges: `rounded-full` (9999px)
- Avatars: `rounded-full` (9999px)

---

## 🔄 Transitions

```tsx
transition             All properties
transition-colors      Only colors
transition-opacity     Only opacity
transition-shadow      Only shadow
transition-transform   Only transform

// Duration
duration-100   100ms
duration-200   200ms
duration-300   300ms  ← MOST COMMON
duration-500   500ms

// Easing
ease-linear
ease-in
ease-out
ease-in-out   ← MOST COMMON
```

**Common pattern:**
```tsx
className="transition-colors duration-300 ease-in-out"
```

---

## ✅ Styling Checklist

When styling a component:

- [ ] Use Tailwind utility classes
- [ ] Provide `dark:` variants for all colors
- [ ] Follow 8px spacing grid
- [ ] Use consistent border-radius (`rounded-lg`)
- [ ] Add transitions for interactive elements
- [ ] Don't override typography unless requested
- [ ] Test in both light and dark mode
- [ ] Make responsive (sm:, md:, lg:)

---

## 🎉 Summary

**Color System:**
- Primary: Blue (#2563EB / #3B82F6)
- Backgrounds: Gray scale
- Status: Green, Yellow, Red, Blue
- All with light/dark variants

**Spacing:**
- Base: 8px grid
- Card padding: 24px (p-6)
- Grid gaps: 24px (gap-6)

**Typography:**
- Don't override unless requested
- Handled by globals.css

**Dark Mode:**
- Add `dark:` to all color classes
- Test both modes

**Responsive:**
- Mobile-first
- Use sm:, md:, lg: breakpoints

---

**For complete color tokens, see `/styles/globals.css`**

**For component examples, see `COMPONENT_API.md`**

**For development guide, see `DEVELOPER_GUIDE.md`**
