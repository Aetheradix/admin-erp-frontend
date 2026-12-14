import { motion } from 'framer-motion';
import { Segmented } from 'antd';
import { User, Users } from 'lucide-react';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';
import { SingleAssigneePicker } from './SingleAssigneePicker';
import { TeamAssigneePicker } from './TeamAssigneePicker';

export function TaskAssignmentStep({ form }: { form: SmartTaskCreateFormModel }) {
  const { assignmentMode, handleAssignmentModeChange, summaryLine } = form;
  return (
    <motion.div
      key="step-assignee"
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.16 }}
      className="space-y-4">
      {/* Mode selector */}
      <Segmented
        block
        size="large"
        value={assignmentMode}
        onChange={(val) => handleAssignmentModeChange(val as 'single' | 'team')}
        options={[
          {
            value: 'single',
            label: (
              <span className="inline-flex items-center gap-2 font-semibold text-xs">
                <User size={14} /> One person
              </span>
            ),
          },
          {
            value: 'team',
            label: (
              <span className="inline-flex items-center gap-2 font-semibold text-xs">
                <Users size={14} /> A team
              </span>
            ),
          },
        ]}
      />

      {assignmentMode === 'single' ? (
        <SingleAssigneePicker form={form} />
      ) : (
        <TeamAssigneePicker form={form} />
      )}
      {/* Summary line */}
      <div className="rounded-xl bg-primary/5 border border-primary/20 px-3.5 py-2.5 text-xs font-medium text-main">
        {summaryLine}
      </div>
    </motion.div>
  );
}
