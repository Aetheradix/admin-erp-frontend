import { Avatar, Button, Select, Tag, Tooltip } from 'antd';
import { Check, Search, X, ChevronDown } from 'lucide-react';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';
import type { SelectableEmployee } from '../types';
import {
  getEmployeeRole,
  getQuickEmployeeState,
  isEmployeeSelected,
  matchesEmployeeSearch,
} from '../utils/assignees';

export function SingleAssigneePicker({ form }: { form: SmartTaskCreateFormModel }) {
  const {
    canManageMembers,
    employeeDropdownOpen,
    employeeSearch,
    employeeSelectRef,
    handleEmployeeTriggerKeyDown,
    isLoadingUsers,
    openEmployeePicker,
    removeSingleAssignee,
    selectSingleAssignee,
    clearSingleAssignee,
    selectableEmployees,
    selectedSingleEmployee,
    setEmployeeDropdownVisibility,
    searchEmployees,
    toggleQuickAssignee,
    singleAssigneeId,
    user,
  } = form;
  return (
    <div className="space-y-3">
      {/* Clickable Assignee Area (Nobody yet OR Assigned Employee Card) */}
      <div
        role="button"
        tabIndex={0}
        onClick={openEmployeePicker}
        onKeyDown={handleEmployeeTriggerKeyDown}
        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
          selectedSingleEmployee
            ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
            : 'border-dashed border-border hover:border-primary/60 hover:bg-primary/5'
        }`}>
        {selectedSingleEmployee ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                src={selectedSingleEmployee.avatar}
                size={36}
                className="shrink-0 bg-primary text-white font-bold">
                {selectedSingleEmployee.name.slice(0, 1).toUpperCase()}
              </Avatar>
              <div className="min-w-0">
                <div className="text-sm font-bold text-main truncate flex items-center gap-1.5">
                  {selectedSingleEmployee.name}
                  {selectedSingleEmployee.id === Number(user?.id) && (
                    <span className="text-xs text-primary font-bold">(me)</span>
                  )}
                </div>
                <div className="text-xs text-muted truncate">
                  {selectedSingleEmployee.designation ||
                    selectedSingleEmployee.roleLabel ||
                    'Assignee'}
                  {selectedSingleEmployee.department
                    ? ` · ${selectedSingleEmployee.department}`
                    : ''}
                  <span className="ml-1.5 text-[11px] text-primary/80">· Click to change</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Tooltip title="Remove assignment">
                <Button
                  type="text"
                  size="small"
                  icon={<X size={14} />}
                  onClick={(e) => {
                    e.stopPropagation();
                    removeSingleAssignee();
                  }}
                  aria-label="Remove assignment"
                />
              </Tooltip>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-surface-elevated border border-border/60 flex items-center justify-center text-muted shrink-0">
                <Search size={15} />
              </div>
              <div>
                <div className="text-sm font-semibold text-main">Nobody yet</div>
                <div className="text-xs text-muted">
                  Click here to search and assign an employee, or leave unassigned
                </div>
              </div>
            </div>
            <ChevronDown size={16} className="text-muted shrink-0" />
          </>
        )}
      </div>

      {/* Searchable Employee Dropdown */}
      <div>
        <Select
          ref={employeeSelectRef}
          showSearch
          allowClear
          size="large"
          className="w-full"
          loading={isLoadingUsers}
          open={employeeDropdownOpen}
          onDropdownVisibleChange={setEmployeeDropdownVisibility}
          searchValue={employeeSearch}
          onSearch={searchEmployees}
          value={singleAssigneeId ?? undefined}
          placeholder="Search employees by name, designation, or department..."
          suffixIcon={<Search size={14} className="text-muted" />}
          getPopupContainer={() => document.body}
          filterOption={(input, option) => {
            const emp = (option as { employee?: SelectableEmployee } | undefined)?.employee;
            return emp ? matchesEmployeeSearch(emp, input) : false;
          }}
          onChange={selectSingleAssignee}
          onClear={clearSingleAssignee}
          options={selectableEmployees.map((emp) => ({
            value: emp.id,
            label: emp.name,
            employee: emp,
          }))}
          optionRender={(option) => {
            const emp = (option.data as { employee: SelectableEmployee }).employee;
            const isMe = emp.id === Number(user?.id);
            const isSelected = isEmployeeSelected(emp.id, singleAssigneeId);
            return (
              <div className="flex items-center justify-between gap-2 py-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    src={emp.avatar}
                    size={28}
                    className="shrink-0 bg-primary/15 text-primary font-bold text-xs">
                    {emp.name.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-main truncate">
                      {emp.name} {isMe && <span className="text-primary font-bold">(me)</span>}
                    </div>
                    <div className="text-[11px] text-muted truncate">
                      {getEmployeeRole(emp, 'Employee')}
                      {emp.department ? ` · ${emp.department}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {emp.isProjectMember && (
                    <Tag color="blue" className="m-0 text-[10px]">
                      Project
                    </Tag>
                  )}
                  {isSelected && <Check size={14} className="text-primary" />}
                </div>
              </div>
            );
          }}
        />
      </div>

      {/* Quick-pick employee list (click directly to assign) */}
      {selectableEmployees.length > 0 && (
        <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
          <div className="text-[11px] font-semibold text-muted uppercase tracking-wider px-0.5">
            Quick select ({selectableEmployees.length})
          </div>
          {selectableEmployees.map((emp) => {
            const { isMe, isSelected } = getQuickEmployeeState(emp, user?.id, singleAssigneeId);
            return (
              <div
                key={emp.id}
                onClick={() => toggleQuickAssignee(emp.id)}
                className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border/60 hover:border-border'
                }`}>
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={emp.avatar} size={30} className="shrink-0">
                    {emp.name.slice(0, 1).toUpperCase()}
                  </Avatar>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-main truncate">
                      {emp.name}{' '}
                      {isMe && <span className="text-xs text-primary font-bold">(me)</span>}
                    </div>
                    <div className="text-xs text-muted truncate">
                      {getEmployeeRole(emp, 'Member')}
                      {emp.department ? ` · ${emp.department}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!emp.isProjectMember && canManageMembers && (
                    <Tag color="blue" className="m-0 text-[10px]">
                      Will be added
                    </Tag>
                  )}
                  {isSelected && <Check size={16} className="text-primary shrink-0" />}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
