/**
 * Project Selector Component
 * 
 * Dropdown for selecting which customer project (domain) to analyze.
 * Similar to Ahrefs project selector - positioned in header.
 * 
 * Features:
 * - Search through projects
 * - Switch project from any page
 * - Special "View All Links in Database" project
 * - Shows current project
 * - Updates all pages dynamically
 * 
 * @component
 * @example
 * ```tsx
 * <ProjectSelector
 *   selectedProject={currentProject}
 *   onSelectProject={handleProjectChange}
 * />
 * ```
 */

import { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Database, Globe, Check } from 'lucide-react';

export interface Project {
  id: string;
  domain: string;
  brand: string;
  links: number;
  isViewAll?: boolean;
}

interface ProjectSelectorProps {
  /** Currently selected project */
  selectedProject: Project | null;
  
  /** Available projects list */
  projects: Project[];
  
  /** Project selection handler */
  onSelectProject: (project: Project) => void;
  
  /** Optional CSS classes */
  className?: string;
}

export default function ProjectSelector({
  selectedProject,
  projects,
  onSelectProject,
  className = ''
}: ProjectSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  /**
   * Close dropdown when clicking outside
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  /**
   * Filter projects based on search
   */
  const filteredProjects = projects.filter(project =>
    project.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.brand.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  /**
   * Handle project selection
   */
  const handleSelect = (project: Project) => {
    onSelectProject(project);
    setIsOpen(false);
    setSearchQuery('');
  };
  
  /**
   * Get display text for selected project
   */
  const getDisplayText = () => {
    if (!selectedProject) return 'Select Project';
    if (selectedProject.isViewAll) return 'View All Links in Database';
    return selectedProject.domain;
  };
  
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Selector Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-w-[280px]"
      >
        {/* Icon */}
        <div className="flex-shrink-0">
          {selectedProject?.isViewAll ? (
            <Database className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          ) : (
            <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          )}
        </div>
        
        {/* Text */}
        <div className="flex-1 text-left truncate">
          <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
            {getDisplayText()}
          </div>
          {selectedProject && !selectedProject.isViewAll && (
            <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {selectedProject.brand} • {selectedProject.links.toLocaleString()} links
            </div>
          )}
          {selectedProject?.isViewAll && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              All projects combined
            </div>
          )}
        </div>
        
        {/* Chevron */}
        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform ${
            isOpen ? 'transform rotate-180' : ''
          }`}
        />
      </button>
      
      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full mt-2 left-0 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 max-h-[400px] overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100"
                autoFocus
              />
            </div>
          </div>
          
          {/* Projects List */}
          <div className="overflow-y-auto flex-1">
            {filteredProjects.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                No projects found
              </div>
            ) : (
              <div className="py-1">
                {filteredProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => handleSelect(project)}
                    className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                      selectedProject?.id === project.id
                        ? 'bg-blue-50 dark:bg-blue-900/20'
                        : ''
                    }`}
                  >
                    {/* Icon */}
                    <div className="flex-shrink-0">
                      {project.isViewAll ? (
                        <Database className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      ) : (
                        <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      )}
                    </div>
                    
                    {/* Content */}
                    <div className="flex-1 text-left">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {project.isViewAll ? 'View All Links in Database' : project.domain}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {project.isViewAll
                          ? `${project.links.toLocaleString()} total links across all projects`
                          : `${project.brand} • ${project.links.toLocaleString()} links`
                        }
                      </div>
                    </div>
                    
                    {/* Checkmark if selected */}
                    {selectedProject?.id === project.id && (
                      <Check className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
          
          {/* Footer Info */}
          <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''} available
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * USAGE EXAMPLES:
 * 
 * 1. Basic Usage (in Header):
 * ```tsx
 * const [selectedProject, setSelectedProject] = useState<Project | null>(null);
 * 
 * const projects: Project[] = [
 *   {
 *     id: 'view-all',
 *     domain: 'All Projects',
 *     brand: 'Database',
 *     links: 1247,
 *     isViewAll: true
 *   },
 *   {
 *     id: 'techstartup',
 *     domain: 'techstartup.com',
 *     brand: 'Tech Startup AB',
 *     links: 342
 *   },
 *   // ... more projects
 * ];
 * 
 * <ProjectSelector
 *   selectedProject={selectedProject}
 *   projects={projects}
 *   onSelectProject={setSelectedProject}
 * />
 * ```
 * 
 * 2. With Data Filtering:
 * ```tsx
 * function Dashboard() {
 *   const [selectedProject, setSelectedProject] = useState<Project | null>(null);
 *   
 *   // Filter data based on selected project
 *   const filteredData = useMemo(() => {
 *     if (!selectedProject || selectedProject.isViewAll) {
 *       return allLinksData; // Show all
 *     }
 *     return allLinksData.filter(link => 
 *       link.targetDomain === selectedProject.domain
 *     );
 *   }, [selectedProject, allLinksData]);
 *   
 *   return (
 *     <div>
 *       <ProjectSelector
 *         selectedProject={selectedProject}
 *         projects={projects}
 *         onSelectProject={setSelectedProject}
 *       />
 *       <DataDisplay data={filteredData} />
 *     </div>
 *   );
 * }
 * ```
 * 
 * 3. Persist Selection:
 * ```tsx
 * const [selectedProject, setSelectedProject] = useLocalStorage<Project | null>(
 *   'linkdb-selected-project',
 *   null
 * );
 * 
 * <ProjectSelector
 *   selectedProject={selectedProject}
 *   projects={projects}
 *   onSelectProject={setSelectedProject}
 * />
 * ```
 */
