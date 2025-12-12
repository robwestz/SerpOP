/**
 * Main Layout Component
 * 
 * Complete application layout combining Sidebar and Header.
 * Provides the main content area with proper spacing.
 * 
 * @component
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <MainLayout
 *       activeRoute="dashboard"
 *       pageTitle="Dashboard"
 *       isDarkMode={darkMode}
 *       onNavigate={handleNavigate}
 *       onToggleTheme={toggleTheme}
 *     >
 *       <Dashboard />
 *     </MainLayout>
 *   );
 * }
 * ```
 * 
 * Based on FIGMA_DESIGN_PROMPT.md Main Content Area specification
 */

import Header from './Header';
import Sidebar from './Sidebar';
import { Project } from '../common/ProjectSelector';
import { useState } from 'react';

interface MainLayoutProps {
  /** Content to render in the main area */
  children: React.ReactNode;
  
  /** Currently active route ID */
  activeRoute: string;
  
  /** Page title to display in header */
  pageTitle: string;
  
  /** Current theme state */
  isDarkMode: boolean;
  
  /** Navigation handler */
  onNavigate: (route: string) => void;
  
  /** Theme toggle handler */
  onToggleTheme: () => void;
  
  /** Optional header logo */
  headerLogo?: React.ReactNode;
  
  /** Optional sidebar logo */
  sidebarLogo?: React.ReactNode;
  
  /** Additional CSS classes for main content area */
  className?: string;
  
  /** Selected project */
  selectedProject?: Project | null;
  
  /** List of projects */
  projects?: Project[];
  
  /** Project selection handler */
  onSelectProject?: (project: Project) => void;
}

export default function MainLayout({
  children,
  activeRoute,
  pageTitle,
  isDarkMode,
  onNavigate,
  onToggleTheme,
  headerLogo,
  sidebarLogo,
  selectedProject,
  projects,
  onSelectProject,
  className = ""
}: MainLayoutProps) {
  
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  /**
   * Main Content Area specifications:
   * - Mobile: No left margin (full width)
   * - Desktop (lg+): Margin-left: 256px when sidebar expanded, 0px when collapsed
   * - Padding: Responsive
   * - Min-height: 100vh
   * - Background: gray-100 (light) / gray-900 (dark)
   * - Overflow: Hidden to prevent horizontal scroll
   */
  const mainContentStyles = `
    min-h-screen
    bg-gray-100 dark:bg-gray-900
    w-full
    transition-all duration-300 ease-in-out
    ${isSidebarCollapsed ? 'lg:ml-0' : 'lg:ml-64'}
    overflow-x-hidden
  `;
  
  return (
    <div className="flex min-h-screen">
      {/* Sidebar - Toggleable on desktop, slide-in on mobile */}
      <Sidebar 
        activeRoute={activeRoute}
        onNavigate={(route) => {
          onNavigate(route);
          setIsMobileMenuOpen(false);
        }}
        logo={sidebarLogo}
        isMobileMenuOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        isCollapsed={isSidebarCollapsed}
      />
      
      {/* Main Content Area - Responsive margin based on sidebar state */}
      <div className={mainContentStyles}>
        {/* Header - Full width of content area */}
        <Header 
          title={pageTitle}
          logo={headerLogo}
          isDarkMode={isDarkMode}
          onToggleTheme={onToggleTheme}
          onMenuClick={() => setIsMobileMenuOpen(true)}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isSidebarCollapsed={isSidebarCollapsed}
          selectedProject={selectedProject}
          projects={projects}
          onSelectProject={onSelectProject}
        />
        
        {/* Page Content - Responsive padding */}
        <main className={`p-4 sm:p-6 lg:p-8 ${className}`.trim()}>
          <div className="max-w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

/**
 * SPECIFICATIONS FROM FIGMA_DESIGN_PROMPT.md:
 * 
 * Main Content Area:
 * - Margin-left: 256px (sidebar width) ✓
 * - Padding: 32px ✓
 * - Min-height: 100vh ✓
 * - Background: gray-100 (light) / gray-900 (dark) ✓
 * 
 * Structure:
 * 1. Page Title (H1) - Handled by page content
 * 2. KPI Cards / Content Grid - Handled by page content
 * 3. Charts / Tables - Handled by page content
 * 
 * Features:
 * - Fixed sidebar navigation ✓
 * - Sticky header ✓
 * - Scrollable main content ✓
 * - Responsive spacing ✓
 * - Dark mode support ✓
 */

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Dashboard Layout:
 * ```tsx
 * function DashboardPage() {
 *   const [darkMode, setDarkMode] = useState(false);
 *   const [activeRoute, setActiveRoute] = useState('dashboard');
 *   
 *   return (
 *     <MainLayout
 *       activeRoute={activeRoute}
 *       pageTitle="Dashboard"
 *       isDarkMode={darkMode}
 *       onNavigate={setActiveRoute}
 *       onToggleTheme={() => setDarkMode(!darkMode)}
 *     >
 *       <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
 *       
 *       <div className="grid grid-cols-3 gap-6">
 *         <Card title="Total Links">
 *           <MetricDisplay value={1234} />
 *         </Card>
 *         {/* More KPI cards *\/}
 *       </div>
 *     </MainLayout>
 *   );
 * }
 * ```
 * 
 * 2. With React Router:
 * ```tsx
 * function App() {
 *   const [darkMode, setDarkMode] = useState(false);
 *   const location = useLocation();
 *   const navigate = useNavigate();
 *   
 *   const routeTitles = {
 *     'dashboard': 'Dashboard',
 *     'customers': 'Customer List',
 *     'link-explorer': 'Link Explorer',
 *     'competitive': 'Competitive Benchmarking',
 *     'ai-chat': 'AI Chat',
 *     'settings': 'Settings'
 *   };
 *   
 *   const activeRoute = location.pathname.substring(1) || 'dashboard';
 *   const pageTitle = routeTitles[activeRoute] || 'Dashboard';
 *   
 *   const handleNavigate = (route: string) => {
 *     navigate(`/${route}`);
 *   };
 *   
 *   return (
 *     <MainLayout
 *       activeRoute={activeRoute}
 *       pageTitle={pageTitle}
 *       isDarkMode={darkMode}
 *       onNavigate={handleNavigate}
 *       onToggleTheme={() => setDarkMode(!darkMode)}
 *     >
 *       <Routes>
 *         <Route path="/" element={<Dashboard />} />
 *         <Route path="/dashboard" element={<Dashboard />} />
 *         <Route path="/customers" element={<CustomerList />} />
 *         <Route path="/link-explorer" element={<LinkExplorer />} />
 *         <Route path="/competitive" element={<Competitive />} />
 *         <Route path="/ai-chat" element={<AIChat />} />
 *         <Route path="/settings" element={<Settings />} />
 *       </Routes>
 *     </MainLayout>
 *   );
 * }
 * ```
 * 
 * 3. With Custom Logos:
 * ```tsx
 * <MainLayout
 *   activeRoute={activeRoute}
 *   pageTitle="Dashboard"
 *   isDarkMode={darkMode}
 *   onNavigate={handleNavigate}
 *   onToggleTheme={toggleTheme}
 *   headerLogo={<img src="/logo-small.svg" alt="" className="w-10 h-10" />}
 *   sidebarLogo={
 *     <div className="flex items-center gap-2">
 *       <img src="/logo.svg" alt="LinkDB" className="w-8 h-8" />
 *       <span className="text-xl font-bold">LinkDB</span>
 *     </div>
 *   }
 * >
 *   {children}
 * </MainLayout>
 * ```
 * 
 * 4. With Local Storage for Theme:
 * ```tsx
 * function App() {
 *   const [darkMode, setDarkMode] = useState(() => {
 *     const saved = localStorage.getItem('darkMode');
 *     return saved ? JSON.parse(saved) : false;
 *   });
 *   
 *   const toggleTheme = () => {
 *     setDarkMode(prev => {
 *       const newValue = !prev;
 *       localStorage.setItem('darkMode', JSON.stringify(newValue));
 *       
 *       // Update document class
 *       if (newValue) {
 *         document.documentElement.classList.add('dark');
 *       } else {
 *         document.documentElement.classList.remove('dark');
 *       }
 *       
 *       return newValue;
 *     });
 *   };
 *   
 *   useEffect(() => {
 *     // Apply theme on mount
 *     if (darkMode) {
 *       document.documentElement.classList.add('dark');
 *     }
 *   }, []);
 *   
 *   return (
 *     <MainLayout
 *       activeRoute={activeRoute}
 *       pageTitle={pageTitle}
 *       isDarkMode={darkMode}
 *       onNavigate={handleNavigate}
 *       onToggleTheme={toggleTheme}
 *     >
 *       {children}
 *     </MainLayout>
 *   );
 * }
 * ```
 */