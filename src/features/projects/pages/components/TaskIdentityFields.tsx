import { Input, Select } from 'antd';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';

export function TaskIdentityFields({ form }: { form: SmartTaskCreateFormModel }) {
  const {
    advanced,
    goToStep2,
    handleMilestoneChange,
    handleParentTaskChange,
    handleTaskTypeChange,
    handleTitleChange,
    hasChildren,
    isEditMode,
    milestoneId,
    milestoneOptions,
    parentTaskId,
    parentTaskOptions,
    taskType,
    title,
    typeOptions,
    validParentTasks,
  } = form;
  return (
    <>
      {/* Title */}
      <div>
        <label className="block text-xs font-semibold text-main mb-1">
          Title <span className="text-rose-500">*</span>
        </label>
        <Input
          autoFocus
          size="large"
          placeholder="What needs doing?"
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          onPressEnter={goToStep2}
        />
      </div>

      {/* Type + Step/Milestone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-main mb-1">
            Type
            {hasChildren && (
              <span className="ml-1.5 text-[11px] font-normal text-muted">
                (locked — has children)
              </span>
            )}
          </label>
          <Select
            className="w-full"
            value={taskType}
            disabled={hasChildren}
            onChange={handleTaskTypeChange}
            options={typeOptions}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-main mb-1">
            {advanced ? 'Milestone' : 'Step'}
          </label>
          <Select
            className="w-full"
            allowClear
            placeholder={advanced ? 'No milestone' : 'No step'}
            value={milestoneId}
            onChange={handleMilestoneChange}
            options={milestoneOptions}
          />
        </div>
      </div>

      {/* Parent (Put it inside) - Advanced or prefilled */}
      {(advanced || Boolean(parentTaskId)) && (
        <div>
          <label className="block text-xs font-semibold text-main mb-1">
            Put it inside (optional)
            {isEditMode && (
              <span className="ml-1.5 text-[11px] font-normal text-muted">
                (cannot be changed after creation)
              </span>
            )}
          </label>
          <Select
            className="w-full"
            allowClear
            showSearch
            optionFilterProp="label"
            disabled={isEditMode || validParentTasks.length === 0}
            placeholder={
              validParentTasks.length === 0
                ? 'No valid parent items available for this type'
                : 'None'
            }
            value={parentTaskId}
            onChange={handleParentTaskChange}
            options={parentTaskOptions}
          />
        </div>
      )}
    </>
  );
}
