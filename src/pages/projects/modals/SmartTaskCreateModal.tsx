import React from 'react';
import { Modal, Steps, Button, Tooltip } from 'antd';
import { ArrowLeft, ArrowRight, Play } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { IssueTypeBadge } from '@/components/projects/IssueTypeBadge';
import type { SmartTaskCreateModalProps } from '../types';
import { TaskDetailsStep } from '../components/TaskDetailsStep';
import { TaskAssignmentStep } from '../components/TaskAssignmentStep';
import { useSmartTaskCreateForm } from '../hooks/useSmartTaskCreateForm';

export const SmartTaskCreateModal: React.FC<SmartTaskCreateModalProps> = (props) => {
  const form = useSmartTaskCreateForm(props);
  const {
    advanced,
    editTask,
    goToStep2,
    handleSubmit,
    hasAnyAssignee,
    isEditMode,
    isSubmitting,
    onClose,
    projectKey,
    setStep,
    step,
    taskType,
    visible,
  } = form;
  return (
    <Modal
      open={visible}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      destroyOnClose
      title={
        <div className="flex items-center justify-between pr-6">
          <div>
            <div className="text-base font-bold text-main">
              {isEditMode ? `Edit ${editTask?.issueKey || 'task'}` : `New task in ${projectKey}`}
            </div>
            <div className="text-xs text-muted font-normal mt-0.5">
              {advanced ? 'Advanced tools on' : 'Simple mode'} · Nothing is saved until the final
              step
            </div>
          </div>
          <IssueTypeBadge type={taskType} advanced={advanced} />
        </div>
      }>
      {/* Clickable 2-Step Indicator (Spec A3) */}
      <div className="mb-5 pt-2">
        <Steps
          current={step}
          size="small"
          onChange={(nextStep) => {
            if (nextStep === 1) {
              goToStep2();
            } else {
              setStep(0);
            }
          }}
          items={[
            { title: <span className="cursor-pointer font-semibold">1 Task details</span> },
            { title: <span className="cursor-pointer font-semibold">2 Who&apos;s doing it</span> },
          ]}
        />
      </div>

      <div className="max-h-[65vh] overflow-y-auto pr-1">
        <AnimatePresence mode="wait">
          {step === 0 ? <TaskDetailsStep form={form} /> : <TaskAssignmentStep form={form} />}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/60">
        {step === 0 ? (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              type="primary"
              onClick={goToStep2}
              icon={<ArrowRight size={14} />}
              iconPosition="end">
              Next
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => setStep(0)} icon={<ArrowLeft size={14} />}>
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type={isEditMode ? 'primary' : 'default'}
                loading={isSubmitting}
                onClick={() => handleSubmit(false)}>
                {isEditMode ? 'Save changes' : 'Create task'}
              </Button>
              {!isEditMode && (
                <Tooltip
                  title={
                    hasAnyAssignee
                      ? 'Create task with status In Progress and open it'
                      : 'Assign at least one person to start immediately'
                  }>
                  <Button
                    type="primary"
                    icon={<Play size={13} />}
                    loading={isSubmitting}
                    disabled={!hasAnyAssignee}
                    onClick={() => handleSubmit(true)}>
                    Create and start
                  </Button>
                </Tooltip>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
