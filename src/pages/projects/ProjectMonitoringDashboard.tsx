import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Card,
  Row,
  Col,
  Statistic,
  Table,
  Tag,
  Tabs,
  Typography,
  Space,
  Empty,
  Select,
  Spin,
} from 'antd';
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  User,
  Building2,
  CheckSquare,
  Sparkles,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useHasPermission } from '@/hooks/useHasPermission';
import { PROJECT_PERMISSION_KEYS, normalizeProjectStatus } from '@/config/projectModule';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import {
  useGetRawProjectsQuery,
  useGetMyTasksQuery,
  useGetProjectTasksQuery,
  type BackendProject,
  type BackendTask,
} from '@/store/api/projectApiSlice';
import { calculateProjectProgress } from '@/utils/projectProgress';
import { StatusTag } from '@/components/projects/StatusTag';

const { Title, Paragraph } = Typography;

export default function ProjectMonitoringDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const hasTeamView = useHasPermission(PROJECT_PERMISSION_KEYS.teamViewRead);

  const [activeTab, setActiveTab] = useState<
    'my_work' | 'dept_tasks' | 'pm_view' | 'admin_overview'
  >('my_work');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('all');

  const { data: allProjects = [], isLoading: loadingProjects } = useGetRawProjectsQuery();
  const { data: myTasks = [], isLoading: loadingMyTasks } = useGetMyTasksQuery();
  const { data: scopedTasks = [], isLoading: loadingScopedTasks } = useGetProjectTasksQuery(
    hasTeamView ? { scope: 'team' } : undefined
  );
  const { data: hierarchyData } = useGetOrganizationHierarchyQuery();

  const allDepartments = useMemo(
    () => hierarchyData?.data?.departments ?? [],
    [hierarchyData]
  );

  // Merge tasks (already filtered by backend project visibility)
  const allVisibleTasks: BackendTask[] = useMemo(() => {
    const map = new Map<number, BackendTask>();
    scopedTasks.forEach((t) => map.set(t.task_id, t));
    myTasks.forEach((t) => {
      if (!map.has(t.task_id)) map.set(t.task_id, t);
    });
    return Array.from(map.values());
  }, [scopedTasks, myTasks]);

  const currentUserId = Number(user?.id || 0);

  const myAssignedTasks = useMemo(
    () =>
      allVisibleTasks.filter(
        (t) =>
          Number(t.allocated_to) === currentUserId ||
          t.assignees?.some((a) => Number(a.user_id) === currentUserId)
      ),
    [allVisibleTasks, currentUserId]
  );

  const myCreatedTasks = useMemo(
    () => allVisibleTasks.filter((t) => Number(t.allocated_by) === currentUserId),
    [allVisibleTasks, currentUserId]
  );

  const isDoneTask = (status?: string) => {
    const norm = String(status || '').toLowerCase().trim();
    return norm === 'done' || norm === 'completed';
  };

  const myPendingTasks = myAssignedTasks.filter((t) => !isDoneTask(t.task_status));
  const myCompletedTasks = myAssignedTasks.filter((t) => isDoneTask(t.task_status));

  const userDept = user?.department || '';
  const deptTasks = useMemo(() => {
    return allVisibleTasks.filter((t) => {
      if (selectedDeptFilter === 'all') {
        return !userDept || (t.department_name || '').toLowerCase() === userDept.toLowerCase();
      }
      return t.department_name === selectedDeptFilter;
    });
  }, [allVisibleTasks, userDept, selectedDeptFilter]);

  const myManagedProjects = useMemo(() => {
    return allProjects.filter(
      (p) =>
        Number(p.owner_user_id) === currentUserId ||
        Number(p.project_manager_id) === currentUserId ||
        Number(p.team_lead_id) === currentUserId ||
        Number(p.created_by) === currentUserId
    );
  }, [allProjects, currentUserId]);

  const orgTotalProjects = allProjects.length;
  const orgActiveProjects = allProjects.filter(
    (p) => normalizeProjectStatus(p.project_status) === 'active'
  ).length;
  const orgTotalTasks = allVisibleTasks.length;
  const orgCompletedTasks = allVisibleTasks.filter((t) => isDoneTask(t.task_status)).length;

  const taskTableColumns = [
    {
      title: 'Task Title',
      dataIndex: 'task_title',
      key: 'task_title',
      render: (text: string, record: BackendTask) => (
        <div
          className={record.project_id ? 'cursor-pointer hover:text-primary' : ''}
          onClick={() => record.project_id && navigate(`/projects/${record.project_id}`)}
        >
          <span className="font-bold text-foreground text-xs block">{text}</span>
          <span className="text-[11px] text-muted">
            {record.project_name || (record.project_id ? `Project #${record.project_id}` : 'Standalone')}
          </span>
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'task_status',
      key: 'task_status',
      render: (status: string) => {
        const done = isDoneTask(status);
        return <Tag color={done ? 'green' : 'blue'}>{status || 'To Do'}</Tag>;
      },
    },
    {
      title: 'Priority',
      dataIndex: 'priority',
      key: 'priority',
      render: (p: string) => (
        <Tag color={p === 'High' ? 'red' : p === 'Medium' ? 'orange' : 'blue'}>
          {p || 'Medium'}
        </Tag>
      ),
    },
    {
      title: 'Department',
      dataIndex: 'department_name',
      key: 'department',
      render: (val?: string) =>
        val ? <Tag color="geekblue">{val}</Tag> : <span className="text-xs text-muted">Not assigned</span>,
    },
    {
      title: 'Assignee',
      dataIndex: 'allocated_to_name',
      key: 'assignee',
      render: (val?: string) => (
        <span className="text-xs font-semibold">{val || 'Unassigned'}</span>
      ),
    },
    {
      title: 'Reporting Manager',
      dataIndex: 'reporting_manager_name',
      key: 'manager',
      render: (val?: string) => (
        <span className="text-xs text-muted">{val || 'Not assigned'}</span>
      ),
    },
    {
      title: 'Due Date',
      dataIndex: 'due_date',
      key: 'due_date',
      render: (val?: string) => (
        <span className="text-xs text-muted">{val ? String(val).slice(0, 10) : '—'}</span>
      ),
    },
  ];

  const isLoading = loadingProjects || loadingMyTasks || loadingScopedTasks;

  return (
    <div className="mx-auto w-full min-w-0 max-w-[1200px] p-3 sm:p-6">
      <div className="mb-5 sm:mb-6">
        <Title level={3} style={{ marginBottom: 4 }}>
          <FolderKanban size={22} className="inline text-primary mr-2" />
          Project & Task Monitoring Suite
        </Title>
        <Paragraph type="secondary">
          Live multi-tier monitoring: personal assignments, departmental task queues, delivery
          manager oversight, and organization-wide KPI health.
        </Paragraph>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={(k) => setActiveTab(k as typeof activeTab)}
        className="min-w-0"
        items={[
          {
            key: 'my_work',
            label: (
              <span className="flex items-center gap-1.5 font-bold text-xs">
                <User size={14} /> My Work ({myAssignedTasks.length})
              </span>
            ),
          },
          {
            key: 'dept_tasks',
            label: (
              <span className="flex items-center gap-1.5 font-bold text-xs">
                <Building2 size={14} /> Department Tasks ({deptTasks.length})
              </span>
            ),
          },
          {
            key: 'pm_view',
            label: (
              <span className="flex items-center gap-1.5 font-bold text-xs">
                <Sparkles size={14} /> Project Manager View ({myManagedProjects.length})
              </span>
            ),
          },
          {
            key: 'admin_overview',
            label: (
              <span className="flex items-center gap-1.5 font-bold text-xs">
                <CheckSquare size={14} /> Organization Overview ({orgTotalProjects})
              </span>
            ),
          },
        ]}
      />

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Spin size="large" />
        </div>
      ) : (
        <>
          {/* TAB 1: MY WORK */}
          {activeTab === 'my_work' && (
            <div className="space-y-6 mt-4">
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Assigned to Me"
                      value={myAssignedTasks.length}
                      prefix={<CheckSquare className="text-primary inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Pending Action"
                      value={myPendingTasks.length}
                      valueStyle={{ color: myPendingTasks.length > 0 ? '#faad14' : '#52c41a' }}
                      prefix={<Clock className="text-amber-500 inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Completed Tasks"
                      value={myCompletedTasks.length}
                      valueStyle={{ color: '#52c41a' }}
                      prefix={<CheckCircle2 className="text-emerald-500 inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Tasks Created by Me"
                      value={myCreatedTasks.length}
                      prefix={<User className="text-primary inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
              </Row>

              <Card
                title={
                  <Space>
                    <CheckSquare size={16} className="text-primary" />
                    <span className="text-sm font-black">My Active Assignments</span>
                  </Space>
                }
                bordered={false}
                className="rounded-2xl shadow-xs"
              >
                {myAssignedTasks.length === 0 ? (
                  <Empty description="You have no tasks assigned in visible projects." />
                ) : (
                  <Table
                    dataSource={myAssignedTasks}
                    columns={taskTableColumns}
                    rowKey="task_id"
                    pagination={{ pageSize: 8 }}
                    size="small"
                    scroll={{ x: 820 }}
                  />
                )}
              </Card>
            </div>
          )}

          {/* TAB 2: DEPARTMENT TASKS */}
          {activeTab === 'dept_tasks' && (
            <div className="space-y-6 mt-4">
              <div className="flex flex-col gap-2 rounded-2xl border border-border-subtle bg-surface-subtle p-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-semibold text-muted">Filter Department:</span>
                <Select
                  value={selectedDeptFilter}
                  onChange={setSelectedDeptFilter}
                  className="w-full sm:w-56"
                  options={[
                    { value: 'all', label: userDept ? `My Department (${userDept})` : 'All Departments' },
                    ...allDepartments.map((d) => ({
                      value: d.department_name,
                      label: d.department_name,
                    })),
                  ]}
                />
              </div>

              <Card
                title={
                  <Space>
                    <Building2 size={16} className="text-primary" />
                    <span className="text-sm font-black">Department Operational Queue</span>
                  </Space>
                }
                bordered={false}
                className="rounded-2xl shadow-xs"
              >
                <Table
                  dataSource={deptTasks}
                  columns={taskTableColumns}
                  rowKey="task_id"
                  pagination={{ pageSize: 8 }}
                  size="small"
                  scroll={{ x: 820 }}
                  locale={{ emptyText: <Empty description="No visible tasks in this department" /> }}
                />
              </Card>
            </div>
          )}

          {/* TAB 3: PROJECT MANAGER VIEW */}
          {activeTab === 'pm_view' && (
            <div className="space-y-6 mt-4">
              {myManagedProjects.length === 0 ? (
                <Empty description="No managed projects visible to you." />
              ) : (
                <Row gutter={[16, 16]}>
                  {myManagedProjects.map((p) => {
                    const progress = calculateProjectProgress(p);
                    return (
                      <Col xs={24} md={12} key={p.project_id}>
                        <Card
                          hoverable
                          onClick={() => navigate(`/projects/${p.project_id}`)}
                          bordered={false}
                          className="rounded-2xl shadow-xs border border-border-subtle"
                        >
                          <div className="flex justify-between items-start mb-2 gap-2">
                            <div>
                              <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 rounded-md bg-primary/10">
                                {p.project_key || 'PRJ'}
                              </span>
                              <h4 className="text-sm font-bold text-foreground mt-1">
                                {p.project_name}
                              </h4>
                            </div>
                            <Space size={4}>
                              {p.is_hidden && (
                                <Tag color="orange" icon={<EyeOff size={10} />} className="m-0 text-[10px]">
                                  Hidden
                                </Tag>
                              )}
                              <StatusTag status={p.project_status || 'Planning'} />
                            </Space>
                          </div>

                          <div className="text-xs text-muted space-y-1 mb-3">
                            <div>
                              Owner:{' '}
                              <span className="font-semibold text-foreground">
                                {p.owner_name || 'Not assigned'}
                              </span>
                            </div>
                            <div>
                              Department:{' '}
                              <span className="font-semibold text-foreground">
                                {p.department_name || 'Not assigned'}
                              </span>
                            </div>
                            <div>
                              Delivery Target:{' '}
                              <span className="font-semibold text-foreground">
                                {p.end_date || p.deadline ? String(p.end_date || p.deadline).slice(0, 10) : '—'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span>Delivery Progress</span>
                            <span>
                              {progress.percent}% ({progress.completed}/{progress.total})
                            </span>
                          </div>
                          <div className="w-full bg-border-subtle h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-primary h-full rounded-full"
                              style={{ width: `${progress.percent}%` }}
                            />
                          </div>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              )}
            </div>
          )}

          {/* TAB 4: ORG OVERVIEW */}
          {activeTab === 'admin_overview' && (
            <div className="space-y-6 mt-4">
              <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Visible Projects"
                      value={orgTotalProjects}
                      prefix={<FolderKanban className="text-primary inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Active Running Projects"
                      value={orgActiveProjects}
                      prefix={<Sparkles className="text-primary inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Visible Tasks"
                      value={orgTotalTasks}
                      prefix={<CheckSquare className="text-primary inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                  <Card bordered={false} className="rounded-2xl shadow-xs">
                    <Statistic
                      title="Total Completed"
                      value={orgCompletedTasks}
                      valueStyle={{ color: '#52c41a' }}
                      prefix={<CheckCircle2 className="text-emerald-500 inline mr-1" size={16} />}
                    />
                  </Card>
                </Col>
              </Row>

              <Card
                title={
                  <Space>
                    <FolderKanban size={16} className="text-primary" />
                    <span className="text-sm font-black">
                      Visible Projects &amp; Governance Ownership
                    </span>
                  </Space>
                }
                bordered={false}
                className="rounded-2xl shadow-xs"
              >
                <Table
                  dataSource={allProjects}
                  rowKey="project_id"
                  pagination={{ pageSize: 8 }}
                  size="small"
                  scroll={{ x: 900 }}
                  onRow={(record) => ({
                    onClick: () => navigate(`/projects/${record.project_id}`),
                    className: 'cursor-pointer hover:bg-muted/30',
                  })}
                  columns={[
                    {
                      title: 'Project Key & Name',
                      dataIndex: 'project_name',
                      key: 'name',
                      render: (name: string, record: BackendProject) => (
                        <div className="flex items-center gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-primary">
                              {record.project_key || 'PRJ'}
                            </span>
                            <div className="font-semibold text-xs">{name}</div>
                          </div>
                          {record.is_hidden && (
                            <Tag color="orange" icon={<EyeOff size={10} />} className="m-0 text-[10px]">
                              Hidden
                            </Tag>
                          )}
                        </div>
                      ),
                    },
                    {
                      title: 'Department',
                      dataIndex: 'department_name',
                      key: 'dept',
                      render: (val?: string) =>
                        val ? <Tag color="cyan">{val}</Tag> : <span className="text-xs text-muted">—</span>,
                    },
                    {
                      title: 'Project Owner',
                      dataIndex: 'owner_name',
                      key: 'owner',
                      render: (val?: string) => (
                        <span className="text-xs font-semibold">{val || 'Not assigned'}</span>
                      ),
                    },
                    {
                      title: 'Project Manager',
                      dataIndex: 'project_manager_name',
                      key: 'pm',
                      render: (val?: string) => (
                        <span className="text-xs text-muted">{val || 'Not assigned'}</span>
                      ),
                    },
                    {
                      title: 'Status',
                      dataIndex: 'project_status',
                      key: 'status',
                      render: (status: string) => <StatusTag status={status || 'Planning'} />,
                    },
                    {
                      title: 'Target Date',
                      key: 'targetDate',
                      render: (_: unknown, record: BackendProject) => {
                        const d = record.end_date || record.deadline;
                        return <span className="text-xs text-muted">{d ? String(d).slice(0, 10) : '—'}</span>;
                      },
                    },
                  ]}
                />
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
