import { useNavigate } from 'react-router-dom';
import { FolderKanban, Plus, Search } from 'lucide-react';
import type { Project } from '@/types/models';
import { PROJECT_SEARCH_THRESHOLD } from '../../constants';
import { filterProjects } from '../../utils/workDelivery';
import { ProjectRow } from './ProjectRow';
import { WorkDeliveryEmpty, WorkDeliveryList } from './WorkDeliveryPrimitives';

interface ProjectsTabProps {
  projects: Project[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function ProjectsTab({ projects, searchQuery, onSearchChange }: ProjectsTabProps) {
  const navigate = useNavigate();
  const filteredProjects = filterProjects(projects, searchQuery);

  return (
    <div className="flex-1 flex flex-col pt-1">
      {projects.length > PROJECT_SEARCH_THRESHOLD && (
        <div className="mb-3 relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search projects by name, category, or status..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search projects"
            className="w-full h-9 pl-9 pr-3 rounded-[10px] bg-background border border-border-subtle text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-primary focus:ring-[3px] focus:ring-primary-soft transition-colors duration-150"
          />
        </div>
      )}

      {filteredProjects.length === 0 ? (
        <WorkDeliveryEmpty
          icon={FolderKanban}
          iconSize={28}
          iconClassName="text-muted mb-2"
          title={searchQuery ? 'No matching projects found' : 'No active projects found'}
          message={
            searchQuery
              ? 'Try adjusting your search keywords'
              : 'Projects created or assigned to your team will appear here in real-time.'
          }
          messageClassName="text-[13px] text-muted mt-1 max-w-xs"
          action={
            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="mt-3 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[10px] bg-primary text-primary-foreground text-[13px] font-semibold hover:bg-primary-hover transition-colors duration-150 cursor-pointer">
              <Plus size={14} />
              <span>New Project</span>
            </button>
          }
        />
      ) : (
        <WorkDeliveryList>
          {filteredProjects.map((project) => (
            <ProjectRow key={project.id} project={project} />
          ))}
        </WorkDeliveryList>
      )}
    </div>
  );
}
