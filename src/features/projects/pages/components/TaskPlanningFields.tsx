import { DatePicker, InputNumber, Select } from 'antd';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';

export function TaskPlanningFields({ form }: { form: SmartTaskCreateFormModel }) {
  const {
    advanced,
    dateRolledNote,
    dueDate,
    estimateHours,
    handleDueDateChange,
    handleEstimateHoursChange,
    handlePriorityChange,
    handleSprintChange,
    handleStartDateChange,
    handleStatusChange,
    handleStoryPointsChange,
    priority,
    priorityOptions,
    sprintId,
    sprintOptions,
    startDate,
    status,
    statusOptions,
    storyPoints,
  } = form;
  return (
    <>
      {/* Priority + Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-main mb-1">Priority</label>
          <Select
            className="w-full"
            value={priority}
            onChange={handlePriorityChange}
            options={priorityOptions}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-main mb-1">Status</label>
          <Select
            className="w-full"
            value={status}
            onChange={handleStatusChange}
            options={statusOptions}
          />
        </div>
      </div>

      {/* Dates */}
      {advanced ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-main mb-1">Start date</label>
            <DatePicker
              className="w-full"
              format="DD-MM-YYYY"
              value={startDate}
              onChange={handleStartDateChange}
              placeholder="Leave empty for unscheduled"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-main mb-1">End date</label>
            <DatePicker
              className="w-full"
              format="DD-MM-YYYY"
              value={dueDate}
              onChange={handleDueDateChange}
              placeholder="Leave empty for unscheduled"
            />
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-xs font-semibold text-main mb-1">
            Due date{' '}
            <span className="text-[11px] font-normal text-muted">
              (leave empty for unscheduled)
            </span>
          </label>
          <DatePicker
            className="w-full"
            format="DD-MM-YYYY"
            value={dueDate}
            onChange={handleDueDateChange}
            placeholder="Pick a due date"
          />
        </div>
      )}
      {dateRolledNote && (
        <div className="text-[11px] text-amber-600">
          Weekend dates roll forward to the next working day (Monday).
        </div>
      )}

      {/* Advanced-only fields */}
      {advanced && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-main mb-1">Estimate (hours)</label>
            <InputNumber
              className="w-full"
              min={0}
              step={0.5}
              value={estimateHours}
              onChange={handleEstimateHoursChange}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-main mb-1">Story points</label>
            <InputNumber
              className="w-full"
              min={0}
              max={100}
              value={storyPoints}
              onChange={handleStoryPointsChange}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-main mb-1">Sprint</label>
            <Select
              className="w-full"
              allowClear
              placeholder="Backlog"
              value={sprintId}
              onChange={handleSprintChange}
              options={sprintOptions}
            />
          </div>
        </div>
      )}
    </>
  );
}
