import React, { useMemo } from 'react';
import { Select, Avatar, Space } from 'antd';
import { useGetOrganizationHierarchyQuery } from '@/store/api/organizationApiSlice';
import { useGetUsersQuery } from '@/store/api/userSlice';

export interface ResolvedEmployeeOrg {
  userId: number;
  userName: string;
  email: string;
  avatar?: string;
  designation?: string;
  departmentId?: number | null;
  departmentName?: string | null;
  reportingManagerId?: number | null;
  reportingManagerName?: string | null;
  deptHeadId?: number | null;
  deptHeadName?: string | null;
}

interface EmployeeSelectorProps {
  value?: number | null;
  onChange?: (userId: number | undefined, employee?: ResolvedEmployeeOrg) => void;
  placeholder?: string;
  fallbackLabel?: string;
  departmentId?: number;
  allowClear?: boolean;
  className?: string;
  style?: React.CSSProperties;
  size?: 'small' | 'middle' | 'large';
  disabled?: boolean;
}

export const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({
  value,
  onChange,
  placeholder = 'Select Employee',
  fallbackLabel,
  departmentId,
  allowClear = true,
  className = 'w-full',
  style,
  size = 'middle',
  disabled = false,
}) => {
  const { data: orgResponse, isLoading: isLoadingOrg } = useGetOrganizationHierarchyQuery();
  const { data: allUsers = [], isLoading: isLoadingUsers } = useGetUsersQuery();

  const employees: ResolvedEmployeeOrg[] = useMemo(() => {
    const flatUsers = orgResponse?.data?.flatUsers ?? [];
    const departments = orgResponse?.data?.departments ?? [];

    const deptById = new Map(departments.map((d) => [Number(d.id), d]));
    const deptByName = new Map(
      departments.map((d) => [String(d.department_name || '').toLowerCase().trim(), d])
    );

    const map = new Map<number, ResolvedEmployeeOrg>();

    flatUsers.forEach((u) => {
      const uid = Number(u.id);
      if (!uid) return;
      const matchedDept =
        (u.department_id ? deptById.get(Number(u.department_id)) : undefined) ||
        (u.department ? deptByName.get(String(u.department).toLowerCase().trim()) : undefined);

      map.set(uid, {
        userId: uid,
        userName: u.username || u.email || `User #${uid}`,
        email: u.email || '',
        avatar: u.image_url || undefined,
        designation: u.designation || u.role || undefined,
        departmentId: matchedDept?.id ?? (u.department_id ? Number(u.department_id) : null),
        departmentName: matchedDept?.department_name || u.department || null,
        reportingManagerId: u.reporting_manager_id ? Number(u.reporting_manager_id) : null,
        reportingManagerName: u.reporting_manager_name || null,
        deptHeadId: matchedDept?.head_user_id ? Number(matchedDept.head_user_id) : null,
        deptHeadName: matchedDept?.head_name || null,
      });
    });

    allUsers.forEach((u) => {
      const uid = Number(u.id);
      if (!uid || map.has(uid)) return;
      const matchedDept = u.department
        ? deptByName.get(String(u.department).toLowerCase().trim())
        : undefined;
      map.set(uid, {
        userId: uid,
        userName: u.name || u.username || u.email || `User #${uid}`,
        email: u.email || '',
        avatar: u.image_url || u.image || undefined,
        designation: u.designation || u.role || undefined,
        departmentId: matchedDept?.id ?? null,
        departmentName: matchedDept?.department_name || u.department || null,
        reportingManagerId: u.reporting_manager_id ? Number(u.reporting_manager_id) : null,
        reportingManagerName: u.reporting_manager_name || null,
        deptHeadId: matchedDept?.head_user_id ? Number(matchedDept.head_user_id) : null,
        deptHeadName: matchedDept?.head_name || null,
      });
    });

    return Array.from(map.values()).sort((a, b) => a.userName.localeCompare(b.userName));
  }, [orgResponse, allUsers]);

  const filteredEmployees = useMemo(() => {
    if (!departmentId) return employees;
    return employees.filter((e) => Number(e.departmentId) === Number(departmentId));
  }, [employees, departmentId]);

  const options = useMemo(() => {
    const list = filteredEmployees.map((emp) => ({
      value: emp.userId,
      label: emp.userName,
      employee: emp,
    }));
    if (value != null && fallbackLabel && !list.some((o) => o.value === Number(value))) {
      list.unshift({
        value: Number(value),
        label: fallbackLabel,
        employee: {
          userId: Number(value),
          userName: fallbackLabel,
          email: '',
        },
      });
    }
    return list;
  }, [filteredEmployees, value, fallbackLabel]);

  return (
    <Select
      value={value ?? undefined}
      onChange={(nextVal) => {
        if (nextVal == null) {
          onChange?.(undefined, undefined);
          return;
        }
        const emp = employees.find((e) => e.userId === Number(nextVal));
        onChange?.(Number(nextVal), emp);
      }}
      placeholder={placeholder}
      allowClear={allowClear}
      showSearch
      loading={isLoadingOrg || isLoadingUsers}
      size={size}
      disabled={disabled}
      className={className}
      style={style}
      filterOption={(input, option) => {
        const emp = (option as { employee?: ResolvedEmployeeOrg } | undefined)?.employee;
        if (!emp) return false;
        const text = `${emp.userName} ${emp.designation || ''} ${emp.departmentName || ''} ${emp.email}`.toLowerCase();
        return text.includes(input.toLowerCase());
      }}
      options={options}
      optionRender={(option) => {
        const emp = (option.data as { employee: ResolvedEmployeeOrg }).employee;
        const safeEmpName = emp.userName.trim() || 'User';
        const initials = safeEmpName
          .split(' ')
          .filter(Boolean)
          .map((n: string) => n[0])
          .join('')
          .slice(0, 2)
          .toUpperCase();

        return (
          <div className="flex items-center justify-between py-1">
            <Space size={8}>
              <Avatar
                size="small"
                src={emp.avatar}
                className="bg-primary/20 text-primary font-bold text-xs shrink-0"
              >
                {initials}
              </Avatar>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-foreground leading-tight truncate">
                  {emp.userName}
                </span>
                <span className="text-[10px] text-muted-foreground leading-tight truncate">
                  {[emp.designation, emp.departmentName].filter(Boolean).join(' · ') || 'No department'}
                </span>
              </div>
            </Space>
          </div>
        );
      }}
    />
  );
};
