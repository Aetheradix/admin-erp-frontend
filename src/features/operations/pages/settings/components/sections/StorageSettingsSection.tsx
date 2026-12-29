import React, { useState } from 'react';
import {
  Cloud,
  HardDrive,
  CheckCircle2,
  Loader2,
  Save,
  PlugZap,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/shared/components/ui/primitives/Button';
import { InputSwitch } from '@/shared/components/ui/primitives/Switch';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import { useAuth } from '@/features/auth';
import { SettingSection, SettingItem } from '../SettingUI';
import {
  useGetStorageSettingsQuery,
  useUpdateStorageSettingsMutation,
  useTestStorageConnectionMutation,
  type StorageSettingsAdmin,
  type PaidBucketProvider,
  type StorageConnectionTestResult,
} from '../../../../api/settingsSlice';

function formatBytesToGb(bytesStr?: string): string {
  const num = Number(bytesStr || 0);
  if (!num) return '0 MB';
  const gb = num / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export const StorageSettingsSection: React.FC = () => {
  const { user, roles, isSuperadmin, hasPermission } = useAuth();
  const roleLower = String(user?.role || '').toLowerCase();
  const hasAdminRole =
    isSuperadmin ||
    roleLower.includes('admin') ||
    roleLower.includes('superadmin') ||
    roleLower === 'director' ||
    roles.some((r) => {
      const name = r.toLowerCase();
      return name.includes('admin') || name.includes('superadmin') || name === 'director';
    });
  const canManage =
    hasAdminRole ||
    hasPermission('settings:manage') ||
    Boolean(user?.permissions?.includes?.('settings:manage'));

  const {
    data: serverSettings,
    isLoading,
    isError,
    error,
  } = useGetStorageSettingsQuery(undefined, {
    skip: !canManage,
  });
  const [updateSettings, { isLoading: isSaving }] = useUpdateStorageSettingsMutation();
  const [testConnection, { isLoading: isTesting }] = useTestStorageConnectionMutation();

  const [form, setForm] = useState<StorageSettingsAdmin | null>(() => serverSettings ?? null);
  const [syncedServer, setSyncedServer] = useState<StorageSettingsAdmin | undefined>(serverSettings);
  const [testResult, setTestResult] = useState<StorageConnectionTestResult | null>(null);

  if (serverSettings && serverSettings !== syncedServer) {
    setSyncedServer(serverSettings);
    setForm(serverSettings);
  }

  if (!canManage) {
    return null;
  }

  const inputClass =
    'w-full h-9 px-3 text-xs rounded-md bg-surface-subtle border border-border-strong text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary font-mono';

  const handleSave = async () => {
    if (!form) return;
    try {
      const updated = await updateSettings(form).unwrap();
      setForm(updated);
      showToast({
        severity: 'success',
        summary: 'Storage Settings Saved',
        detail: `Default upload mode set to ${
          updated.mode === 'free'
            ? 'Free (Google Drive)'
            : `Paid (${updated.paidProvider.toUpperCase()})`
        }.`,
      });
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string }; message?: string })?.data?.message ||
        'Failed to save storage settings.';
      showToast({ severity: 'error', summary: 'Save Failed', detail: msg });
    }
  };

  const handleTest = async (target: 'gdrive' | 's3' | 'cloudinary' | 'sftp' | 'local') => {
    try {
      // Save any pending edits before testing so credentials match UI
      if (form) {
        await updateSettings(form).unwrap();
      }
      const res = await testConnection({ target }).unwrap();
      setTestResult(res);
      showToast({
        severity: 'success',
        summary: 'Connection Verified',
        detail: `${res.provider.toUpperCase()} is connected and ready for PDF & image uploads.`,
      });
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string }; message?: string })?.data?.message ||
        'Connection test failed. Please check credentials.';
      setTestResult(null);
      showToast({ severity: 'error', summary: 'Connection Failed', detail: msg });
    }
  };

  if (isError) {
    const errMsg =
      (error as { data?: { message?: string }; message?: string })?.data?.message ||
      'Unable to load storage configuration. Ensure the backend is updated and your account has settings:manage permission.';
    return (
      <SettingSection title="Cloud Storage & Bucket Settings (PDF & Images)">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-700 flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{errMsg}</span>
        </div>
      </SettingSection>
    );
  }

  if (isLoading || !form) {
    return (
      <SettingSection title="Cloud Storage & Bucket Settings (PDF & Images)">
        <div className="flex items-center gap-2 py-6 text-xs text-muted">
          <Loader2 size={16} className="animate-spin" />
          <span>Loading storage configuration...</span>
        </div>
      </SettingSection>
    );
  }

  return (
    <SettingSection title="Cloud Storage & Bucket Settings (PDF & Images)">
      <div className="flex flex-col gap-6">
        <SettingItem
          icon={Cloud}
          label="Default Upload Tier"
          description="Route PDFs & images to Paid Bucket storage or Free Google Drive storage."
          control={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, mode: 'paid' })}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border ${
                  form.mode === 'paid'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-subtle text-muted border-border-subtle'
                }`}>
                <HardDrive size={13} />
                Paid Bucket
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, mode: 'free' })}
                className={`px-3 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all border ${
                  form.mode === 'free'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-surface-subtle text-muted border-border-subtle'
                }`}>
                <Cloud size={13} />
                Free · Google Drive
              </button>
            </div>
          }
        />

        <SettingItem
          icon={ShieldCheck}
          label="Allow Users to Choose Free vs Paid per Upload"
          description="Show a Paid Bucket / Free Google Drive selector on invoice, expense, chat & media forms."
          control={
            <InputSwitch
              checked={form.allowUserModeChoice}
              onChange={(e) => setForm({ ...form, allowUserModeChoice: Boolean(e.value) })}
            />
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          {/* Paid Bucket Configuration */}
          <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive size={16} className="text-primary" />
                <h4 className="text-sm font-bold text-foreground m-0">Paid Bucket Service</h4>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  form.isPaidBucketConfigured
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : 'bg-amber-500/15 text-amber-600'
                }`}>
                {form.isPaidBucketConfigured ? 'Configured' : 'Needs Setup'}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                Bucket Provider
              </label>
              <select
                value={form.paidProvider}
                onChange={(e) =>
                  setForm({ ...form, paidProvider: e.target.value as PaidBucketProvider })
                }
                className={inputClass}>
                <option value="s3">AWS S3 / Cloudflare R2 / Spaces / Backblaze B2</option>
                <option value="cloudinary">Cloudinary Media Bucket</option>
                <option value="sftp">Hostinger SFTP Storage</option>
                <option value="local">Local Server Disk (Fallback)</option>
              </select>
            </div>

            {form.paidProvider === 's3' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] text-muted mb-1">
                    S3 / R2 Endpoint URL (optional for AWS S3)
                  </label>
                  <input
                    className={inputClass}
                    placeholder="https://<accountid>.r2.cloudflarestorage.com"
                    value={form.s3.endpoint}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, endpoint: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Bucket Name</label>
                  <input
                    className={inputClass}
                    placeholder="erp-assets"
                    value={form.s3.bucket}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, bucket: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Region</label>
                  <input
                    className={inputClass}
                    placeholder="auto or us-east-1"
                    value={form.s3.region}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, region: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Access Key ID</label>
                  <input
                    className={inputClass}
                    value={form.s3.accessKeyId}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, accessKeyId: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Secret Access Key</label>
                  <input
                    type="password"
                    className={inputClass}
                    value={form.s3.secretAccessKey}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, secretAccessKey: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">
                    Public CDN URL (optional)
                  </label>
                  <input
                    className={inputClass}
                    placeholder="https://cdn.yourdomain.com"
                    value={form.s3.publicBaseUrl}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, publicBaseUrl: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Key Prefix</label>
                  <input
                    className={inputClass}
                    placeholder="erp-uploads"
                    value={form.s3.prefix}
                    onChange={(e) =>
                      setForm({ ...form, s3: { ...form.s3, prefix: e.target.value } })
                    }
                  />
                </div>
              </div>
            )}

            {form.paidProvider === 'cloudinary' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-muted mb-1">Cloud Name</label>
                  <input
                    className={inputClass}
                    value={form.cloudinary.cloudName}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cloudinary: { ...form.cloudinary, cloudName: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">API Key</label>
                  <input
                    className={inputClass}
                    value={form.cloudinary.apiKey}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cloudinary: { ...form.cloudinary, apiKey: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">API Secret</label>
                  <input
                    type="password"
                    className={inputClass}
                    value={form.cloudinary.apiSecret}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cloudinary: { ...form.cloudinary, apiSecret: e.target.value },
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Folder</label>
                  <input
                    className={inputClass}
                    value={form.cloudinary.folder}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        cloudinary: { ...form.cloudinary, folder: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
            )}

            {form.paidProvider === 'sftp' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-muted mb-1">SFTP Host</label>
                  <input
                    className={inputClass}
                    value={form.sftp.host}
                    onChange={(e) =>
                      setForm({ ...form, sftp: { ...form.sftp, host: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Username</label>
                  <input
                    className={inputClass}
                    value={form.sftp.username}
                    onChange={(e) =>
                      setForm({ ...form, sftp: { ...form.sftp, username: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Password</label>
                  <input
                    type="password"
                    className={inputClass}
                    value={form.sftp.password}
                    onChange={(e) =>
                      setForm({ ...form, sftp: { ...form.sftp, password: e.target.value } })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">Remote Root</label>
                  <input
                    className={inputClass}
                    value={form.sftp.remoteRoot}
                    onChange={(e) =>
                      setForm({ ...form, sftp: { ...form.sftp, remoteRoot: e.target.value } })
                    }
                  />
                </div>
              </div>
            )}

            <div className="pt-1 flex justify-end">
              <Button
                type="button"
                variant="secondary"
                disabled={isTesting}
                onClick={() => handleTest(form.paidProvider)}
                className="h-8 px-3 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <PlugZap size={13} />
                Test Paid Bucket
              </Button>
            </div>
          </div>

          {/* Free Google Drive Configuration */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud size={16} className="text-emerald-600" />
                <h4 className="text-sm font-bold text-foreground m-0">
                  Free Storage · Google Drive
                </h4>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  form.isGoogleDriveConfigured
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : 'bg-slate-500/15 text-muted'
                }`}>
                {form.isGoogleDriveConfigured ? 'Configured (Recommended)' : 'Optional Free Tier'}
              </span>
            </div>
            <p className="text-[11px] text-muted m-0">
              Assets uploaded to Google Drive are persisted outside Hostinger web deployments and
              served via <code className="font-mono">/api/uploads/gdrive/...</code>, so they are
              unaffected by Hostinger versioning.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">Auth Mode</label>
                <select
                  value={form.gdrive.authType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gdrive: {
                        ...form.gdrive,
                        authType: e.target.value as 'oauth2' | 'service_account',
                      },
                    })
                  }
                  className={inputClass}>
                  <option value="oauth2">OAuth2 Refresh Token (15 GB Personal Drive)</option>
                  <option value="service_account">Service Account JWT (Shared Drive)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">
                  Target Folder ID
                </label>
                <input
                  className={inputClass}
                  placeholder="Google Drive Folder ID (optional)"
                  value={form.gdrive.folderId}
                  onChange={(e) =>
                    setForm({ ...form, gdrive: { ...form.gdrive, folderId: e.target.value } })
                  }
                />
              </div>

              {form.gdrive.authType === 'oauth2' ? (
                <>
                  <div>
                    <label className="block text-[11px] text-muted mb-1">Client ID</label>
                    <input
                      className={inputClass}
                      value={form.gdrive.clientId}
                      onChange={(e) =>
                        setForm({ ...form, gdrive: { ...form.gdrive, clientId: e.target.value } })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted mb-1">Client Secret</label>
                    <input
                      type="password"
                      className={inputClass}
                      value={form.gdrive.clientSecret}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gdrive: { ...form.gdrive, clientSecret: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-muted mb-1">Refresh Token</label>
                    <input
                      type="password"
                      className={inputClass}
                      value={form.gdrive.refreshToken}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gdrive: { ...form.gdrive, refreshToken: e.target.value },
                        })
                      }
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-muted mb-1">
                      Service Account Email
                    </label>
                    <input
                      className={inputClass}
                      placeholder="erp-storage@project.iam.gserviceaccount.com"
                      value={form.gdrive.serviceAccountEmail}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gdrive: { ...form.gdrive, serviceAccountEmail: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-muted mb-1">Private Key (PEM)</label>
                    <textarea
                      rows={2}
                      className={`${inputClass} h-auto py-1.5`}
                      placeholder="-----BEGIN PRIVATE KEY-----..."
                      value={form.gdrive.privateKey}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gdrive: { ...form.gdrive, privateKey: e.target.value },
                        })
                      }
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.gdrive.makePublic}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gdrive: { ...form.gdrive, makePublic: e.target.checked },
                    })
                  }
                />
                <span>Allow direct Google Drive share link</span>
              </label>

              <Button
                type="button"
                variant="secondary"
                disabled={isTesting}
                onClick={() => handleTest('gdrive')}
                className="h-8 px-3 text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <PlugZap size={13} />
                Test Google Drive
              </Button>
            </div>
          </div>
        </div>

        {testResult && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-700">
              <CheckCircle2 size={15} />
              <span>
                Connected to {testResult.provider.toUpperCase()}
                {testResult.user?.emailAddress ? ` (${testResult.user.emailAddress})` : ''}
                {testResult.bucket ? ` — Bucket: ${testResult.bucket}` : ''}
              </span>
            </div>
            {testResult.storageQuota?.limit && (
              <span className="text-emerald-700 font-mono">
                Drive Quota: {formatBytesToGb(testResult.storageQuota.usage)} /{' '}
                {formatBytesToGb(testResult.storageQuota.limit)}
              </span>
            )}
          </div>
        )}

        {!form.isGoogleDriveConfigured && form.mode === 'free' && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-700 flex items-center gap-2">
            <AlertCircle size={15} />
            <span>
              Free mode is selected, but Google Drive credentials are not yet configured — uploads
              will safely fall back until Drive credentials are saved.
            </span>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            variant="primary"
            disabled={isSaving}
            onClick={handleSave}
            className="h-9 px-5 rounded-md! font-bold text-xs flex items-center gap-2 cursor-pointer">
            {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save Storage Configuration
          </Button>
        </div>
      </div>
    </SettingSection>
  );
};

