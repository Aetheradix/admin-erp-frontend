import { Input, Modal } from 'antd';
import type { ProjectTask } from '@/types/project';

interface BlockedReasonModalProps {
  blockingTarget: { task: ProjectTask; status: string } | null;
  reason: string;
  onReasonChange: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export function BlockedReasonModal({
  blockingTarget,
  reason,
  onReasonChange,
  onCancel,
  onConfirm,
}: BlockedReasonModalProps) {
  return (
    <Modal
      title="Blocked Reason Required"
      open={Boolean(blockingTarget)}
      onCancel={onCancel}
      onOk={onConfirm}
      okText="Confirm Blocked"
      okButtonProps={{ danger: true }}
    >
      <p className="text-xs text-muted mb-2">
        Explain what is blocking <strong>{blockingTarget?.task.title}</strong>:
      </p>
      <Input.TextArea
        rows={3}
        value={reason}
        onChange={(e) => onReasonChange(e.target.value)}
        placeholder="e.g. Waiting for API credentials from client..."
      />
    </Modal>
  );
}
