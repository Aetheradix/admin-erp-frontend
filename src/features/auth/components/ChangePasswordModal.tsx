import { useState, useMemo } from 'react';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Form,
  Input,
  Modal,
  Progress,
  Row,
  Tag,
} from 'antd';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { useAuth } from '../hooks/useAuth';
import { useChangePasswordMutation } from '../api/authApiSlice';
import { recordAuditLog } from '@/services/auditService';
import { Check, X, ShieldAlert, ShieldCheck, KeyRound } from 'lucide-react';

interface ChangePasswordModalProps {
  visible: boolean;
  onHide: () => void;
  requireCurrentPassword?: boolean;
}

export const ChangePasswordModal = ({
  visible,
  onHide,
  requireCurrentPassword = true,
}: ChangePasswordModalProps) => {
  const { user } = useAuth();
  const [changePasswordApi, { isLoading }] = useChangePasswordMutation();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [invalidateSessions, setInvalidateSessions] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const checks = useMemo(() => {
    return {
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasNumber: /[0-9]/.test(newPassword),
      hasSpecial: /[!@#$%^&*(),.?":{}|<>]/.test(newPassword),
      passwordsMatch: newPassword.length > 0 && newPassword === confirmPassword,
      notSameAsCurrent:
        !requireCurrentPassword || !currentPassword || newPassword !== currentPassword,
    };
  }, [newPassword, confirmPassword, currentPassword, requireCurrentPassword]);

  const strengthScore = useMemo(() => {
    let score = 0;
    if (checks.minLength) score += 1;
    if (checks.hasUpper) score += 1;
    if (checks.hasLower) score += 1;
    if (checks.hasNumber) score += 1;
    if (checks.hasSpecial) score += 1;
    return score;
  }, [checks]);

  const strengthLabel = useMemo(() => {
    if (newPassword.length === 0) return { label: 'Empty', color: 'default', stroke: '#CBD5E1' };
    if (strengthScore <= 2) return { label: 'Weak', color: 'error', stroke: '#EF4444' };
    if (strengthScore === 3) return { label: 'Moderate', color: 'warning', stroke: '#F59E0B' };
    if (strengthScore === 4) return { label: 'Good', color: 'processing', stroke: '#3B82F6' };
    return { label: 'Strong & Secure', color: 'success', stroke: '#10B981' };
  }, [strengthScore, newPassword]);

  const isFormValid = useMemo(() => {
    const basicReqs =
      checks.minLength &&
      checks.hasUpper &&
      checks.hasLower &&
      checks.hasNumber &&
      checks.hasSpecial &&
      checks.passwordsMatch &&
      checks.notSameAsCurrent;

    if (requireCurrentPassword) {
      return basicReqs && currentPassword.trim().length > 0;
    }
    return basicReqs;
  }, [checks, requireCurrentPassword, currentPassword]);

  const resetForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage(null);
  };

  const handleClose = () => {
    if (isLoading) return;
    resetForm();
    onHide();
  };

  const handleSubmit = async () => {
    setErrorMessage(null);

    if (requireCurrentPassword && !currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }

    if (!checks.notSameAsCurrent) {
      setErrorMessage('New password cannot be identical to your current password.');
      return;
    }

    if (strengthScore < 4) {
      setErrorMessage('Please create a stronger password meeting all security requirements.');
      return;
    }

    if (!checks.passwordsMatch) {
      setErrorMessage('New password and confirmation password do not match.');
      return;
    }

    try {
      await changePasswordApi({
        currentPassword: requireCurrentPassword ? currentPassword : undefined,
        newPassword,
        logoutOtherSessions: invalidateSessions,
      }).unwrap();

      if (invalidateSessions) {
        localStorage.setItem('aether_last_password_change', String(Date.now()));
      }

      recordAuditLog({
        action: 'Password Changed',
        category: 'security',
        user: user?.username || user?.email || 'Authenticated User',
        userEmail: user?.email || 'user@aetheradix.com',
        target: 'Security Authentication Credentials',
        status: 'Success',
        details: `Password changed successfully. ${
          invalidateSessions
            ? 'Invalidated all other active sessions.'
            : 'Kept other sessions active.'
        }`,
      });

      showToast({
        severity: 'success',
        summary: 'Password Updated',
        detail: invalidateSessions
          ? 'Your password was changed and other active sessions were invalidated.'
          : 'Your password was changed successfully.',
        life: 4000,
      });

      handleClose();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      const msg =
        apiErr?.data?.message ||
        apiErr?.message ||
        'Failed to update password. Please check your current password and try again.';
      setErrorMessage(msg);
      showToast({
        severity: 'error',
        summary: 'Password Change Failed',
        detail: msg,
        life: 5000,
      });
    }
  };

  const requirementItems = [
    { ok: checks.minLength, label: 'At least 8 characters' },
    { ok: checks.hasUpper, label: 'Uppercase letter (A-Z)' },
    { ok: checks.hasLower, label: 'Lowercase letter (a-z)' },
    { ok: checks.hasNumber, label: 'At least 1 number (0-9)' },
    { ok: checks.hasSpecial, label: 'Special symbol (!@#$%^&*)' },
    { ok: checks.passwordsMatch, label: 'Passwords match' },
  ];

  return (
    <Modal
      open={visible}
      onCancel={handleClose}
      width={520}
      centered
      destroyOnHidden
      maskClosable={!isLoading}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
            <KeyRound size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900">Change Account Password</div>
            <div className="text-xs font-normal text-slate-500">
              Choose a strong, unique passphrase for your account.
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={handleClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="primary"
            loading={isLoading}
            disabled={!isFormValid || isLoading}
            icon={<ShieldCheck size={14} />}
            onClick={() => void handleSubmit()}>
            {isLoading ? 'Updating...' : 'Update Password'}
          </Button>
        </div>
      }>
      <Form layout="vertical" onFinish={() => void handleSubmit()} className="mt-4 space-y-4">
        {errorMessage && (
          <Alert type="error" showIcon icon={<ShieldAlert size={16} />} message={errorMessage} />
        )}

        {requireCurrentPassword && (
          <Form.Item label="Current Password" required style={{ marginBottom: 12 }}>
            <Input.Password
              size="large"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </Form.Item>
        )}

        <Form.Item label="New Password" required style={{ marginBottom: 8 }}>
          <Input.Password
            size="large"
            placeholder="Create strong password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </Form.Item>

        {newPassword.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
                Password Strength
              </span>
              <Tag color={strengthLabel.color}>{strengthLabel.label}</Tag>
            </div>
            <Progress
              percent={Math.round((strengthScore / 5) * 100)}
              showInfo={false}
              strokeColor={strengthLabel.stroke}
              size="small"
            />
          </div>
        )}

        <Form.Item label="Confirm New Password" required style={{ marginBottom: 12 }}>
          <Input.Password
            size="large"
            placeholder="Re-type new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </Form.Item>

        <Card size="small" style={{ background: '#F8FAFC', borderRadius: 12 }}>
          <div className="font-bold text-slate-700 text-[11px] uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <ShieldCheck size={14} className="text-blue-600" /> Security Policy Requirements
          </div>
          <Row gutter={[8, 6]}>
            {requirementItems.map((req) => (
              <Col key={req.label} xs={24} sm={12}>
                <div
                  className={`flex items-center gap-1.5 text-xs ${
                    req.ok ? 'text-emerald-600 font-semibold' : 'text-slate-500'
                  }`}>
                  {req.ok ? <Check size={13} /> : <X size={13} />}
                  <span>{req.label}</span>
                </div>
              </Col>
            ))}
          </Row>
        </Card>

        <Card size="small" style={{ background: '#EFF6FF', borderColor: '#BFDBFE', borderRadius: 12 }}>
          <Checkbox
            checked={invalidateSessions}
            onChange={(e) => setInvalidateSessions(e.target.checked)}>
            <div className="text-xs">
              <div className="font-bold text-slate-900">
                Invalidate existing sessions across other devices
              </div>
              <div className="text-slate-600">
                Recommended: Automatically sign out of other active browser tabs and devices.
              </div>
            </div>
          </Checkbox>
        </Card>
      </Form>
    </Modal>
  );
};
