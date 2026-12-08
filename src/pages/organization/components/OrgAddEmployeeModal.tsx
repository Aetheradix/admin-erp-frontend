import React, { useMemo } from 'react';
import { Button, Form, Input, message, Modal, Select } from 'antd';
import { Mail, UserPlus } from 'lucide-react';
import type { StaffMember } from '@/types/models';
import { useCreateStaffMutation } from '@/store/api/userSlice';
import type { HierarchyNodeUser, DepartmentHierarchyItem } from '@/store/api/organizationApiSlice';
import { getApiErrorMessage } from '@/shared/utils/apiError';

interface OrgAddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
  preselectedManagerId?: number | null;
  flatUsers: HierarchyNodeUser[];
  departments: DepartmentHierarchyItem[];
  onSuccess: (newUserId?: number) => void;
}

interface AddEmployeeValues {
  fullName: string;
  jobTitle: string;
  team: string;
  reportingManagerId?: number;
  email?: string;
  employeeId?: string;
  joiningDate?: string;
  photoUrl?: string;
}

export const OrgAddEmployeeModal: React.FC<OrgAddEmployeeModalProps> = ({
  open,
  onClose,
  preselectedManagerId,
  flatUsers,
  departments,
  onSuccess,
}) => {
  if (!open) return null;

  return (
    <AddEmployeeForm
      preselectedManagerId={preselectedManagerId}
      flatUsers={flatUsers}
      departments={departments}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
};

interface AddEmployeeFormProps {
  preselectedManagerId?: number | null;
  flatUsers: HierarchyNodeUser[];
  departments: DepartmentHierarchyItem[];
  onClose: () => void;
  onSuccess: (newUserId?: number) => void;
}

const AddEmployeeForm: React.FC<AddEmployeeFormProps> = ({
  preselectedManagerId,
  flatUsers,
  departments,
  onClose,
  onSuccess,
}) => {
  const [form] = Form.useForm<AddEmployeeValues>();
  const [createStaff, { isLoading }] = useCreateStaffMutation();

  const availableTeams = useMemo(() => {
    const teams = new Set<string>();
    departments.forEach((department) => {
      if (department.department_name) teams.add(department.department_name);
    });
    flatUsers.forEach((user) => {
      if (user.department) teams.add(user.department);
    });
    if (teams.size === 0) {
      [
        'Executive',
        'Engineering',
        'Product',
        'Design',
        'Growth',
        'People & Ops',
        'Sales',
        'Finance',
      ].forEach((team) => teams.add(team));
    }
    return Array.from(teams);
  }, [departments, flatUsers]);

  const initialManagerId = preselectedManagerId || flatUsers[0]?.id;
  const initialTeam = preselectedManagerId
    ? flatUsers.find((user) => user.id === preselectedManagerId)?.department ||
      availableTeams[0] ||
      'Engineering'
    : flatUsers[0]?.department || availableTeams[0] || 'Executive';

  const handleSubmit = async (values: AddEmployeeValues) => {
    const cleanName = values.fullName.trim();
    const finalEmail =
      values.email?.trim() ||
      `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@aetheradix.com`;

    try {
      const res = await createStaff({
        name: cleanName,
        username: cleanName,
        email: finalEmail,
        designation: values.jobTitle.trim(),
        role: 'Staff',
        department: values.team,
        reporting_manager_id: values.reportingManagerId ?? null,
        employee_code: values.employeeId?.trim() || undefined,
        join_date: values.joiningDate || undefined,
        image_url: values.photoUrl?.trim() || undefined,
        status: 'Active',
      }).unwrap();

      const response = res as StaffMember & {
        data?: { id?: number | string };
        user?: { id?: number | string };
      };
      const rawId = response?.id ?? response.data?.id ?? response.user?.id;
      const newId = rawId != null ? Number(rawId) : undefined;

      message.success(`${cleanName} successfully added to the organization!`);
      onClose();
      onSuccess(newId != null && !Number.isNaN(newId) ? newId : undefined);
    } catch (error) {
      console.error('Failed to create employee:', error);
      message.error(getApiErrorMessage(error, 'Failed to add employee'));
    }
  };

  return (
    <Modal
      open
      onCancel={onClose}
      title={
        <div className="flex items-center gap-3 pr-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserPlus size={19} />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold text-foreground">Add employee</span>
            <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
              Add a member to the organization chart and reporting hierarchy
            </span>
          </span>
        </div>
      }
      width="min(720px, calc(100vw - 24px))"
      centered
      mask={{ closable: !isLoading }}
      closable={!isLoading}
      keyboard={!isLoading}
      styles={{
        root: { padding: 0, overflow: 'hidden' },
        header: { padding: '20px 24px', marginBottom: 0, borderBottom: '1px solid var(--border)' },
        body: { padding: '20px 24px 4px', maxHeight: 'min(72vh, 680px)', overflowY: 'auto' },
        footer: { padding: '16px 24px', marginTop: 0, borderTop: '1px solid var(--border)' },
      }}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button size="large" onClick={onClose} disabled={isLoading} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            form="add-employee-form"
            loading={isLoading}
            className="w-full sm:w-auto">
            Add employee
          </Button>
        </div>
      }>
      <Form<AddEmployeeValues>
        id="add-employee-form"
        form={form}
        layout="vertical"
        requiredMark="optional"
        initialValues={{
          team: initialTeam,
          reportingManagerId: initialManagerId,
          employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
          joiningDate: new Date().toISOString().split('T')[0],
        }}
        onValuesChange={(changedValues) => {
          if (changedValues.fullName !== undefined) {
            const clean = String(changedValues.fullName)
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]/g, '.');
            form.setFieldsValue({ email: clean ? `${clean}@aetheradix.com` : '' });
          }
        }}
        onFinish={handleSubmit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <Form.Item
            label="Full name"
            name="fullName"
            rules={[
              { required: true, whitespace: true, message: 'Enter the employee’s full name.' },
            ]}>
            <Input size="large" autoFocus placeholder="e.g. Alex Morgan" autoComplete="name" />
          </Form.Item>
          <Form.Item
            label="Job title"
            name="jobTitle"
            rules={[{ required: true, whitespace: true, message: 'Enter the job title.' }]}>
            <Input size="large" placeholder="e.g. Senior Frontend Engineer" />
          </Form.Item>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <Form.Item
            label="Team / department"
            name="team"
            rules={[{ required: true, message: 'Select a team or department.' }]}>
            <Select
              size="large"
              options={availableTeams.map((team) => ({ value: team, label: team }))}
              placeholder="Select a team"
            />
          </Form.Item>
          <Form.Item label="Reports to (manager)" name="reportingManagerId">
            <Select
              size="large"
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select a manager"
              options={flatUsers.map((user) => ({
                value: user.id,
                label: `${user.username} · ${user.designation || user.role}`,
              }))}
            />
          </Form.Item>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <Form.Item
            label={
              <span className="inline-flex items-center gap-1.5">
                <Mail size={14} /> Work email
              </span>
            }
            name="email"
            rules={[{ type: 'email', warningOnly: true, message: 'Enter a valid work email.' }]}>
            <Input size="large" placeholder="alex.m@aetheradix.com" autoComplete="email" />
          </Form.Item>
          <Form.Item label="Employee ID" name="employeeId">
            <Input size="large" placeholder="EMP-1049" />
          </Form.Item>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <Form.Item label="Joining date" name="joiningDate">
            <Input size="large" type="date" />
          </Form.Item>
          <Form.Item
            label="Profile photo URL (optional)"
            name="photoUrl"
            rules={[{ type: 'url', warningOnly: true, message: 'Enter a valid image URL.' }]}>
            <Input size="large" type="url" placeholder="https://..." />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};
