/**
 * Header Component
 * 
 * The main header/top bar for the application.
 * Contains page title, project selector, and theme toggle.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic header
 * <Header 
 *   title="Dashboard"
 *   isDarkMode={isDarkMode}
 *   onToggleTheme={toggleTheme}
 * />
 * 
 * // Header with logo
 * <Header 
 *   title="Analytics Dashboard"
 *   logo={<img src="/logo.png" alt="Logo" className="w-10 h-10" />}
 *   isDarkMode={isDarkMode}
 *   onToggleTheme={toggleTheme}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Header specification
 */

import { Moon, Sun, Menu, PanelLeftClose, PanelLeft } from 'lucide-react';
import ProjectSelector, { Project } from '../common/ProjectSelector';

interface HeaderProps {
  /** Page title to display */
  title: string;
  
  /** Optional logo element to display before title */
  logo?: React.ReactNode;
  
  /** Current theme state */
  isDarkMode: boolean;
  
  /** Theme toggle handler */
  onToggleTheme: () => void;
  
  /** Mobile menu click handler (for responsive) */
  onMenuClick?: () => void;
  
  /** Sidebar toggle handler (desktop) */
  onToggleSidebar?: () => void;
  
  /** Sidebar collapsed state */
  isSidebarCollapsed?: boolean;
  
  /** Currently selected project */
  selectedProject?: Project | null;
  
  /** Available projects */
  projects?: Project[];
  
  /** Project selection handler */
  onSelectProject?: (project: Project) => void;
  
  /** Additional CSS classes */
  className?: string;
}

export default function Header({ 
  title,
  logo,
  isDarkMode, 
  onToggleTheme,
  onMenuClick,
  onToggleSidebar,
  isSidebarCollapsed,
  selectedProject,
  projects,
  onSelectProject,
  className = ""
}: HeaderProps) {
  
  /**
   * Header structure:
   * - Height: Auto (content-based)
   * - Padding: 16px horizontal, 16px vertical
   * - Background: white (light) / gray-800 (dark)
   * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark)
   * - Shadow: Default card shadow
   * - Transition: Colors 200ms
   */
  const headerStyles = `
    bg-white dark:bg-gray-800
    border-b border-gray-200 dark:border-gray-700
    shadow-card
    transition-colors duration-200
  `;
  
  /**
   * Title section:
   * - Font: 20px (text-xl), Semibold (font-semibold)
   * - Color: gray-800 (light) / gray-100 (dark)
   */
  const titleStyles = `
    text-xl font-semibold
    text-gray-800 dark:text-gray-100
  `;
  
  /**
   * Theme toggle button:
   * - Size: 40px × 40px (w-10 h-10)
   * - Background: gray-200 (light) / gray-700 (dark)
   * - Hover: gray-300 (light) / gray-600 (dark)
   * - Icon Size: 20px × 20px (w-5 h-5)
   * - Transition: All 200ms
   */
  const themeButtonStyles = `
    w-10 h-10
    flex items-center justify-center
    rounded-lg
    bg-gray-200 dark:bg-gray-700
    hover:bg-gray-300 dark:hover:bg-gray-600
    transition-all duration-200
  `;
  
  return (
    <header 
      className={`
        ${headerStyles}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4">
        {/* Left Section: Mobile Menu (optional) + Logo (optional) + Title */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button - Only on mobile/tablet */}
          {onMenuClick && (
            <button
              onClick={onMenuClick}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            </button>
          )}
          
          {/* Optional Logo Area - 40px × 40px */}
          {logo && (
            <div className="flex-shrink-0">
              {logo}
            </div>
          )}
          
          {/* Page Title - 20px Semibold - Hidden on small screens if project selector present */}
          <h2 className={`${titleStyles} ${projects && projects.length > 0 ? 'hidden sm:block' : ''}`}>
            {title}
          </h2>
        </div>
        
        {/* Center Section: Project Selector (if provided) */}
        {projects && projects.length > 0 && onSelectProject && (
          <div className="flex-1 max-w-md mx-4 hidden md:block">
            <ProjectSelector
              selectedProject={selectedProject || null}
              projects={projects}
              onSelectProject={onSelectProject}
            />
          </div>
        )}
        
        {/* Right Section: Sidebar Toggle + Theme Toggle */}
        <div className="flex items-center gap-2">
          {/* Sidebar Toggle Button - Only on desktop */}
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className={`hidden lg:flex ${themeButtonStyles}`}
              aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              type="button"
            >
              {isSidebarCollapsed ? (
                <PanelLeft className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              ) : (
                <PanelLeftClose className="w-5 h-5 text-gray-700 dark:text-gray-300" />
              )}
            </button>
          )}
          
          {/* Project Selector for mobile/tablet (if provided) */}
          {projects && projects.length > 0 && onSelectProject && (
            <div className="md:hidden">
              <ProjectSelector
                selectedProject={selectedProject || null}
                projects={projects}
                onSelectProject={onSelectProject}
                className="min-w-[200px]"
              />
            </div>
          )}
          
          {/* Theme Toggle Button */}
          <button
            onClick={onToggleTheme}
            className={themeButtonStyles}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={isDarkMode}
            type="button"
          >
            {/* Theme Icons - 20px × 20px */}
            {isDarkMode ? (
              <Sun 
                className="w-5 h-5 text-yellow-400" 
                aria-hidden="true"
              />
            ) : (
              <Moon 
                className="w-5 h-5 text-gray-700 dark:text-gray-300" 
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Dimensions:
 * - Height: Auto (content-based) ✓
 * - Padding: 16px horizontal, 16px vertical ✓
 * 
 * Structure (Left to Right):
 * 1. Logo Area (Optional):
 *    - Size: 40px × 40px ✓
 *    - Margin-right: 16px (gap-4) ✓
 * 
 * 2. Title Section:
 *    - Font: 20px (text-xl), Semibold (font-semibold) ✓
 *    - Color: gray-800 (light) / gray-100 (dark) ✓
 *    - Text: "Analytics Dashboard" (or dynamic page title) ✓
 * 
 * 3. Spacer (flex-1):
 *    - Handled by justify-between ✓
 * 
 * 4. Theme Toggle Button:
 *    - Size: 40px × 40px ✓
 *    - Background: gray-200 (light) / gray-700 (dark) ✓
 *    - Icon: Moon (light mode) / Sun (dark mode) ✓
 *    - Icon Size: 20px × 20px ✓
 *    - Hover: gray-300 (light) / gray-600 (dark) ✓
 *    - Transition: All 200ms ✓
 * 
 * Styling:
 * - Background: white (light) / gray-800 (dark) ✓
 * - Border-bottom: 1px solid gray-200 (light) / gray-700 (dark) ✓
 * - Shadow: Default card shadow ✓
 * - Transition: Colors 200ms ✓
 * 
 * Additional Features:
 * - Full accessibility (aria-label, aria-pressed) ✓
 * - Keyboard support ✓
 * - Optional logo support ✓
 * - Clean component API ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Header:
 * ```tsx
 * <Header 
 *   title="Dashboard"
 *   isDarkMode={darkMode}
 *   onToggleTheme={() => setDarkMode(!darkMode)}
 * />
 * ```
 * 
 * 2. With Logo:
 * ```tsx
 * <Header 
 *   title="Analytics Dashboard"
 *   logo={<img src="/logo.svg" alt="LinkDB" className="w-10 h-10" />}
 *   isDarkMode={darkMode}
 *   onToggleTheme={toggleTheme}
 * />
 * ```
 * 
 * 3. Dynamic Title:
 * ```tsx
 * const pageTitles = {
 *   dashboard: 'Dashboard',
 *   customers: 'Customer List',
 *   'customer-analysis': 'Customer Analysis'
 * };
 * 
 * <Header 
 *   title={pageTitles[currentRoute]}
 *   isDarkMode={darkMode}
 *   onToggleTheme={toggleTheme}
 * />
 * ```
 */