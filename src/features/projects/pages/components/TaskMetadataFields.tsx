import { Checkbox, Input } from 'antd';

const { TextArea } = Input;
import { ShieldCheck } from 'lucide-react';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';

export function TaskMetadataFields({ form }: { form: SmartTaskCreateFormModel }) {
  const {
    advanced,
    description,
    handleBillableChange,
    handleDescriptionChange,
    handleNeedsApprovalChange,
    isBillable,
    needsApproval,
  } = form;
  return (
    <>
      {/* Checkboxes */}
      <div className="flex flex-wrap items-center gap-6 pt-1">
        <Checkbox
          checked={needsApproval}
          onChange={(e) => handleNeedsApprovalChange(e.target.checked)}>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-main">
            <ShieldCheck size={14} className="text-amber-500" />
            Needs approval before Done
          </span>
        </Checkbox>

        {advanced && (
          <Checkbox checked={isBillable} onChange={(e) => handleBillableChange(e.target.checked)}>
            <span className="text-xs font-medium text-main">Billable time</span>
          </Checkbox>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-main mb-1">
          Notes / Description (optional)
        </label>
        <TextArea
          rows={2}
          placeholder="Add context, links, or acceptance criteria..."
          value={description}
          onChange={(e) => handleDescriptionChange(e.target.value)}
        />
      </div>
    </>
  );
}
