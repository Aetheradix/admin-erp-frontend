import type { Dispatch, SetStateAction } from 'react';
import { Select } from 'antd';
import { Dialog } from '@/shared/components/ui/composed/Dialog';
import { Button } from '@/shared/components/ui/primitives/Button';
import type { DepartmentHierarchyItem, HierarchyNodeUser } from '../../../../api/organizationApiSlice';
import type { EditDepartmentModalState } from './types';

interface EditDepartmentDialogProps {
  state: EditDepartmentModalState;
  setState: Dispatch<SetStateAction<EditDepartmentModalState>>;
  flatUsers: HierarchyNodeUser[];
  departments: DepartmentHierarchyItem[];
  isUpdating: boolean;
  onSave: () => void;
  onClose: () => void;
}

export function EditDepartmentDialog({
  state,
  setState,
  flatUsers,
  departments,
  isUpdating,
  onSave,
  onClose,
}: EditDepartmentDialogProps) {
  return (
    <Dialog
      visible={state.open}
      onHide={onClose}
      header="Configure Department Leadership"
      className="max-w-md">
      {state.department && (
        <div className="space-y-4 pt-2">
          <div>
            <label className="text-xs font-bold text-foreground block mb-1">Department Name</label>
            <p className="text-sm font-black text-foreground">{state.department.department_name}</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              Designate Department Head
            </label>
            <Select
              showSearch
              placeholder="Select an employee as Department Head..."
              allowClear
              className="w-full"
              value={state.selectedHeadId || undefined}
              onChange={(val) =>
                setState((prev) => ({
                  ...prev,
                  selectedHeadId: val ? Number(val) : null,
                }))
              }
              filterOption={(input, option) =>
                (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
              options={flatUsers.map((user) => ({
                value: user.id,
                label: `${user.username} (${user.email}) -- ${user.role}`,
              }))}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground block">
              Parent Department (Optional)
            </label>
            <Select
              showSearch
              placeholder="None (Top-level department)"
              allowClear
              className="w-full"
              value={state.parentDeptId || undefined}
              onChange={(val) =>
                setState((prev) => ({
                  ...prev,
                  parentDeptId: val ? Number(val) : null,
                }))
              }
              filterOption={(input, option) =>
                String(option?.label ?? '')
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              options={(() => {
                // Exclude self and all descendants to prevent circular hierarchy
                const excluded = new Set<number>();
                if (state.department?.id) {
                  const queue = [Number(state.department.id)];
                  while (queue.length > 0) {
                    const curr = queue.shift()!;
                    if (excluded.has(curr)) continue;
                    excluded.add(curr);
                    departments.forEach((d) => {
                      if (Number(d.parent_department_id) === curr) {
                        queue.push(Number(d.id));
                      }
                    });
                  }
                }
                return departments
                  .filter((department) => !excluded.has(Number(department.id)))
                  .map((department) => ({
                    value: department.id,
                    label: department.department_name,
                  }));
              })()}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/60">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={onSave} loading={isUpdating} className="px-6">
              Save Department
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
