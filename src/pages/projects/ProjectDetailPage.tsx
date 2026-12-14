import { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  FolderKanban,
  FileText,
  Clock,
  Calendar,
  Sparkles,
  Columns,
  ListTodo,
  Layers,
  Activity,
  Link2,
  Settings,
} from 'lucide-react';
import { Tabs, Button, Tag, message, Spin } from 'antd';
import type { ProjectTask } from '@/types/project';
import { OverviewTab } from './tabs/OverviewTab';
import { BoardTab } from './tabs/BoardTab';
import { ListTab } from './tabs/ListTab';
import { PhasesTab } from './tabs/PhasesTab';
import { TimelineTab } from './tabs/TimelineTab';
import { SprintsTab } from './tabs/SprintsTab';
import { DocumentsTab } from './tabs/DocumentsTab';
import { QuickLinksTab } from './tabs/QuickLinksTab';
import { TimeTab } from './tabs/TimeTab';
import { ActivityTab } from './tabs/ActivityTab';
import { TeamOverviewTab } from './tabs/TeamOverviewTab';
import { ProjectSettingsTab } from './tabs/ProjectSettingsTab';
import { SmartTaskCreateModal } from './modals/SmartTaskCreateModal';
import { TaskDrawer } from '@/components/projects/TaskDrawer';
import { PROJECT_TEAM_VIEW_CONFIG } from '@/config/projectModule';
import { useProjectDetail } from './hooks/useProjectDetail';
import { ProjectDetailHeader } from './components/ProjectDetailHeader';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const setActiveTab = (tab: string) => setSearchParams({ tab }, { replace: true });

  const [showSmartTaskModal, setShowSmartTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<ProjectTask | null>(null);
  const [startedTaskId, setStartedTaskId] = useState<number | null>(null);

  const detail = useProjectDetail(id);

  if (detail.loadingReal) {
    return (
      <div className="flex justify-center items-center py-24">
        <Spin size="large" tip="Loading project..." />
      </div>
    );
  }

  if (detail.isForbidden) {
    return (
      <div className="flex flex-col justify-center items-center py-24 gap-3 text-center">
        <div className="text-lg font-bold text-main">You don&apos;t have access to this project</div>
        <div className="text-sm text-muted">
          Projects are visible only to their members and organization admins.
        </div>
        <Button type="primary" onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </div>
    );
  }

  if (!detail.project) {
    return (
      <div className="flex justify-center items-center py-24 text-muted">
        Project not found.{' '}
        <Button type="link" onClick={() => navigate('/projects')}>
          Back to Projects
        </Button>
      </div>
    );
  }

  const {
    project,
    backendProject,
    phases,
    tasks,
    myTasks,
    loadingMyTasks,
    myTasksError,
    effectiveMilestones,
    effectiveSprints,
    effectiveDependencies,
    effectiveDocuments,
    quickLinks,
    timeTrackingEnabled,
    canReadTeamView,
    perms,
    isAdvancedMode,
    canChangeProjectStatus,
    isUpdatingStatus,
    doneDocsCount,
    activeDocsCount,
    overdueDocsCount,
    loadData,
    handleToggleMode,
    handleHeaderStatusChange,
  } = detail;

  const handleStartProject = () => {
    setActiveTab('board');
    message.info('Start a sprint or move a task to In Progress to activate this project.');
  };

  const tabItems = [
    {
      key: 'overview',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <FolderKanban size={14} /> Overview
        </span>
      ),
      children: (
        <OverviewTab
          project={project}
          milestones={effectiveMilestones}
          tasks={tasks}
          progressSource={backendProject}
          sprints={effectiveSprints}
          documents={effectiveDocuments}
          canManageQuickLinks={!perms.isViewer}
          onTabChange={setActiveTab}
          onAddTask={() => setShowSmartTaskModal(true)}
          onProjectUpdated={loadData}
        />
      ),
    },
    {
      key: 'list',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <ListTodo size={14} /> List
        </span>
      ),
      children: (
        <ListTab
          project={project}
          milestones={effectiveMilestones}
          tasks={tasks}
          phases={phases}
          onTasksUpdated={loadData}
        />
      ),
    },
    {
      key: 'board',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <Columns size={14} /> Board
        </span>
      ),
      children: (
        <BoardTab
          project={project}
          tasks={myTasks}
          phases={phases}
          milestones={effectiveMilestones}
          onTasksUpdated={loadData}
          isLoading={loadingMyTasks}
          isError={myTasksError}
        />
      ),
    },
    ...(canReadTeamView
      ? [
          {
            key: 'team-overview',
            label: <span className="font-bold">{PROJECT_TEAM_VIEW_CONFIG.label}</span>,
            children: <TeamOverviewTab projectId={project.id} />,
          },
        ]
      : []),
    {
      key: 'documents',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <FileText size={14} /> Documents
          <Tag className="ml-1 text-[10px] m-0 rounded-full" color="default">
            {doneDocsCount}/{activeDocsCount}
          </Tag>
        </span>
      ),
      children: (
        <DocumentsTab
          project={project}
          documents={effectiveDocuments}
          onDocumentsUpdated={loadData}
        />
      ),
    },
    {
      key: 'quick-links',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <Link2 size={14} /> Quick Links
          {quickLinks.length > 0 && (
            <Tag className="ml-1 text-[10px] m-0 rounded-full" color="default">
              {quickLinks.length}
            </Tag>
          )}
        </span>
      ),
      children: <QuickLinksTab projectId={project.id} canManageLinks={!perms.isViewer} />,
    },
    ...(isAdvancedMode
      ? [
          {
            key: 'timeline',
            label: (
              <span className="flex items-center gap-1.5 font-bold">
                <Calendar size={14} /> Timeline (Gantt)
              </span>
            ),
            children: (
              <TimelineTab
                project={project}
                milestones={effectiveMilestones}
                tasks={tasks}
                dependencies={effectiveDependencies}
                onUpdated={loadData}
              />
            ),
          },
          {
            key: 'sprints',
            label: (
              <span className="flex items-center gap-1.5 font-bold">
                <Sparkles size={14} /> Sprints
              </span>
            ),
            children: (
              <SprintsTab
                project={project}
                sprints={effectiveSprints}
                tasks={tasks}
                onSprintsUpdated={loadData}
              />
            ),
          },
          ...(timeTrackingEnabled
            ? [
                {
                  key: 'time',
                  label: (
                    <span className="flex items-center gap-1.5 font-bold">
                      <Clock size={14} /> My Time
                    </span>
                  ),
                  children: <TimeTab project={project} tasks={tasks} />,
                },
              ]
            : []),
        ]
      : []),
    {
      key: 'phases',
      label: (
        <span className="flex items-center gap-1.5 font-bold">
          <Layers size={14} /> Steps & Milestones
          <Tag className="ml-1 text-[10px] m-0 rounded-full" color="blue">
            {effectiveMilestones.length || phases.length}
          </Tag>
        </span>
      ),
      children: (
        <PhasesTab
          project={project}
          phases={phases}
          milestones={effectiveMilestones}
          tasks={tasks}
          onPhasesUpdated={loadData}
        />
      ),
    },
    ...(backendProject
      ? [
          {
            key: 'activity',
            label: (
              <span className="flex items-center gap-1.5 font-bold">
                <Activity size={14} /> Activity
              </span>
            ),
            children: <ActivityTab projectId={backendProject.project_id} />,
          },
          {
            key: 'settings',
            label: (
              <span className="flex items-center gap-1.5 font-bold">
                <Settings size={14} /> Settings
              </span>
            ),
            children: <ProjectSettingsTab project={backendProject} onProjectUpdated={loadData} />,
          },
        ]
      : []),
  ];

  const startedTask =
    startedTaskId != null ? (tasks.find((t) => t.id === startedTaskId) ?? null) : null;

  return (
    <div className="space-y-6">
      <ProjectDetailHeader
        project={project}
        isHidden={backendProject?.is_hidden}
        isAdvancedMode={isAdvancedMode}
        canChangeStatus={canChangeProjectStatus}
        isUpdatingStatus={isUpdatingStatus}
        canCreateTask={perms.canCreate}
        doneDocsCount={doneDocsCount}
        activeDocsCount={activeDocsCount}
        overdueDocsCount={overdueDocsCount}
        onStatusChange={handleHeaderStatusChange}
        onToggleMode={handleToggleMode}
        onOpenTab={setActiveTab}
        onStartProject={handleStartProject}
        onOpenCreateTask={() => setShowSmartTaskModal(true)}
      />

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
        size="large"
        className="projects-detail-tabs"
      />

      <SmartTaskCreateModal
        visible={showSmartTaskModal}
        projectId={project.id}
        projectKey={project.key}
        phases={phases}
        tasks={tasks}
        projectMembers={project.members}
        advanced={isAdvancedMode}
        canManageMembers={perms.canManageMembers}
        editTask={editingTask}
        onClose={() => {
          setShowSmartTaskModal(false);
          setEditingTask(null);
        }}
        onSuccess={(savedTask, started) => {
          setShowSmartTaskModal(false);
          setEditingTask(null);
          loadData();
          const newId = (savedTask as { task_id?: number } | undefined)?.task_id;
          if (started && newId) {
            setStartedTaskId(newId);
          }
        }}
      />

      <TaskDrawer
        task={startedTask}
        open={Boolean(startedTask)}
        advanced={isAdvancedMode}
        canEdit={startedTask ? perms.canEdit(startedTask) : false}
        onEditTask={(t) => {
          setStartedTaskId(null);
          setEditingTask(t);
          setShowSmartTaskModal(true);
        }}
        onClose={() => setStartedTaskId(null)}
        onTaskUpdated={loadData}
      />
    </div>
  );
}
