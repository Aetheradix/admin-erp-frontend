import { useState, useMemo } from 'react';
import { Avatar, Input, Select, Spin, Tag, message } from 'antd';
import { Building2, GitBranch, UserCheck } from 'lucide-react';
import { Dialog } from '@/shared/components/ui/composed/Dialog';
import { Button } from '@/shared/components/ui/primitives/Button';
import {
  useCreateDepartmentMutation,
  type DepartmentHierarchyItem,
  type HierarchyNodeUser,
} from '../../../../api/organizationApiSlice';
import { useGetUsersQuery } from '@/features/employees';
import { getApiErrorMessage } from '@/shared/utils/apiError';

interface CreateDepartmentDialogProps {
  open: boolean;
  onClose: () => void;
  flatUsers: HierarchyNodeUser[];
  departments: DepartmentHierarchyItem[];
  onSuccess: () => void;
}

interface EmployeeOption {
  id: number;
  name: string;
  email: string;
  employeeCode?: string | null;
  designation?: string | null;
  department?: string | null;
  avatar?: string | null;
}

export function CreateDepartmentDialog({
  open,
  onClose,
  flatUsers,
  departments,
  onSuccess,
}: CreateDepartmentDialogProps) {
  const [createDepartment, { isLoading: isCreating }] = useCreateDepartmentMutation();
  const { data: allUsers = [], isLoading: isLoadingUsers } = useGetUsersQuery(undefined, {
    skip: !open,
  });

  const [departmentName, setDepartmentName] = useState('');
  const [selectedHeadId, setSelectedHeadId] = useState<number | null>(null);
  const [parentDeptId, setParentDeptId] = useState<number | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  // Reset the form every time the dialog is (re)opened — done during render so
  // the fields are already cleared before the dialog paints.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDepartmentName('');
      setSelectedHeadId(null);
      setParentDeptId(null);
      setNameError(null);
    }
  }

  // Merge active employees from organization hierarchy and users API cleanly
  const employeeOptions: EmployeeOption[] = useMemo(() => {
    const map = new Map<number, EmployeeOption>();

    flatUsers.forEach((u) => {
      if (!u?.id) return;
      map.set(Number(u.id), {
        id: Number(u.id),
        name: u.username || u.email || `User #${u.id}`,
        email: u.email || '',
        employeeCode: u.employee_code || null,
        designation: u.designation || u.role || null,
        department: u.department || null,
        avatar: u.image_url || null,
      });
    });

    allUsers.forEach((u) => {
      const uid = Number(u.id);
      if (!uid) return;
      if (u.status && String(u.status).toLowerCase() !== 'active') return;
      const existing = map.get(uid);
      map.set(uid, {
        id: uid,
        name: existing?.name || u.name || u.username || u.email || `User #${uid}`,
        email: existing?.email || u.email || '',
        employeeCode: existing?.employeeCode || u.employee_code || u.employee_id || null,
        designation: existing?.designation || u.designation || u.role || null,
        department: existing?.department || u.department || null,
        avatar: existing?.avatar || u.image_url || u.image || null,
      });
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [flatUsers, allUsers]);

  const validateName = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return 'Department name is required.';
    if (trimmed.length < 2) return 'Department name must be at least 2 characters.';
    const duplicate = departments.some(
      (d) => d.department_name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return 'A department with this name already exists.';
    return null;
  };

  const handleNameChange = (val: string) => {
    setDepartmentName(val);
    if (nameError) {
      setNameError(validateName(val));
    }
  };

  const handleSubmit = async () => {
    if (isCreating) return;
    const err = validateName(departmentName);
    if (err) {
      setNameError(err);
      return;
    }

    try {
      await createDepartment({
        department_name: departmentName.trim(),
        head_user_id: selectedHeadId,
        parent_department_id: parentDeptId,
      }).unwrap();

      message.success(`Department "${departmentName.trim()}" created successfully.`);
      setDepartmentName('');
      setSelectedHeadId(null);
      setParentDeptId(null);
      setNameError(null);
      onClose();
      onSuccess();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to create department.');
      if (msg.toLowerCase().includes('already exists')) {
        setNameError(msg);
      }
      message.error(msg);
    }
  };

  return (
    <Dialog
      visible={open}
      onHide={isCreating ? () => {} : onClose}
      header={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Building2 size={18} />
          </div>
          <div>
            <div className="text-lg font-black text-foreground leading-tight">
              Create Department
            </div>
            <div className="text-xs font-normal text-muted-foreground mt-0.5">
              Add a department, assign its head, and map it into the organization hierarchy
            </div>
          </div>
        </div>
      }
      className="max-w-lg"
    >
      <div className="space-y-4 pt-2">
        {/* A. Department Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground block">
            Department Name <span className="text-rose-500">*</span>
          </label>
          <Input
            size="large"
            maxLength={100}
            autoFocus
            placeholder="e.g. Product Engineering, Growth Marketing"
            value={departmentName}
            status={nameError ? 'error' : undefined}
            onChange={(e) => handleNameChange(e.target.value)}
            onPressEnter={handleSubmit}
          />
          {nameError && <p className="text-xs text-rose-500 font-medium m-0">{nameError}</p>}
        </div>

        {/* B. Department Head */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <UserCheck size={13} className="text-primary" />
            Department Head (Optional)
          </label>
          <Select
            showSearch
            allowClear
            size="large"
            className="w-full"
            loading={isLoadingUsers}
            placeholder="Search employee by name, ID, email, or designation..."
            value={selectedHeadId ?? undefined}
            onChange={(val) => setSelectedHeadId(val != null ? Number(val) : null)}
            notFoundContent={
              isLoadingUsers ? (
                <div className="py-4 flex justify-center">
                  <Spin size="small" />
                </div>
              ) : (
                <div className="py-3 text-center text-xs text-muted-foreground">
                  No active employees match your search
                </div>
              )
            }
            filterOption={(input, option) => {
              const emp = (option as { employee?: EmployeeOption } | undefined)?.employee;
              if (!emp) return false;
              const haystack = `${emp.name} ${emp.email} ${emp.employeeCode || ''} ${emp.designation || ''} ${emp.id}`.toLowerCase();
              return haystack.includes(input.toLowerCase());
            }}
            options={employeeOptions.map((emp) => ({
              value: emp.id,
              label: emp.name,
              employee: emp,
            }))}
            optionRender={(option) => {
              const emp = (option.data as { employee: EmployeeOption }).employee;
              const initials = emp.name.slice(0, 2).toUpperCase();
              return (
                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      size={28}
                      src={emp.avatar || undefined}
                      className="bg-primary/15 text-primary font-bold text-xs shrink-0"
                    >
                      {initials}
                    </Avatar>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-foreground truncate flex items-center gap-1.5">
                        {emp.name}
                        {emp.employeeCode && (
                          <Tag className="m-0 text-[10px] font-mono leading-tight px-1">
                            {emp.employeeCode}
                          </Tag>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {[emp.designation, emp.email].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }}
          />
          <p className="text-[11px] text-muted-foreground m-0">
            The selected Department Head will automatically be linked to this department.
          </p>
        </div>

        {/* C. Parent Department */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <GitBranch size={13} className="text-primary" />
            Parent Department (Optional)
          </label>
          <Select
            showSearch
            allowClear
            size="large"
            className="w-full"
            placeholder="None (Top-level department)"
            value={parentDeptId ?? undefined}
            onChange={(val) => setParentDeptId(val != null ? Number(val) : null)}
            filterOption={(input, option) =>
              String(option?.label ?? '')
                .toLowerCase()
                .includes(input.toLowerCase())
            }
            options={departments.map((d) => ({
              value: d.id,
              label: d.department_name,
            }))}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/60">
          <Button variant="ghost" onClick={onClose} disabled={isCreating}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={isCreating}
            disabled={isCreating}
            className="px-6"
          >
            Create Department
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
