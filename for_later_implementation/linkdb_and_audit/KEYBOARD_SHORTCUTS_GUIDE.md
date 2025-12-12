# ⌨️ LinkDB GUI - Keyboard Shortcuts Guide

Quick reference for all keyboard shortcuts in LinkDB GUI.

---

## 🚀 Navigation Shortcuts

| Shortcut | Action | Description |
|----------|--------|-------------|
| `⌘/Ctrl + 1` | **Dashboard** | Jump to Analytics Dashboard |
| `⌘/Ctrl + 2` | **Customers** | View Customer List |
| `⌘/Ctrl + 3` | **Analysis** | Customer Analysis (if selected) |
| `⌘/Ctrl + 4` | **Link Explorer** | Browse all links |
| `⌘/Ctrl + 5` | **Competitive** | Competitive Benchmarking |
| `⌘/Ctrl + 6` | **AI Chat** | Open AI Assistant |
| `⌘/Ctrl + 7` | **Settings** | App Settings |

---

## 🎨 Appearance Shortcuts

| Shortcut | Action | Description |
|----------|--------|-------------|
| `⌘/Ctrl + /` | **Toggle Theme** | Switch between light/dark mode |

---

## 💬 Dialog & Modal Shortcuts

| Shortcut | Action | Description |
|----------|--------|-------------|
| `Esc` | **Close** | Close open modals/dialogs |
| `?` | **Help** | Show keyboard shortcuts help |

---

## 🎯 Pro Tips

### For Mac Users:
- Use `⌘` (Command) key for all shortcuts
- Example: `⌘ + 1` = Dashboard

### For Windows/Linux Users:
- Use `Ctrl` key for all shortcuts
- Example: `Ctrl + 1` = Dashboard

### Quick Theme Toggle:
Press `⌘/Ctrl + /` to instantly switch between light and dark mode - your preference is saved!

### Fast Navigation:
Instead of clicking sidebar items, use number shortcuts (`1-7`) for instant page switching.

### Accessibility:
Press `?` anytime to see the full keyboard shortcuts modal.

---

## 📱 Visual Reference

```
┌─────────────────────────────────────────┐
│  LinkDB GUI - Keyboard Shortcuts        │
├─────────────────────────────────────────┤
│                                         │
│  Navigation:                            │
│  ⌘/Ctrl + 1  →  Dashboard              │
│  ⌘/Ctrl + 2  →  Customers              │
│  ⌘/Ctrl + 3  →  Customer Analysis      │
│  ⌘/Ctrl + 4  →  Link Explorer          │
│  ⌘/Ctrl + 5  →  Competitive            │
│  ⌘/Ctrl + 6  →  AI Chat                │
│  ⌘/Ctrl + 7  →  Settings               │
│                                         │
│  Actions:                               │
│  ⌘/Ctrl + /  →  Toggle Dark Mode       │
│  Esc         →  Close Dialogs          │
│  ?           →  Show This Help         │
│                                         │
└─────────────────────────────────────────┘
```

---

## 🔍 How to Access In-App

### Method 1: Press `?`
Simply press the `?` key (no modifier needed) to open the shortcuts help modal.

### Method 2: Click Help Button
Look for the floating `?` button in the bottom-right corner of the screen.

---

## 🎨 Visual Elements

### In the App:
- **Bottom-right corner:** Fixed `?` button (dark gray, circular)
- **Hover effect:** Button brightens on hover
- **Tooltip:** "Keyboard shortcuts (?)"

### Help Modal:
- **Backdrop:** Semi-transparent black overlay
- **Modal:** White card (dark mode: gray-800)
- **Shortcuts:** Listed with keyboard key styling
- **Close:** Click X, press Esc, or click outside

---

## 💡 Why Keyboard Shortcuts?

### Benefits:
1. **Faster Navigation** - Jump between pages instantly
2. **Power User Features** - Professional workflow
3. **Accessibility** - Less mouse dependence
4. **Productivity** - Multi-task efficiently
5. **Professional Feel** - Like desktop apps

### Use Cases:
- **Data Analysts:** Quick switching between competitive view and customer analysis
- **SEO Managers:** Rapid navigation from dashboard to link explorer
- **Power Users:** Theme toggle for different lighting conditions
- **Accessibility:** Navigate without mouse/trackpad

---

## 🎓 Learning Path

### Beginner:
Start with `⌘/Ctrl + 1` (Dashboard) and `⌘/Ctrl + /` (Theme)

### Intermediate:
Add navigation shortcuts `2-7` for different pages

### Advanced:
Memorize all shortcuts and use `?` to remind yourself when needed

---

## 🔧 Technical Details

### Implementation:
- Custom React hook: `useKeyboardShortcuts`
- Global keyboard event listeners
- Cross-platform modifier key detection
- Non-intrusive (prevents browser default)
- Clean up on component unmount

### Browser Support:
- ✅ Chrome/Edge
- ✅ Firefox
- ✅ Safari
- ✅ Opera

### Performance:
- Zero impact on app performance
- Efficient event delegation
- No unnecessary re-renders

---

## 📚 Additional Resources

- See `/hooks/useKeyboardShortcuts.tsx` for implementation
- See `/components/common/KeyboardShortcutHint.tsx` for UI components
- See `/App.tsx` for integration example

---

**Happy navigating! ⌨️🚀**

*Press `?` anytime to see shortcuts in the app*
