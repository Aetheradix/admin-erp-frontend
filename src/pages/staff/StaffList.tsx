import { useMemo, useState } from 'react';
import { Avatar, Button, Space, Table, Typography, type TableColumnsType } from 'antd';
import { Edit2, Shield, Trash2, UserRound, UserRoundPlus } from 'lucide-react';
import { PageHeader } from '@/components/ui/composed/PageHeader';
import { PageShell, EmptyState, RowActions, StatusBadge } from '@/shared';
import type { RowAction } from '@/shared/types/table';
import { StaffTableToolbar } from './components/StaffTableToolbar';
import { StaffDirectoryHeader } from './components/StaffDirectoryHeader';
import { StaffMemberFormModal } from './components/StaffMemberFormModal';
import { useStaff } from './hooks/useStaff';
import { useAuth } from '@/hooks/useAuth';
import { EmployeeModelViewModal } from '@/pages/organization/components/EmployeeModelViewModal';
import type { StaffMember } from '@/types/models';

export function StaffList() {
  const [selectedEmployeeForModel, setSelectedEmployeeForModel] = useState<StaffMember | null>(
    null
  );
  const {
    handleSubmit,
    onAddMember,
    isLoading,
    isError,
    refetch,
    searchQuery,
    setSearchQuery,
    activeDepartment,
    setActiveDepartment,
    staff,
    handleEdit,
    handleDelete,
    handlePromote,
    showForm,
    setShowForm,
    editingMember,
  } = useStaff();

  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const rowActions = useMemo<RowAction<StaffMember>[]>(
    () =>
      isAdmin
        ? [
            {
              key: 'edit',
              label: 'Edit profile',
              icon: <Edit2 size={14} />,
              onClick: (member) => handleEdit(String(member.id)),
            },
            {
              key: 'promote',
              label: 'Manage role',
              icon: <Shield size={14} />,
              onClick: (member) => handlePromote(String(member.id)),
            },
            {
              key: 'delete',
              label: 'Remove member',
              icon: <Trash2 size={14} />,
              danger: true,
              onClick: (member) => handleDelete(String(member.id)),
            },
          ]
        : [],
    [isAdmin, handleEdit, handlePromote, handleDelete]
  );

  const columns = useMemo<TableColumnsType<StaffMember>>(
    () => [
      {
        key: 'employee',
        title: 'Employee',
        render: (_value, member) => (
          <Space size={10} className="min-w-48">
            <Avatar src={member.image_url || member.image} icon={<UserRound size={15} />} />
            <span className="flex min-w-0 flex-col">
              <Typography.Text strong className="max-w-56 truncate text-[13px]">
                {member.name || member.username || 'Team member'}
              </Typography.Text>
              <Typography.Text className="text-[11px] text-muted">
                {member.employee_code || member.employee_id || member.email}
              </Typography.Text>
            </span>
          </Space>
        ),
      },
      {
        title: 'Department',
        dataIndex: 'department',
        key: 'department',
        render: (department: string) => department || '—',
      },
      {
        title: 'Role',
        key: 'role',
        render: (_value, member) => member.designation || member.role || 'Employee',
      },
      {
        title: 'Email',
        dataIndex: 'email',
        key: 'email',
        render: (email: string) => <Typography.Text className="text-xs">{email || '—'}</Typography.Text>,
      },
      {
        title: 'Status',
        dataIndex: 'status',
        key: 'status',
        render: (status?: string) => <StatusBadge status={status || 'Unknown'} />,
      },
      ...(rowActions.length > 0
        ? [
            {
              title: 'Actions',
              key: 'actions',
              width: 112,
              align: 'right' as const,
              render: (_value: unknown, member: StaffMember) => (
                <RowActions row={member} actions={rowActions} />
              ),
            },
          ]
        : []),
    ],
    [rowActions]
  );

  return (
    <PageShell
      isLoading={isLoading}
      isError={isError}
      errorMessage="We couldn’t load the team directory. Please retry."
      onRetry={() => void refetch()}
      className="flex flex-col gap-4 pb-8">
      <PageHeader
        title="People"
        description="A searchable directory of your team, roles, and departments."
        primaryAction={
          isAdmin
            ? {
                label: 'Add employee',
                onClick: onAddMember,
                icon: 'pi pi-user-plus',
              }
            : undefined
        }
      />

      <StaffTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeDepartment={activeDepartment}
        onDepartmentChange={setActiveDepartment}
      />
      <StaffDirectoryHeader count={staff.length} department={activeDepartment} />

      <Table<StaffMember>
        rowKey="id"
        columns={columns}
        dataSource={staff}
        size="small"
        scroll={{ x: 820 }}
        pagination={{ pageSize: 20, showSizeChanger: true, pageSizeOptions: ['10', '20', '50', '100'] }}
        onRow={(member) => ({
          onClick: () => setSelectedEmployeeForModel(member),
          onKeyDown: (event) => {
            if (event.target === event.currentTarget && event.key === 'Enter') {
              setSelectedEmployeeForModel(member);
            }
          },
          tabIndex: 0,
          'aria-label': `View ${member.name || member.username || 'employee'} details`,
        })}
        locale={{
          emptyText: (
            <EmptyState
              icon={UserRound}
              title="No team members found"
              message="Try another search or department."
              action={isAdmin && <Button icon={<UserRoundPlus size={15} />} onClick={onAddMember}>Add employee</Button>}
            />
          ),
        }}
      />

      <EmployeeModelViewModal
        isOpen={!!selectedEmployeeForModel}
        onClose={() => setSelectedEmployeeForModel(null)}
        employee={selectedEmployeeForModel}
      />

      <StaffMemberFormModal
        visible={showForm}
        onHide={() => setShowForm(false)}
        member={editingMember}
        onSubmit={handleSubmit}
      />
    </PageShell>
  );
}
