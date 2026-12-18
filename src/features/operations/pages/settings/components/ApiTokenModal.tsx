import { useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, Modal, Row, Space, Tag } from 'antd';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  addApiToken,
  removeApiToken,
  selectSettings,
  type ApiToken,
} from '@/app/store/slices/settingsSlice';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { showConfirm } from '@/shared/components/ui/composed/ConfirmDialog.utils';
import { Key, Copy, Trash2, Plus, Check, ShieldCheck, Eye, EyeOff } from 'lucide-react';

interface ApiTokenModalProps {
  visible: boolean;
  onHide: () => void;
}

export function ApiTokenModal({ visible, onHide }: ApiTokenModalProps) {
  const dispatch = useAppDispatch();
  const { apiTokens } = useAppSelector(selectSettings);

  const [tokenName, setTokenName] = useState('');
  const [newTokenRaw, setNewTokenRaw] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showCreatedToken, setShowCreatedToken] = useState(true);

  const handleCreateToken = () => {
    if (!tokenName.trim()) {
      showToast({
        severity: 'warn',
        summary: 'Input Required',
        detail: 'Please provide a name for the API token.',
      });
      return;
    }

    const rawSecret =
      'aeth_live_' +
      Array.from(crypto.getRandomValues(new Uint8Array(20)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

    const tokenObj: ApiToken = {
      id: 'tok_' + Date.now(),
      name: tokenName.trim(),
      keyPreview: rawSecret.slice(-8),
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };

    dispatch(addApiToken(tokenObj));
    setNewTokenRaw(rawSecret);
    setShowCreatedToken(true);
    setTokenName('');
    showToast({
      severity: 'success',
      summary: 'Token Generated',
      detail: `API Token "${tokenObj.name}" created successfully.`,
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast({
      severity: 'info',
      summary: 'Copied',
      detail: 'Secret API token copied to clipboard.',
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRevoke = (id: string, name: string) => {
    showConfirm({
      header: 'Revoke API Token',
      message: `Are you sure you want to revoke "${name}"? Any external services using this token will instantly lose access.`,
      accept: () => {
        dispatch(removeApiToken(id));
        showToast({
          severity: 'error',
          summary: 'Token Revoked',
          detail: `API Token "${name}" has been permanently revoked.`,
        });
      },
    });
  };

  return (
    <Modal
      open={visible}
      onCancel={() => {
        setNewTokenRaw(null);
        onHide();
      }}
      footer={null}
      width={680}
      centered
      destroyOnHidden
      title={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Key size={19} />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900">
              Integration API Access Tokens
            </div>
            <div className="text-xs font-normal text-slate-500">
              Manage personal access tokens for external automated integrations and webhooks.
            </div>
          </div>
        </div>
      }>
      <div className="space-y-5 pt-2">
        {newTokenRaw && (
          <Alert
            type="success"
            showIcon
            icon={<ShieldCheck size={18} />}
            message={
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm">Save Your New API Token</span>
                <Button
                  size="small"
                  type="link"
                  icon={showCreatedToken ? <EyeOff size={14} /> : <Eye size={14} />}
                  onClick={() => setShowCreatedToken(!showCreatedToken)}>
                  {showCreatedToken ? 'Hide Secret' : 'Show Secret'}
                </Button>
              </div>
            }
            description={
              <div className="space-y-2">
                <p className="text-xs m-0">
                  Make sure to copy your personal access token now. You won&apos;t be able to see
                  it again.
                </p>
                <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-lg border border-emerald-200 font-mono text-xs">
                  <span className="flex-1 truncate font-bold">
                    {showCreatedToken ? newTokenRaw : '•'.repeat(40)}
                  </span>
                  <Button
                    size="small"
                    type="primary"
                    icon={copied ? <Check size={13} /> : <Copy size={13} />}
                    onClick={() => handleCopy(newTokenRaw)}>
                    {copied ? 'Copied' : 'Copy Token'}
                  </Button>
                </div>
              </div>
            }
          />
        )}

        <Card size="small" style={{ background: '#F8FAFC', borderRadius: 12 }}>
          <Form layout="vertical" onFinish={handleCreateToken}>
            <Row gutter={[12, 8]} align="bottom">
              <Col xs={24} sm={16}>
                <Form.Item
                  label="New Token Description / Name"
                  required
                  style={{ marginBottom: 0 }}>
                  <Input
                    id="token-name"
                    placeholder="e.g., Zapier Webhook, CI/CD Deployment Bot"
                    value={tokenName}
                    onChange={(e) => setTokenName(e.target.value)}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} sm={8}>
                <Button type="primary" htmlType="submit" block icon={<Plus size={15} />}>
                  Generate Token
                </Button>
              </Col>
            </Row>
          </Form>
        </Card>

        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Tokens ({apiTokens.length})
          </div>

          {apiTokens.length === 0 ? (
            <Card size="small" style={{ borderStyle: 'dashed', textAlign: 'center' }}>
              <div className="py-5 flex flex-col items-center gap-1.5">
                <Key size={28} className="text-slate-300" />
                <div className="text-sm font-semibold text-slate-800">No API Tokens Created</div>
                <div className="text-xs text-slate-500">
                  Generate an API key above to connect external integrations securely.
                </div>
              </div>
            </Card>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {apiTokens.map((token) => (
                <Card key={token.id} size="small" style={{ borderRadius: 10 }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Space size={12}>
                      <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-blue-600 shrink-0">
                        <Key size={16} />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{token.name}</div>
                        <Space size={8} className="text-xs text-slate-500">
                          <Tag className="font-mono" style={{ marginInlineEnd: 0 }}>
                            ••••••••{token.keyPreview}
                          </Tag>
                          <span>Created {token.createdAt}</span>
                        </Space>
                      </div>
                    </Space>

                    <Button
                      danger
                      type="text"
                      size="small"
                      icon={<Trash2 size={14} />}
                      onClick={() => handleRevoke(token.id, token.name)}>
                      Revoke
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
