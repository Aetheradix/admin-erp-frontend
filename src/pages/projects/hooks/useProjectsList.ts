import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, message } from 'antd';
import dayjs from 'dayjs';
import { PROJECT_TYPE_TEMPLATES, type ProjectTypeTemplate } from '../config/projectTemplates';
import { departmentService } from '@/services/departmentService';
import { useAuth } from '@/hooks/useAuth';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import {
  useGetRawProjectsQuery,
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useUpdateProjectMutation,
  useUpdateProjectVisibilityMutation,
  type BackendProject,
} from '@/store/api/projectApiSlice';
import { PROJECT_STATUS_CONFIG, normalizeProjectStatus } from '@/config/projectModule';
import type { ProjectFormValues } from '../types';
import { isOverdueProject } from '../utils/isOverdueProject';

export function useProjectsList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: hierarchyData } = useGetOrganizationHierarchyQuery();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [configMode, setConfigMode] = useState<'simple' | 'advanced'>('simple');
  const [selectedType, setSelectedType] = useState<ProjectTypeTemplate>(PROJECT_TYPE_TEMPLATES[0]);
  const [editingProject, setEditingProject] = useState<BackendProject | null>(null);
  const [form] = Form.useForm<ProjectFormValues>();

  const {
    data: projects = [],
    isLoading: loadingProjects,
    isError: projectsError,
    refetch,
  } = useGetRawProjectsQuery(undefined, { refetchOnMountOrArgChange: true });

  const [createProject, { isLoading: creating }] = useCreateProjectMutation();
  const [deleteProject] = useDeleteProjectMutation();
  const [updateProject, { isLoading: updating }] = useUpdateProjectMutation();
  const [updateProjectVisibility, { isLoading: savingVisibility }] =
    useUpdateProjectVisibilityMutation();

  useEffect(() => {
    if (hierarchyData?.data) {
      departmentService.syncFromLiveUsers(
        hierarchyData.data.flatUsers || [],
        hierarchyData.data.departments || []
      );
    }
  }, [hierarchyData]);

  const availableDepts = useMemo(() => {
    const apiDepts = hierarchyData?.data?.departments ?? [];
    if (apiDepts.length > 0) {
      return apiDepts.map((d) => ({ id: d.id, name: d.department_name }));
    }
    return departmentService.getDepartments();
  }, [hierarchyData]);

  const flatUsers = hierarchyData?.data?.flatUsers ?? [];

  const stats = useMemo(() => {
    const total = projects.length;
    const statusCounts = Object.fromEntries(
      PROJECT_STATUS_CONFIG.statuses.map((status) => [
        status.value,
        projects.filter(
          (project) =>
            normalizeProjectStatus(project.project_status) === normalizeProjectStatus(status.value)
        ).length,
      ])
    );
    const overdue = projects.filter(isOverdueProject).length;
    return { total, statusCounts, overdue };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.toLowerCase();
    return projects.filter((p: BackendProject) => {
      const name = (p.project_name || '').toLowerCase();
      const key = (p.project_key || '').toLowerCase();
      const dept = p.department_name || '';

      const matchSearch =
        !search || name.includes(q) || key.includes(q) || dept.toLowerCase().includes(q);
      const matchDept = deptFilter === 'all' || dept === deptFilter;

      let matchStatus = true;
      if (statusFilter !== 'all') {
        matchStatus =
          statusFilter === 'overdue'
            ? isOverdueProject(p)
            : normalizeProjectStatus(p.project_status) === normalizeProjectStatus(statusFilter);
      }

      return matchSearch && matchDept && matchStatus;
    });
  }, [projects, search, deptFilter, statusFilter]);

  const openCreateModal = useCallback(() => {
    setEditingProject(null);
    setModalMode('create');
    setConfigMode('simple');
    setSelectedType(PROJECT_TYPE_TEMPLATES[0]);
    form.resetFields();
    form.setFieldsValue({
      methodology: PROJECT_TYPE_TEMPLATES[0].defaultMethodology,
      priority: 'Medium',
      project_status: 'Planning',
      project_type: PROJECT_TYPE_TEMPLATES[0].id,
      mode: 'simple',
      estimation_unit: 'hours',
      auto_shift_mode: 'flexible',
      owner_user_id: user?.id ? Number(user.id) : undefined,
      member_ids: user?.id ? [Number(user.id)] : [],
      start_date: dayjs(),
      end_date: null,
    });
  }, [form, user]);

  const openEditModal = useCallback(
    (project: BackendProject) => {
      setEditingProject(project);
      setModalMode('edit');
      const m = project.mode === 'advanced' ? 'advanced' : 'simple';
      setConfigMode(m);
      form.resetFields();
      form.setFieldsValue({
        project_name: project.project_name,
        project_key: project.project_key,
        description: project.project_description,
        department_id: project.department_id,
        owner_user_id: project.owner_user_id,
        project_manager_id: project.project_manager_id,
        start_date: project.start_date ? dayjs(project.start_date) : null,
        end_date: project.end_date ? dayjs(project.end_date) : null,
        methodology: project.methodology || 'scrum',
        priority: project.priority || 'Medium',
        project_status: project.project_status || 'Planning',
        project_type: project.project_type || 'Software',
        mode: m,
        client_name: project.client_name || '',
        estimation_unit: project.estimation_unit || 'hours',
        auto_shift_mode: project.auto_shift_mode || 'flexible',
      });
    },
    [form]
  );

  const closeModal = useCallback(() => {
    setModalMode(null);
    setEditingProject(null);
    form.resetFields();
  }, [form]);

  const handleCreateProject = async (values: ProjectFormValues) => {
    try {
      const derivedKey = (values.project_key?.trim() || values.project_name.slice(0, 4))
        .toUpperCase()
        .replace(/\s/g, '')
        .slice(0, 10);

      const created = await createProject({
        project_name: values.project_name.trim(),
        project_key: derivedKey,
        project_description: values.description || '',
        project_status: values.project_status || 'Planning',
        department_id: values.department_id,
        owner_user_id: values.owner_user_id || (user?.id as number),
        project_manager_id:
          values.project_manager_id || values.owner_user_id || (user?.id as number),
        start_date: values.start_date ? values.start_date.format('YYYY-MM-DD') : undefined,
        end_date: values.end_date ? values.end_date.format('YYYY-MM-DD') : undefined,
        methodology: values.methodology || 'scrum',
        priority: values.priority || 'Medium',
        health: 'on_track',
        visibility: 'team',
        project_type: selectedType.id,
        mode: values.mode || configMode,
        client_name: values.client_name || undefined,
        estimation_unit: values.estimation_unit || 'hours',
        auto_shift_mode: values.auto_shift_mode || 'flexible',
        steps: selectedType.steps,
        member_ids: values.member_ids,
      }).unwrap();

      closeModal();
      message.success(`Project "${created.project_name}" created!`);
      refetch();
      navigate(`/projects/${created.project_id}`);
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to create project';
      message.error(msg);
    }
  };

  const handleEditProject = async (values: ProjectFormValues) => {
    if (!editingProject) return;
    try {
      await updateProject({
        id: editingProject.project_id,
        data: {
          project_name: values.project_name?.trim(),
          project_key: values.project_key?.toUpperCase().replace(/\s/g, '').slice(0, 10),
          project_description: values.description,
          department_id: values.department_id,
          owner_user_id: values.owner_user_id,
          project_manager_id: values.project_manager_id,
          start_date: values.start_date ? values.start_date.format('YYYY-MM-DD') : undefined,
          end_date: values.end_date ? values.end_date.format('YYYY-MM-DD') : undefined,
          methodology: values.methodology,
          priority: values.priority,
          project_type: values.project_type,
          mode: configMode,
          client_name: values.client_name,
          estimation_unit: values.estimation_unit,
          auto_shift_mode: values.auto_shift_mode,
        },
      }).unwrap();

      closeModal();
      message.success('Project updated successfully!');
      refetch();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message || 'Failed to update project';
      message.error(msg);
    }
  };

  const handleFormFinish = (values: ProjectFormValues) => {
    if (modalMode === 'edit') {
      handleEditProject(values);
    } else {
      handleCreateProject(values);
    }
  };

  const handleDelete = async (projectId: number) => {
    try {
      await deleteProject(projectId).unwrap();
      message.success('Project deleted');
      refetch();
    } catch {
      message.error('Failed to delete project');
    }
  };

  const handleVisibilityChange = async (
    projectId: number,
    hiddenFrom: { departments: number[]; users: number[]; roles: number[] }
  ) => {
    try {
      await updateProjectVisibility({ id: projectId, hiddenFrom }).unwrap();
      const count =
        hiddenFrom.departments.length + hiddenFrom.users.length + hiddenFrom.roles.length;
      message.success(
        count > 0
          ? 'Project visibility updated'
          : 'All visibility restrictions cleared — project is visible'
      );
      refetch();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Could not update project visibility';
      message.error(msg);
      throw err;
    }
  };

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    deptFilter,
    setDeptFilter,
    viewMode,
    setViewMode,
    modalMode,
    configMode,
    setConfigMode,
    selectedType,
    setSelectedType,
    editingProject,
    form,
    availableDepts,
    flatUsers,
    stats,
    filteredProjects,
    loadingProjects,
    projectsError,
    isSubmitting: creating || updating,
    savingVisibility,
    refetch,
    openCreateModal,
    openEditModal,
    closeModal,
    handleFormFinish,
    handleDelete,
    handleVisibilityChange,
  };
}
