import { useState, useEffect, useMemo, useCallback } from 'react';
import { message } from 'antd';
import { projectService } from '@/services/projectService';
import type {
  Milestone as MilestoneType,
  Project,
  ProjectTask,
  Dependency,
  Sprint,
  ProjectDocument,
} from '@/types/project';
import type { ProjectPhase } from '@/types/phase';
import {
  useGetProjectByIdQuery,
  useUpdateProjectMutation,
  useUpdateProjectStatusMutation,
  useGetProjectTasksQuery,
  useGetProjectMembersQuery,
  useGetMilestonesQuery,
  useGetSprintsQuery,
  useGetDependenciesQuery,
  useGetProjectDocumentsQuery,
  useGetProjectQuickLinksQuery,
  useGetTimeSettingQuery,
} from '@/store/api/projectApiSlice';
import { useTaskPermissions } from '@/hooks/useTaskPermissions';
import { useHasPermission } from '@/hooks/useHasPermission';
import { PROJECT_PERMISSION_KEYS } from '@/config/projectModule';
import {
  mapBackendDepToLocal,
  mapBackendDocToLocal,
  mapBackendMilestoneToLocal,
  mapBackendProjectToLocal,
  mapBackendSprintToLocal,
  mapBackendTaskToProjectTask,
} from '../utils/projectMappers';

export function useProjectDetail(id: string | undefined) {
  const projectId = id ? Number(id) : undefined;
  const skipQuery = !projectId || isNaN(projectId);

  const canReadTeamView = useHasPermission(PROJECT_PERMISSION_KEYS.teamViewRead);
  const hasStatusUpdatePerm = useHasPermission(PROJECT_PERMISSION_KEYS.statusUpdate);

  const {
    data: backendProject,
    isLoading: loadingReal,
    error: projectError,
    refetch: refetchReal,
  } = useGetProjectByIdQuery(projectId!, { skip: skipQuery });

  const { data: backendTasks = [], refetch: refetchTasks } = useGetProjectTasksQuery(
    projectId ? { projectId } : undefined,
    { skip: skipQuery }
  );
  const {
    data: backendMyTasks = [],
    isLoading: loadingMyTasks,
    isError: myTasksError,
    refetch: refetchMyTasks,
  } = useGetProjectTasksQuery(projectId ? { projectId, scope: 'my' } : undefined, {
    skip: skipQuery,
  });
  const { data: backendMembers = [], refetch: refetchMembers } = useGetProjectMembersQuery(
    projectId!,
    { skip: skipQuery }
  );
  const { data: backendMilestones = [], refetch: refetchMilestones } = useGetMilestonesQuery(
    projectId!,
    { skip: skipQuery }
  );
  const { data: backendSprints = [], refetch: refetchSprints } = useGetSprintsQuery(projectId!, {
    skip: skipQuery,
  });
  const { data: backendDeps = [], refetch: refetchDeps } = useGetDependenciesQuery(projectId!, {
    skip: skipQuery,
  });
  const { data: backendDocs = [], refetch: refetchDocs } = useGetProjectDocumentsQuery(projectId!, {
    skip: skipQuery,
  });
  const { data: quickLinks = [] } = useGetProjectQuickLinksQuery(projectId!, {
    skip: skipQuery,
  });
  const { data: timeSetting } = useGetTimeSettingQuery();
  const timeTrackingEnabled = timeSetting?.enabled ?? true;

  const [updateProject] = useUpdateProjectMutation();
  const [updateProjectStatus, { isLoading: isUpdatingStatus }] = useUpdateProjectStatusMutation();

  const [milestones, setMilestones] = useState<MilestoneType[]>([]);
  const [phases, setPhases] = useState<ProjectPhase[]>([]);
  const [localTasks, setLocalTasks] = useState<ProjectTask[]>([]);
  const [dependencies, setDependencies] = useState<Dependency[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [localProject, setLocalProject] = useState<Project | null>(null);

  const loadLocalData = useCallback(() => {
    if (!id) return;
    const numId = Number(id);
    const proj = projectService.getProjectById(numId);
    if (proj) {
      setLocalProject(proj);
      setMilestones(projectService.getMilestones(proj.id));
      setPhases(projectService.getPhases(proj.id));
      setLocalTasks(projectService.getProjectTasks(proj.id));
      setDependencies(projectService.getDependencies(proj.id));
      setSprints(projectService.getSprints(proj.id));
      setDocuments(projectService.getDocuments(proj.id));
      return;
    }
    setLocalTasks(projectService.getProjectTasks(numId));
    setMilestones([]);
    setPhases([]);
    setDependencies([]);
    setSprints([]);
    setDocuments([]);
  }, [id]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(loadLocalData);
    return () => window.cancelAnimationFrame(frame);
  }, [loadLocalData]);

  const loadData = () => {
    refetchReal();
    refetchTasks();
    refetchMyTasks();
    refetchMembers();
    refetchMilestones();
    refetchSprints();
    refetchDeps();
    refetchDocs();
    loadLocalData();
  };

  const effectiveMilestones = useMemo<MilestoneType[]>(
    () => (backendMilestones.length > 0 ? backendMilestones.map(mapBackendMilestoneToLocal) : milestones),
    [backendMilestones, milestones]
  );

  const effectiveSprints = useMemo<Sprint[]>(
    () => (backendSprints.length > 0 ? backendSprints.map(mapBackendSprintToLocal) : sprints),
    [backendSprints, sprints]
  );

  const effectiveDependencies = useMemo<Dependency[]>(
    () => (backendDeps.length > 0 ? backendDeps.map(mapBackendDepToLocal) : dependencies),
    [backendDeps, dependencies]
  );

  const effectiveDocuments = useMemo<ProjectDocument[]>(
    () => (backendProject ? backendDocs.map(mapBackendDocToLocal) : documents),
    [backendDocs, backendProject, documents]
  );

  const tasks = useMemo<ProjectTask[]>(
    () =>
      backendProject
        ? backendTasks.map((bt) =>
            mapBackendTaskToProjectTask(bt, backendProject.project_key || 'PRJ')
          )
        : localTasks,
    [backendProject, backendTasks, localTasks]
  );

  const myTasks = useMemo<ProjectTask[]>(
    () =>
      backendMyTasks.map((task) =>
        mapBackendTaskToProjectTask(task, backendProject?.project_key || 'PRJ')
      ),
    [backendMyTasks, backendProject?.project_key]
  );

  const project = useMemo<Project | null>(() => {
    const base = backendProject ? mapBackendProjectToLocal(backendProject) : localProject;
    if (!base) return null;
    if (backendMembers.length === 0) return base;

    const mappedMembers = backendMembers.map((m) => {
      const rawRole = String(m.role || 'member').toLowerCase();
      const normRole: 'lead' | 'manager' | 'member' | 'viewer' =
        rawRole === 'lead' || rawRole === 'manager' || rawRole === 'viewer' ? rawRole : 'member';
      return {
        userId: Number(m.user_id),
        name: m.name || m.email || `User #${m.user_id}`,
        email: m.email || '',
        avatar: m.image_url,
        role: normRole,
      };
    });
    return { ...base, members: mappedMembers };
  }, [backendProject, localProject, backendMembers]);

  const perms = useTaskPermissions(project);

  const doneDocsCount = effectiveDocuments.filter((d) => d.status === 'done').length;
  const activeDocsCount = effectiveDocuments.filter((d) => d.status !== 'not_needed').length;
  const overdueDocsCount = effectiveDocuments.filter(
    (d) =>
      ['not_started', 'in_progress'].includes(d.status) &&
      Boolean(d.dueDate && new Date(d.dueDate) < new Date())
  ).length;

  const isAdvancedMode = project?.mode === 'advanced';
  const canChangeProjectStatus = Boolean(backendProject) && (hasStatusUpdatePerm || perms.isLead);
  const isForbidden = (projectError as { status?: number } | undefined)?.status === 403;

  const handleToggleMode = async () => {
    if (!backendProject) return;
    const nextMode = isAdvancedMode ? 'simple' : 'advanced';
    try {
      await updateProject({
        id: backendProject.project_id,
        data: { mode: nextMode },
      }).unwrap();
      message.success(`Advanced tools ${nextMode === 'advanced' ? 'enabled' : 'turned off'}`);
      refetchReal();
    } catch {
      message.error('Failed to switch project mode');
    }
  };

  const handleHeaderStatusChange = async (newStatus: string) => {
    if (!backendProject) return;
    try {
      await updateProjectStatus({
        id: backendProject.project_id,
        project_status: newStatus,
        reason: 'Status updated from project overview',
      }).unwrap();
      message.success(`Project status updated to ${newStatus}`);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to update project status';
      message.error(msg);
    }
  };

  return {
    backendProject,
    project,
    loadingReal,
    isForbidden,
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
  };
}
