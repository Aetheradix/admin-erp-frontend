import React, { useMemo, useState } from 'react';
import { Button, Col, Form, Input, Modal, Row, Select, message } from 'antd';
import {
  UserPlus,
  Mail,
  Briefcase,
  User,
  Building2,
  Calendar,
  Hash,
  Image,
} from 'lucide-react';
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

export const OrgAddEmployeeModal: React.FC<OrgAddEmployeeModalProps> = ({
  open,
  onClose,
  preselectedManagerId,
  flatUsers,
  departments,
  onSuccess,
}) => {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={580}
      centered
      destroyOnHidden
      title={
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#e8583a]/10 text-[#e8583a] flex items-center justify-center shrink-0">
            <UserPlus size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900">Add New Employee</div>
            <div className="text-xs font-normal text-slate-500">
              Add a member to the organization chart and reporting hierarchy
            </div>
          </div>
        </div>
      }>
      {open && (
        <AddEmployeeForm
          preselectedManagerId={preselectedManagerId}
          flatUsers={flatUsers}
          departments={departments}
          onClose={onClose}
          onSuccess={onSuccess}
        />
      )}
    </Modal>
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
  const [createStaff, { isLoading }] = useCreateStaffMutation();

  const availableTeams = useMemo(() => {
    const set = new Set<string>();
    departments.forEach((d) => {
      if (d.department_name) set.add(d.department_name);
    });
    flatUsers.forEach((u) => {
      if (u.department) set.add(u.department);
    });
    if (set.size === 0) {
      set.add('Executive');
      set.add('Engineering');
      set.add('Product');
      set.add('Design');
      set.add('Growth');
      set.add('People & Ops');
      set.add('Sales');
      set.add('Finance');
    }
    return Array.from(set);
  }, [departments, flatUsers]);

  const initialManagerId = preselectedManagerId || flatUsers[0]?.id || null;
  const initialTeam = preselectedManagerId
    ? flatUsers.find((u) => u.id === preselectedManagerId)?.department ||
      availableTeams[0] ||
      'Engineering'
    : flatUsers[0]?.department || availableTeams[0] || 'Executive';

  const [fullName, setFullName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [team, setTeam] = useState<string>(initialTeam);
  const [reportingManagerId, setReportingManagerId] = useState<number | null>(initialManagerId);
  const [email, setEmail] = useState('');
  const [employeeId, setEmployeeId] = useState(
    () => `EMP-${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [photoUrl, setPhotoUrl] = useState('');

  const handleNameChange = (nameVal: string) => {
    setFullName(nameVal);
    const clean = nameVal
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '.');
    if (clean) {
      setEmail(`${clean}@aetheradix.com`);
    } else {
      setEmail('');
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      message.error('Please enter the employee full name');
      return;
    }
    if (!jobTitle.trim()) {
      message.error('Please enter the job title');
      return;
    }
    if (!team) {
      message.error('Please select a team / department');
      return;
    }

    const cleanName = fullName.trim();
    const finalEmail =
      email.trim() || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '.')}@aetheradix.com`;

    try {
      const res = await createStaff({
        name: cleanName,
        username: cleanName,
        email: finalEmail,
        designation: jobTitle.trim(),
        role: 'Staff',
        department: team,
        reporting_manager_id: reportingManagerId,
        employee_code: employeeId.trim() || undefined,
        join_date: joiningDate || undefined,
        image_url: photoUrl.trim() || undefined,
        status: 'Active',
      }).unwrap();

      message.success(`${cleanName} successfully added to the organization!`);
      onClose();

      const response = res as StaffMember & {
        data?: { id?: number | string };
        user?: { id?: number | string };
      };
      const rawId = response?.id ?? response.data?.id ?? response.user?.id;
      const newId = rawId != null ? Number(rawId) : undefined;

      onSuccess(newId != null && !Number.isNaN(newId) ? newId : undefined);
    } catch (err) {
      console.error('Failed to create employee:', err);
      message.error(getApiErrorMessage(err, 'Failed to add employee'));
    }
  };

  return (
    <Form layout="vertical" onFinish={() => void handleSubmit()} className="mt-4">
      <Row gutter={[12, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <User size={13} className="text-[#e8583a]" /> Full Name
              </span>
            }
            required>
            <Input
              autoFocus
              value={fullName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Alex Morgan"
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Briefcase size={13} className="text-[#e8583a]" /> Job Title
              </span>
            }
            required>
            <Input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[12, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Building2 size={13} className="text-[#e8583a]" /> Team / Department
              </span>
            }
            required>
            <Select
              showSearch
              optionFilterProp="label"
              value={team}
              onChange={(val) => setTeam(val)}
              options={availableTeams.map((t) => ({ value: t, label: t }))}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <User size={13} className="text-[#e8583a]" /> Reports To (Manager)
              </span>
            }>
            <Select
              showSearch
              allowClear
              optionFilterProp="label"
              value={reportingManagerId ?? undefined}
              onChange={(val) => setReportingManagerId(val ?? null)}
              options={flatUsers.map((u) => ({
                value: u.id,
                label: `${u.username} (${u.designation || u.role})`,
              }))}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[12, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Mail size={13} className="text-slate-400" /> Work Email
              </span>
            }>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex.m@aetheradix.com"
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Hash size={13} className="text-slate-400" /> Employee ID
              </span>
            }>
            <Input
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="EMP-1049"
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={[12, 0]}>
        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Calendar size={13} className="text-slate-400" /> Joining Date
              </span>
            }>
            <Input
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
          </Form.Item>
        </Col>

        <Col xs={24} sm={12}>
          <Form.Item
            label={
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Image size={13} className="text-slate-400" /> Profile Photo URL
              </span>
            }>
            <Input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://..."
            />
          </Form.Item>
        </Col>
      </Row>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <Button onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={isLoading}
          style={{ backgroundColor: '#e8583a', borderColor: '#e8583a' }}>
          Add Employee
        </Button>
      </div>
    </Form>
  );
};
