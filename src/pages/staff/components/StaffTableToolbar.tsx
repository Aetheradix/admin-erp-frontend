import { Input, Select, Space } from 'antd';
import { Search } from 'lucide-react';
import { useGetDepartmentsQuery } from '@/store/api/authApiSlice';

interface StaffTableToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeDepartment: string;
  onDepartmentChange: (value: string) => void;
}

interface DepartmentRecord {
  department_name?: string | null;
}

export function StaffTableToolbar({
  searchQuery,
  onSearchChange,
  activeDepartment,
  onDepartmentChange,
}: StaffTableToolbarProps) {
  const { data: departmentsData } = useGetDepartmentsQuery({});
  const departments: DepartmentRecord[] = Array.isArray(departmentsData?.data)
    ? departmentsData.data
    : [];
  const options = [
    { label: 'All departments', value: 'All' },
    ...departments
      .map((department) => department.department_name)
      .filter((name): name is string => Boolean(name))
      .map((name) => ({ label: name, value: name })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 border-y border-border-subtle py-2">
      <Space wrap size={8} className="min-w-0 flex-1">
        <Input
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search people, roles, or skills"
          prefix={<Search size={14} className="text-muted" />}
          allowClear
          aria-label="Search team directory"
          className="w-full min-w-56 sm:max-w-80"
        />
        <Select
          showSearch
          optionFilterProp="label"
          value={activeDepartment}
          aria-label="Filter by department"
          className="min-w-44"
          options={options}
          onChange={onDepartmentChange}
        />
      </Space>
    </div>
  );
}
