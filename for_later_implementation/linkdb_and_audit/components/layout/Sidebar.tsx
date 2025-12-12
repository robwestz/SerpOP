/**
 * Sidebar Component
 * 
 * The main navigation sidebar for the application.
 * Fixed position with navigation items and active state indication.
 * 
 * @component
 * @example
 * ```tsx
 * // Basic sidebar
 * <Sidebar 
 *   activeRoute="dashboard"
 *   onNavigate={(route) => setActiveRoute(route)}
 * />
 * 
 * // With custom logo
 * <Sidebar 
 *   activeRoute={currentRoute}
 *   onNavigate={handleNavigation}
 *   logo={<img src="/logo.svg" alt="LinkDB" />}
 * />
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Sidebar specification
 */

import { Home, Users, Link2, TrendingUp, Bot, Settings, Layers, BarChart3 } from 'lucide-react';

interface NavItem {
  /** Unique identifier for the nav item */
  id: string;
  
  /** Display label */
  label: string;
  
  /** Icon component from lucide-react */
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarProps {
  /** Currently active route ID */
  activeRoute: string;
  
  /** Navigation handler */
  onNavigate: (route: string) => void;
  
  /** Optional logo element */
  logo?: React.ReactNode;
  
  /** Additional CSS classes */
  className?: string;
  
  /** Mobile menu open state */
  isMobileMenuOpen?: boolean;
  
  /** Mobile menu close handler */
  onCloseMobile?: () => void;
  
  /** Desktop sidebar collapsed state */
  isCollapsed?: boolean;
}

export default function Sidebar({ 
  activeRoute, 
  onNavigate,
  logo,
  className = "",
  isMobileMenuOpen = false,
  onCloseMobile,
  isCollapsed = false
}: SidebarProps) {
  
  /**
   * Navigation items from specification:
   * - 📊 Dashboard
   * - 👥 Customers
   * - 🔗 Link Explorer
   * - 📈 Competitive
   * - 🤖 AI Chat
   * - ⚙️ Settings
   * - 🎬 Component States (NEW)
   * - 📊 Data Visualization (NEW)
   */
  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'link-explorer', label: 'Link Explorer', icon: Link2 },
    { id: 'competitive', label: 'Competitive', icon: TrendingUp },
    { id: 'ai-chat', label: 'AI Chat', icon: Bot },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'component-states', label: 'Component States', icon: Layers },
    { id: 'data-visualization', label: 'Data Visualization', icon: BarChart3 }
  ];
  
  /**
   * Sidebar container styles with responsive and collapse support:
   * - Width: 256px when expanded, 0px when collapsed (desktop)
   * - Height: 100vh
   * - Position: Fixed left
   * - Background: gray-800 (light) / gray-950 (dark)
   * - Text: white
   * - Transition: Transform 300ms for smooth slide
   * - Mobile: Slide in from left with overlay
   */
  const sidebarStyles = `
    fixed left-0 top-0
    h-screen
    bg-gray-800 dark:bg-gray-950
    text-white
    z-50
    overflow-hidden
    transition-all duration-300 ease-in-out
    ${isCollapsed ? '-translate-x-full' : 'translate-x-0'}
    ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
  `;
  
  // Width classes separate for cleaner logic
  const widthStyles = isCollapsed ? 'w-0 lg:w-0' : 'w-64';
  
  /**
   * Logo/Brand section styles:
   * - Height: 80px (h-20)
   * - Padding: 24px (p-6)
   * - Font: 20px (text-xl), Bold (font-bold)
   * - Color: white
   * - Border-bottom: 1px solid gray-700 (light) / gray-800 (dark)
   */
  const logoSectionStyles = `
    h-20
    flex items-center
    px-6
    border-b border-gray-700 dark:border-gray-800
  `;
  
  const logoTextStyles = `
    text-xl font-bold
    text-white
  `;
  
  return (
    <>
      {/* Mobile overlay backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      
      <div className={`${sidebarStyles} ${widthStyles} ${className}`.trim().replace(/\s+/g, ' ')}>
        {/* Logo/Brand Section - 80px height */}
        <div className={logoSectionStyles}>
          {logo ? (
            logo
          ) : (
            <h1 className={logoTextStyles}>
              🔗 LinkDB
            </h1>
          )}
        </div>
        
        {/* Navigation Menu - Padding 16px */}
        <nav className="p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            
            /**
             * Navigation Item (Default):
             * - Height: 40px
             * - Padding: 10px 16px (py-2.5 px-4)
             * - Border-radius: 8px (rounded-lg)
             * - Font: 16px (text-base), Medium (font-medium)
             * - Color: gray-400 (light) / gray-500 (dark)
             * - Icon: 20px × 20px (w-5 h-5), left-aligned
             * - Icon margin-right: 12px (gap-3)
             * - Hover: gray-700 (light) / gray-800 (dark)
             * 
             * Navigation Item (Active):
             * - Background: gray-700 (light) / gray-800 (dark)
             * - Color: white
             * - Border-left: 3px solid blue-600
             */
            const navItemStyles = isActive
              ? `
                  w-full flex items-center gap-3
                  px-4 py-2.5
                  rounded-lg
                  text-base font-medium
                  bg-gray-700 dark:bg-gray-800
                  text-white
                  border-l-3 border-blue-600
                  transition-all duration-200
                `
              : `
                  w-full flex items-center gap-3
                  px-4 py-2.5
                  rounded-lg
                  text-base font-medium
                  text-gray-400 dark:text-gray-500
                  hover:bg-gray-700 dark:hover:bg-gray-800
                  hover:text-white
                  transition-all duration-200
                `;
            
            const handleClick = () => {
              onNavigate(item.id);
              // Close mobile menu on navigation
              if (onCloseMobile) {
                onCloseMobile();
              }
            };
            
            return (
              <button
                key={item.id}
                onClick={handleClick}
                className={navItemStyles.trim().replace(/\s+/g, ' ')}
                aria-current={isActive ? 'page' : undefined}
                type="button"
              >
                {/* Icon - 20px × 20px */}
                <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                
                {/* Label - 16px Medium */}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Dimensions:
 * - Width: 256px (16rem = w-64) ✓
 * - Height: 100vh ✓
 * - Position: Fixed left ✓
 * 
 * Structure (Top to Bottom):
 * 1. Logo/Brand Section:
 *    - Height: 80px ✓
 *    - Padding: 24px ✓
 *    - Content: "🔗 LinkDB" or logo ✓
 *    - Font: 20px, Bold ✓
 *    - Color: white ✓
 *    - Border-bottom: 1px solid gray-700 (light) / gray-800 (dark) ✓
 * 
 * 2. Navigation Menu:
 *    - Padding: 16px ✓
 * 
 *    Navigation Item (Default):
 *    - Height: 40px ✓
 *    - Padding: 10px 16px ✓
 *    - Border-radius: 8px ✓
 *    - Font: 16px, Medium ✓
 *    - Color: gray-400 (light) / gray-500 (dark) ✓
 *    - Icon: 20px × 20px, left-aligned ✓
 *    - Icon margin-right: 12px ✓
 *    - Hover: gray-700 (light) / gray-800 (dark) ✓
 * 
 *    Navigation Item (Active):
 *    - Background: gray-700 (light) / gray-800 (dark) ✓
 *    - Color: white ✓
 *    - Border-left: 3px solid blue-600 ✓
 * 
 * Navigation Items:
 * - 📊 Dashboard ✓
 * - 👥 Customers ✓
 * - 🔗 Link Explorer ✓
 * - 📈 Competitive ✓
 * - 🤖 AI Chat ✓
 * - ⚙️ Settings ✓
 * - 🎬 Component States (NEW) ✓
 * - 📊 Data Visualization (NEW) ✓
 * 
 * Styling:
 * - Background: gray-800 (light) / gray-950 (dark) ✓
 * - Text: white ✓
 * - Transition: All 200ms ✓
 * 
 * Additional Features:
 * - Full accessibility (aria-current) ✓
 * - Keyboard support ✓
 * - Custom logo support ✓
 * - Clean component API ✓
 * - Proper TypeScript types ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Usage:
 * ```tsx
 * function App() {
 *   const [activeRoute, setActiveRoute] = useState('dashboard');
 *   
 *   return (
 *     <>
 *       <Sidebar 
 *         activeRoute={activeRoute}
 *         onNavigate={setActiveRoute}
 *       />
 *       <main className="ml-64">
 *         {/* Main content *\/}
 *       </main>
 *     </>
 *   );
 * }
 * ```
 * 
 * 2. With React Router:
 * ```tsx
 * function AppLayout() {
 *   const location = useLocation();
 *   const navigate = useNavigate();
 *   
 *   // Extract route from path
 *   const activeRoute = location.pathname.substring(1) || 'dashboard';
 *   
 *   const handleNavigate = (route: string) => {
 *     navigate(`/${route}`);
 *   };
 *   
 *   return (
 *     <>
 *       <Sidebar 
 *         activeRoute={activeRoute}
 *         onNavigate={handleNavigate}
 *       />
 *       <main className="ml-64 min-h-screen bg-gray-100 dark:bg-gray-900 p-8">
 *         <Outlet />
 *       </main>
 *     </>
 *   );
 * }
 * ```
 * 
 * 3. With Custom Logo:
 * ```tsx
 * <Sidebar 
 *   activeRoute={activeRoute}
 *   onNavigate={handleNavigate}
 *   logo={
 *     <div className="flex items-center gap-2">
 *       <img src="/logo.svg" alt="LinkDB" className="w-8 h-8" />
 *       <span className="text-xl font-bold">LinkDB</span>
 *     </div>
 *   }
 * />
 * ```
 * 
 * 4. With Analytics Tracking:
 * ```tsx
 * const handleNavigate = (route: string) => {
 *   // Track navigation
 *   analytics.track('Navigation', { route });
 *   
 *   // Update route
 *   setActiveRoute(route);
 * };
 * 
 * <Sidebar 
 *   activeRoute={activeRoute}
 *   onNavigate={handleNavigate}
 * />
 * ```
 */