import { useNavigate } from 'react-router-dom';
import { FolderKanban, Plus, Search, LayoutGrid, Table as TableIcon } from 'lucide-react';
import { Input, Select, Button, Row, Col, Space, Radio, Spin, Tooltip, Alert, Empty } from 'antd';
import { ProjectCard } from '@/components/projects/ProjectCard';
import { ProjectTable } from '@/components/projects/ProjectTable';
import { useProjectsList } from './hooks/useProjectsList';
import { ProjectStatsGrid } from './components/ProjectStatsGrid';
import { ProjectFormModal } from './modals/ProjectFormModal';

export function ProjectsListPage() {
  const navigate = useNavigate();
  const {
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
    isSubmitting,
    savingVisibility,
    refetch,
    openCreateModal,
    openEditModal,
    closeModal,
    handleFormFinish,
    handleDelete,
    handleVisibilityChange,
  } = useProjectsList();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div>
          <h1 className="text-xl font-black text-foreground flex items-center gap-2.5">
            <FolderKanban className="text-primary" size={22} />
            <span>Projects</span>
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Track lifecycle, sprints, and team workflows across all departments.
          </p>
        </div>

        <Button
          type="primary"
          icon={<Plus size={15} />}
          onClick={openCreateModal}
          className="rounded-xl font-bold text-sm h-9 shadow-xs shrink-0"
        >
          New Project
        </Button>
      </div>

      <ProjectStatsGrid
        stats={stats}
        statusFilter={statusFilter}
        onToggleFilter={(key) => setStatusFilter((prev) => (prev === key ? 'all' : key))}
      />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <Space wrap size="small" className="w-full sm:w-auto">
          <Input
            prefix={<Search size={13} className="text-muted" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, key or department..."
            className="rounded-lg w-full sm:w-72"
            allowClear
            size="middle"
          />

          <Select
            value={deptFilter}
            onChange={setDeptFilter}
            className="w-44"
            size="middle"
            options={[
              { value: 'all', label: 'All Departments' },
              ...availableDepts.map((d) => ({ value: d.name, label: d.name })),
            ]}
          />

          {statusFilter !== 'all' && (
            <Tooltip title="Clear status filter">
              <Button
                size="middle"
                onClick={() => setStatusFilter('all')}
                className="rounded-lg text-xs"
              >
                Clear Filter
              </Button>
            </Tooltip>
          )}
        </Space>

        <Radio.Group
          value={viewMode}
          onChange={(e) => setViewMode(e.target.value)}
          buttonStyle="solid"
          size="small"
        >
          <Radio.Button value="table">
            <span className="flex items-center gap-1">
              <TableIcon size={12} /> Table
            </span>
          </Radio.Button>
          <Radio.Button value="grid">
            <span className="flex items-center gap-1">
              <LayoutGrid size={12} /> Grid
            </span>
          </Radio.Button>
        </Radio.Group>
      </div>

      {projectsError ? (
        <Alert
          type="error"
          showIcon
          message="Could not load projects"
          description="There was a problem loading visible projects. Please try again."
          action={
            <Button size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
          className="rounded-xl"
        />
      ) : loadingProjects ? (
        <div className="flex justify-center items-center py-24">
          <Spin size="large" tip="Loading projects..." />
        </div>
      ) : viewMode === 'table' ? (
        <ProjectTable
          projects={filteredProjects}
          loading={loadingProjects}
          onOpenProject={(proj) => navigate(`/projects/${proj.project_id}`)}
          onEditProject={openEditModal}
          onDeleteProject={handleDelete}
          onUpdateVisibility={handleVisibilityChange}
          visibilitySaving={savingVisibility}
        />
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-card py-16">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No projects found" />
        </div>
      ) : (
        <Row gutter={[16, 16]}>
          {filteredProjects.map((project) => (
            <Col xs={24} sm={12} lg={8} key={project.project_id}>
              <ProjectCard
                project={project}
                onClick={(proj) => navigate(`/projects/${proj.project_id}`)}
              />
            </Col>
          ))}
        </Row>
      )}

      <ProjectFormModal
        modalMode={modalMode}
        configMode={configMode}
        selectedType={selectedType}
        editingProject={editingProject}
        form={form}
        availableDepts={availableDepts}
        flatUsers={flatUsers}
        isSubmitting={isSubmitting}
        onConfigModeChange={setConfigMode}
        onSelectType={setSelectedType}
        onClose={closeModal}
        onFinish={handleFormFinish}
      />
    </div>
  );
}
