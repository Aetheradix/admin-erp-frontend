import { motion } from 'framer-motion';
import { TaskIdentityFields } from './TaskIdentityFields';
import { TaskPlanningFields } from './TaskPlanningFields';
import { TaskMetadataFields } from './TaskMetadataFields';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';

export function TaskDetailsStep({ form }: { form: SmartTaskCreateFormModel }) {
  return (
    <motion.div
      key="step-details"
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.16 }}
      className="space-y-4">
      <TaskIdentityFields form={form} />
      <TaskPlanningFields form={form} />
      <TaskMetadataFields form={form} />
    </motion.div>
  );
}
