import { useState, useEffect, useMemo } from "react";
import { AnimatePresence } from 'motion/react';
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./components/pages/Dashboard";
import CustomerList from "./components/pages/CustomerList";
import CustomerAnalysis from "./components/pages/CustomerAnalysis";
import LinkExplorer from "./components/pages/LinkExplorer";
import CompetitiveBenchmarking from "./components/pages/CompetitiveBenchmarking";
import AIChat from "./components/pages/AIChat";
import Settings from "./components/pages/Settings";
import ComponentStates from "./components/pages/ComponentStates";
import DataVisualization from "./components/pages/DataVisualization";
import Breadcrumbs from "./components/navigation/Breadcrumbs";
import PageTransition from "./components/navigation/PageTransition";
import { KeyboardShortcutsHelp } from "./components/common/KeyboardShortcutHint";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { Project } from "./components/common/ProjectSelector";

// Error Handling & Context Providers
import { ToastProvider } from "./contexts/ToastContext";
import ErrorBoundary from "./components/errors/ErrorBoundary";

// React Query
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

// Create Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1, // Retry failed requests once
      refetchOnWindowFocus: false, // Don't refetch on window focus by default
      staleTime: 1 * 60 * 1000, // 1 minute default stale time
    },
    mutations: {
      retry: 0, // Don't retry mutations
    },
  },
});

// Mock customer data (would come from API in production)
const mockCustomers = [
  { domain: 'techstartup.com', brand: 'Tech Startup AB', links: 342, health: 85, status: 'active' },
  { domain: 'designagency.se', brand: 'Design Agency', links: 287, health: 82, status: 'active' },
  { domain: 'ecommerce-shop.com', brand: 'E-Commerce Shop', links: 256, health: 92, status: 'active' },
  { domain: 'consultingfirm.se', brand: 'Consulting Firm', links: 198, health: 65, status: 'warning' },
  { domain: 'softwarecompany.com', brand: 'Software Company', links: 176, health: 71, status: 'active' },
  { domain: 'marketingagency.se', brand: 'Marketing Agency', links: 154, health: 88, status: 'active' },
  { domain: 'financialservices.com', brand: 'Financial Services Ltd', links: 143, health: 45, status: 'danger' },
  { domain: 'healthtech.se', brand: 'Health Tech AB', links: 132, health: 79, status: 'active' },
  { domain: 'fashionbrand.com', brand: 'Fashion Brand Inc', links: 121, health: 76, status: 'active' },
  { domain: 'travelagency.se', brand: 'Travel Agency', links: 108, health: 58, status: 'warning' },
  { domain: 'fooddelivery.com', brand: 'Food Delivery Service', links: 97, health: 83, status: 'active' },
  { domain: 'educationplatform.se', brand: 'Education Platform', links: 89, health: 91, status: 'active' },
  { domain: 'realestate.com', brand: 'Real Estate Group', links: 76, health: 38, status: 'danger' },
  { domain: 'automotive.se', brand: 'Automotive Company', links: 64, health: 72, status: 'active' },
  { domain: 'sportsgear.com', brand: 'Sports Gear Store', links: 52, health: 81, status: 'active' }
];

function AppContent() {
  // Persistent state with localStorage
  const [activeRoute, setActiveRoute] = useLocalStorage("linkdb-active-route", "dashboard");
  const [isDarkMode, setIsDarkMode] = useLocalStorage("linkdb-theme", false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [selectedProject, setSelectedProject] = useLocalStorage<Project | null>("linkdb-selected-project", null);
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);
  
  // Create projects array from customers
  const projects: Project[] = useMemo(() => {
    // Calculate total links across all customers
    const totalLinks = mockCustomers.reduce((sum, customer) => sum + customer.links, 0);
    
    // Create "View All" project
    const viewAllProject: Project = {
      id: 'view-all',
      domain: 'All Projects',
      brand: 'Database',
      links: totalLinks,
      isViewAll: true
    };
    
    // Create individual customer projects
    const customerProjects: Project[] = mockCustomers.map(customer => ({
      id: customer.domain.replace(/\./g, '-'), // e.g., 'techstartup-com'
      domain: customer.domain,
      brand: customer.brand,
      links: customer.links
    }));
    
    // Return with "View All" first
    return [viewAllProject, ...customerProjects];
  }, []);
  
  // Set default project to "View All" if none selected
  useEffect(() => {
    if (!selectedProject && projects.length > 0) {
      setSelectedProject(projects[0]); // Select "View All" by default
    }
  }, [projects, selectedProject, setSelectedProject]);
  
  // Apply dark mode class to document
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);
  
  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeRoute]);
  
  const handleToggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };
  
  const handleNavigate = (route: string) => {
    setActiveRoute(route);
    if (route !== "customer-analysis") {
      setSelectedCustomer(null);
    }
  };
  
  const handleCustomerClick = (customer: any) => {
    setSelectedCustomer(customer);
    setActiveRoute("customer-analysis");
  };
  
  // Keyboard shortcuts
  useKeyboardShortcuts({
    onToggleTheme: handleToggleTheme,
    onNavigate: handleNavigate,
    onEscape: () => setShowShortcutsHelp(false)
  });
  
  // Toggle shortcuts help with '?'
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === '?' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setShowShortcutsHelp(!showShortcutsHelp);
      }
    };
    
    window.addEventListener('keypress', handleKeyPress);
    return () => window.removeEventListener('keypress', handleKeyPress);
  }, [showShortcutsHelp]);
  
  // Page titles
  const pageTitles: { [key: string]: string } = {
    "dashboard": "Dashboard",
    "customers": "Customers",
    "customer-analysis": selectedCustomer ? selectedCustomer.domain : "Customer Analysis",
    "link-explorer": "Link Explorer",
    "competitive": "Competitive Benchmarking",
    "ai-chat": "AI Assistant",
    "settings": "Settings",
    "component-states": "Component States",
    "data-visualization": "Data Visualization"
  };
  
  // Breadcrumbs configuration
  const getBreadcrumbs = () => {
    const breadcrumbs = [];
    
    if (activeRoute === 'dashboard') {
      breadcrumbs.push({ label: 'Dashboard' });
    } else if (activeRoute === 'customers') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Customers' });
    } else if (activeRoute === 'customer-analysis' && selectedCustomer) {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Customers', route: 'customers' });
      breadcrumbs.push({ label: selectedCustomer.domain });
    } else if (activeRoute === 'link-explorer') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Link Explorer' });
    } else if (activeRoute === 'competitive') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Competitive Benchmarking' });
    } else if (activeRoute === 'ai-chat') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'AI Assistant' });
    } else if (activeRoute === 'settings') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Settings' });
    } else if (activeRoute === 'component-states') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Component States' });
    } else if (activeRoute === 'data-visualization') {
      breadcrumbs.push({ label: 'Dashboard', route: 'dashboard' });
      breadcrumbs.push({ label: 'Data Visualization' });
    }
    
    return breadcrumbs;
  };
  
  // Keyboard shortcuts list
  const keyboardShortcuts = [
    { keys: '⌘/Ctrl + /', description: 'Toggle dark mode' },
    { keys: '⌘/Ctrl + 1', description: 'Go to Dashboard' },
    { keys: '⌘/Ctrl + 2', description: 'Go to Customers' },
    { keys: '⌘/Ctrl + 3', description: 'Go to Customer Analysis' },
    { keys: '⌘/Ctrl + 4', description: 'Go to Link Explorer' },
    { keys: '⌘/Ctrl + 5', description: 'Go to Competitive' },
    { keys: '⌘/Ctrl + 6', description: 'Go to AI Chat' },
    { keys: '⌘/Ctrl + 7', description: 'Go to Settings' },
    { keys: '⌘/Ctrl + 8', description: 'Go to Component States' },
    { keys: '⌘/Ctrl + 9', description: 'Go to Data Visualization' },
    { keys: 'Esc', description: 'Close dialogs' },
    { keys: '?', description: 'Show keyboard shortcuts' }
  ];
  
  return (
    <MainLayout
      activeRoute={activeRoute}
      pageTitle={pageTitles[activeRoute]}
      isDarkMode={isDarkMode}
      onNavigate={handleNavigate}
      onToggleTheme={handleToggleTheme}
      selectedProject={selectedProject}
      projects={projects}
      onSelectProject={setSelectedProject}
    >
      {/* Breadcrumbs */}
      <Breadcrumbs items={getBreadcrumbs()} onNavigate={handleNavigate} />
      
      {/* Animated page transitions */}
      <AnimatePresence mode="wait">
        <PageTransition key={activeRoute} mode="fade">
          {activeRoute === "dashboard" && <Dashboard selectedProject={selectedProject} />}
          {activeRoute === "customers" && <CustomerList onCustomerClick={handleCustomerClick} selectedProject={selectedProject} />}
          {activeRoute === "customer-analysis" && <CustomerAnalysis customer={selectedCustomer} selectedProject={selectedProject} />}
          {activeRoute === "link-explorer" && <LinkExplorer selectedProject={selectedProject} />}
          {activeRoute === "competitive" && <CompetitiveBenchmarking selectedProject={selectedProject} />}
          {activeRoute === "ai-chat" && <AIChat selectedProject={selectedProject} />}
          {activeRoute === "settings" && <Settings />}
          {activeRoute === "component-states" && <ComponentStates />}
          {activeRoute === "data-visualization" && <DataVisualization />}
        </PageTransition>
      </AnimatePresence>
      
      {/* Keyboard shortcuts help modal */}
      <KeyboardShortcutsHelp
        shortcuts={keyboardShortcuts}
        isOpen={showShortcutsHelp}
        onClose={() => setShowShortcutsHelp(false)}
      />
      
      {/* Keyboard shortcut hint - bottom right corner */}
      <button
        onClick={() => setShowShortcutsHelp(true)}
        className="fixed bottom-4 right-4 w-8 h-8 bg-gray-800 dark:bg-gray-700 text-white rounded-full flex items-center justify-center text-sm font-semibold hover:bg-gray-700 dark:hover:bg-gray-600 transition-colors shadow-lg z-40"
        title="Keyboard shortcuts (?)"
      >
        ?
      </button>
    </MainLayout>
  );
}

/**
 * Root Component with all providers
 */
export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <AppContent />
          <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}