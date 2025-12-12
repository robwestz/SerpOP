# 🚀 LinkDB GUI - Setup & Development Guide

**Complete setup, development, and deployment guide**

**Version:** 1.0  
**Date:** 2025-11-12

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Development](#development)
4. [Project Structure](#project-structure)
5. [Available Scripts](#available-scripts)
6. [Environment Configuration](#environment-configuration)
7. [Building for Production](#building-for-production)
8. [Deployment](#deployment)
9. [Troubleshooting](#troubleshooting)
10. [Best Practices](#best-practices)

---

## ✅ Prerequisites

### Required Software

#### Node.js & npm
```bash
# Check versions
node --version   # Should be v18+ or v20+
npm --version    # Should be v9+ or v10+
```

**Install Node.js:**
- Download from: https://nodejs.org/
- Recommended: LTS version (v20+)

#### Git (Optional but recommended)
```bash
git --version
```

### Recommended Tools

- **VS Code** - Code editor with React/TypeScript support
- **VS Code Extensions:**
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - TypeScript and JavaScript Language Features

---

## 📦 Installation

### 1. Clone or Download Project

**Option A: Clone with Git**
```bash
git clone <repository-url>
cd linkdb-gui
```

**Option B: Download ZIP**
- Download and extract project files
- Navigate to project directory in terminal

### 2. Install Dependencies

```bash
npm install
```

This will install:
- React 18+
- TypeScript
- Tailwind CSS 4.0
- Recharts (charts)
- Motion/React (animations)
- Lucide React (icons)
- Shadcn UI components
- All other dependencies

**Expected installation time:** 2-5 minutes

### 3. Verify Installation

```bash
# Check if node_modules exists
ls node_modules

# Try running the dev server
npm run dev
```

If successful, you should see:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 4. Open in Browser

Navigate to: `http://localhost:5173/`

You should see the LinkDB GUI Dashboard!

---

## 💻 Development

### Starting Development Server

```bash
npm run dev
```

**What this does:**
- Starts Vite dev server
- Enables hot module replacement (HMR)
- Opens on `http://localhost:5173/`
- Watches for file changes

**Features:**
- ⚡ Instant hot reload
- 🔍 TypeScript type checking
- 🎨 Tailwind CSS compilation
- 📦 Module bundling

### Development Workflow

1. **Start dev server:**
   ```bash
   npm run dev
   ```

2. **Make changes** to files in `/components`, `/hooks`, etc.

3. **See changes instantly** in browser (HMR)

4. **Check console** for errors/warnings

5. **Test in both light and dark mode**

6. **Test responsive** (resize browser or use DevTools)

### Hot Module Replacement (HMR)

**Automatic reload** when you save files:
- Component changes → instant update
- Style changes → instant update
- No page refresh needed

**Manual refresh needed for:**
- App.tsx changes (sometimes)
- Adding new dependencies
- Changing Tailwind config

---

## 📁 Project Structure

```
linkdb-gui/
│
├── public/                   # Static assets (if any)
│
├── src/                      # Source code (or root)
│   ├── App.tsx              # Main app component
│   │
│   ├── components/
│   │   ├── layout/          # Layout components
│   │   ├── pages/           # Page components (7 pages)
│   │   ├── common/          # Reusable UI components
│   │   ├── navigation/      # Navigation components
│   │   ├── charts/          # Chart components
│   │   ├── tables/          # Table components
│   │   └── ui/              # Shadcn UI components
│   │
│   ├── hooks/               # Custom React hooks
│   │   ├── useKeyboardShortcuts.tsx
│   │   └── useLocalStorage.tsx
│   │
│   └── styles/
│       ├── globals.css      # Global styles + design tokens
│       └── design_prompt.md # Design specification
│
├── Documentation/
│   ├── DEVELOPER_GUIDE.md
│   ├── COMPONENT_API.md
│   ├── TAILWIND_REFERENCE.md
│   ├── ARCHITECTURE.md
│   └── SETUP_GUIDE.md       # This file
│
├── package.json             # Dependencies & scripts
├── tsconfig.json            # TypeScript configuration
├── tailwind.config.js       # Tailwind configuration (if exists)
├── vite.config.ts           # Vite configuration
└── README.md                # Project README
```

---

## 🔧 Available Scripts

### Development

```bash
# Start development server
npm run dev

# Start with specific port
npm run dev -- --port 3000

# Start with host exposed (for testing on other devices)
npm run dev -- --host
```

### Building

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

### Linting & Formatting

```bash
# Run ESLint
npm run lint

# Fix ESLint errors automatically
npm run lint:fix

# Format code with Prettier (if configured)
npm run format
```

### Type Checking

```bash
# TypeScript type check
npx tsc --noEmit
```

---

## 🌍 Environment Configuration

### Environment Variables (if needed)

Create `.env` file in root:

```env
# API Configuration (future)
VITE_API_URL=https://api.linkdb.com
VITE_API_KEY=your_api_key_here

# Feature Flags
VITE_ENABLE_ANALYTICS=false
VITE_ENABLE_DEBUG=true
```

**Usage in code:**
```typescript
const apiUrl = import.meta.env.VITE_API_URL;
```

**Important:**
- Prefix with `VITE_` for Vite projects
- Never commit `.env` with real API keys
- Use `.env.example` for documentation

### LocalStorage Configuration

**Current localStorage keys:**
```typescript
linkdb-theme         // boolean: dark mode state
linkdb-active-route  // string: current page
```

**Clear localStorage:**
```javascript
// In browser console
localStorage.clear()

// Or specific key
localStorage.removeItem('linkdb-theme')
```

---

## 🏗️ Building for Production

### Build Command

```bash
npm run build
```

**What happens:**
1. TypeScript compilation
2. Tailwind CSS optimization (purges unused classes)
3. JavaScript bundling & minification
4. Asset optimization
5. Output to `dist/` folder

**Output:**
```
dist/
├── assets/
│   ├── index-[hash].js      # Bundled JavaScript
│   └── index-[hash].css     # Bundled CSS
└── index.html               # Entry point
```

**Build time:** ~30-60 seconds

### Preview Production Build

```bash
npm run preview
```

Opens production build on `http://localhost:4173/`

**Use this to:**
- Test production build locally
- Verify bundle size
- Check performance
- Test before deployment

---

## 🚀 Deployment

### Option 1: Vercel (Recommended)

**1. Install Vercel CLI:**
```bash
npm install -g vercel
```

**2. Deploy:**
```bash
vercel
```

**3. Production deployment:**
```bash
vercel --prod
```

**Automatic deployments:**
- Connect GitHub repository to Vercel
- Auto-deploy on git push
- Preview deployments for PRs

**Configuration (`vercel.json`):**
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite"
}
```

---

### Option 2: Netlify

**1. Install Netlify CLI:**
```bash
npm install -g netlify-cli
```

**2. Build:**
```bash
npm run build
```

**3. Deploy:**
```bash
netlify deploy --prod --dir=dist
```

**Configuration (`netlify.toml`):**
```toml
[build]
  command = "npm run build"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

---

### Option 3: GitHub Pages

**1. Install gh-pages:**
```bash
npm install --save-dev gh-pages
```

**2. Add to `package.json`:**
```json
{
  "scripts": {
    "predeploy": "npm run build",
    "deploy": "gh-pages -d dist"
  },
  "homepage": "https://yourusername.github.io/linkdb-gui"
}
```

**3. Deploy:**
```bash
npm run deploy
```

---

### Option 4: Static Hosting (AWS S3, Digital Ocean, etc.)

**1. Build:**
```bash
npm run build
```

**2. Upload `dist/` folder** to your hosting provider

**3. Configure:**
- Set `index.html` as entry point
- Enable SPA routing (redirect all to index.html)
- Enable gzip/brotli compression
- Set cache headers for assets

---

## 🔍 Troubleshooting

### Common Issues

#### 1. **Port Already in Use**

**Error:**
```
Port 5173 is already in use
```

**Solution:**
```bash
# Use different port
npm run dev -- --port 3000

# Or kill process on 5173
lsof -ti:5173 | xargs kill
```

---

#### 2. **Module Not Found**

**Error:**
```
Cannot find module 'xyz'
```

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

---

#### 3. **TypeScript Errors**

**Error:**
```
Type 'X' is not assignable to type 'Y'
```

**Solution:**
- Check component prop types
- Ensure correct imports
- Run `npx tsc --noEmit` for details

---

#### 4. **Tailwind Classes Not Working**

**Error:**
Classes not applying styles

**Solution:**
1. Check `globals.css` is imported
2. Verify class spelling
3. Check dark mode class on `<html>`
4. Restart dev server

---

#### 5. **Build Fails**

**Error:**
```
Build failed with errors
```

**Solution:**
```bash
# Clear cache
rm -rf dist node_modules/.vite

# Rebuild
npm run build
```

---

#### 6. **localStorage Not Persisting**

**Issue:**
Theme/route resets on refresh

**Solution:**
- Check browser privacy settings
- Disable incognito mode
- Check if localStorage is blocked
- Clear localStorage and try again

---

### Debug Mode

**Enable verbose logging:**

```typescript
// App.tsx
useEffect(() => {
  console.log('Current route:', activeRoute);
  console.log('Dark mode:', isDarkMode);
}, [activeRoute, isDarkMode]);
```

**Browser DevTools:**
- Console: Check for errors
- Network: Check API calls (future)
- Application > Local Storage: Inspect stored data

---

## ✅ Best Practices

### Development

#### 1. **Code Organization**
```
✅ One component per file
✅ Meaningful file names
✅ Group related components
✅ Use TypeScript interfaces
```

#### 2. **Naming Conventions**
```typescript
// Components: PascalCase
export default function CustomerList() {}

// Functions: camelCase
const handleClick = () => {};

// Constants: UPPER_SNAKE_CASE
const API_URL = 'https://api.example.com';

// Files: kebab-case or PascalCase
customer-list.tsx or CustomerList.tsx
```

#### 3. **Git Workflow**
```bash
# Create feature branch
git checkout -b feature/new-page

# Commit often with meaningful messages
git commit -m "feat: Add customer export feature"

# Push and create PR
git push origin feature/new-page
```

#### 4. **Testing**
```
✅ Test in both light and dark mode
✅ Test responsive layouts (mobile, tablet, desktop)
✅ Test keyboard shortcuts
✅ Test browser compatibility
✅ Check console for errors
```

#### 5. **Performance**
```
✅ Use React.memo for expensive components
✅ Avoid inline functions in render
✅ Use useCallback for event handlers
✅ Lazy load pages if needed
✅ Optimize images
```

---

## 📚 Additional Resources

### Documentation
- React: https://react.dev/
- TypeScript: https://www.typescriptlang.org/
- Tailwind CSS: https://tailwindcss.com/
- Recharts: https://recharts.org/
- Motion: https://motion.dev/
- Shadcn UI: https://ui.shadcn.com/

### Project Docs
- `DEVELOPER_GUIDE.md` - Development guide
- `COMPONENT_API.md` - Component reference
- `TAILWIND_REFERENCE.md` - Styling reference
- `ARCHITECTURE.md` - Architecture overview

### Support
- Check documentation first
- Search for similar issues
- Ask in project discussions
- Create GitHub issue

---

## 🎉 Quick Start Checklist

- [ ] Install Node.js (v18+)
- [ ] Clone/download project
- [ ] Run `npm install`
- [ ] Run `npm run dev`
- [ ] Open http://localhost:5173/
- [ ] Test light/dark mode
- [ ] Test keyboard shortcuts (`?`)
- [ ] Explore all 7 pages
- [ ] Read DEVELOPER_GUIDE.md
- [ ] Start coding! 🚀

---

## 🚨 Important Notes

### Before Deploying:
- [ ] Run `npm run build` successfully
- [ ] Test production build with `npm run preview`
- [ ] Remove any API keys from code
- [ ] Update environment variables
- [ ] Test on multiple browsers
- [ ] Test mobile responsiveness
- [ ] Check SEO meta tags (if needed)
- [ ] Enable analytics (if needed)

### Production Checklist:
- [ ] Build passes without errors
- [ ] All pages work correctly
- [ ] Dark mode works
- [ ] Keyboard shortcuts work
- [ ] Responsive on mobile/tablet/desktop
- [ ] No console errors
- [ ] Fast page load (<3s)
- [ ] Accessibility tested

---

## 💡 Tips

### Faster Development:
```bash
# Use aliases in package.json
npm run dev  # Instead of npx vite

# Use --host to test on phone
npm run dev -- --host

# Clear cache if issues
rm -rf node_modules/.vite
```

### VS Code Settings:
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "tailwindCSS.experimental.classRegex": [
    ["className\\s*=\\s*['\"`]([^'\"`]*)['\"`]", "([^'\"` ]+)"]
  ]
}
```

---

## 🎓 Learning Path

### New to React?
1. Complete React tutorial: https://react.dev/learn
2. Learn TypeScript basics
3. Understand component props and state
4. Practice with small components

### New to Tailwind?
1. Read Tailwind docs: https://tailwindcss.com/docs
2. Understand utility-first CSS
3. Learn responsive prefixes (sm:, md:, lg:)
4. Practice with examples

### Ready to Contribute?
1. Read DEVELOPER_GUIDE.md
2. Understand project architecture
3. Check existing components
4. Start with small changes
5. Create pull request

---

## ✅ Summary

**Setup Time:** ~5-10 minutes  
**First Build:** ~30-60 seconds  
**Dev Server Start:** ~2-5 seconds  
**Hot Reload:** Instant

**You Now Have:**
- ✅ Complete LinkDB GUI running locally
- ✅ Hot reload for instant development
- ✅ TypeScript type checking
- ✅ Tailwind CSS styling
- ✅ All 7 pages functional
- ✅ Dark mode working
- ✅ Keyboard shortcuts active

**Ready to develop! Happy coding! 🚀**

---

**For development help, see `DEVELOPER_GUIDE.md`**

**For component docs, see `COMPONENT_API.md`**

**For styling help, see `TAILWIND_REFERENCE.md`**
