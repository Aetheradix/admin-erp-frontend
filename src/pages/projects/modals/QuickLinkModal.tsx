import { useEffect, useMemo } from 'react';
import { Modal, Form, Input, AutoComplete, Radio, Button, message } from 'antd';
import { Link2, Sparkles } from 'lucide-react';
import {
  useCreateProjectQuickLinkMutation,
  useUpdateProjectQuickLinkMutation,
  type BackendProjectQuickLink,
} from '@/store/api/projectApiSlice';
import { QuickLinkAvatar } from '@/components/projects/QuickLinkAvatar';
import {
  DEFAULT_QUICK_LINK_CATEGORIES,
  QUICK_LINK_ICON_MAP,
  deriveFaviconUrlFromUrl,
  formatShortQuickLinkUrl,
  normalizeQuickLinkUrl,
} from '@/utils/quickLinks';

interface QuickLinkModalProps {
  open: boolean;
  projectId: number;
  editLink?: BackendProjectQuickLink | null;
  existingLinks?: BackendProjectQuickLink[];
  onClose: () => void;
  onSuccess?: (saved: BackendProjectQuickLink) => void;
}

interface QuickLinkFormValues {
  name: string;
  url: string;
  category: string;
  description?: string;
  iconMode: 'auto' | 'custom';
  custom_icon?: string;
}

export function QuickLinkModal({
  open,
  projectId,
  editLink,
  existingLinks = [],
  onClose,
  onSuccess,
}: QuickLinkModalProps) {
  const [form] = Form.useForm<QuickLinkFormValues>();

  const watchedUrl = Form.useWatch('url', form);
  const watchedName = Form.useWatch('name', form);
  const watchedIconMode = Form.useWatch('iconMode', form);
  const watchedCustomIcon = Form.useWatch('custom_icon', form);
  const iconMode: 'auto' | 'custom' = watchedIconMode || 'auto';

  const [createQuickLink, { isLoading: creating }] = useCreateProjectQuickLinkMutation();
  const [updateQuickLink, { isLoading: updating }] = useUpdateProjectQuickLinkMutation();
  const saving = creating || updating;

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>(DEFAULT_QUICK_LINK_CATEGORIES);
    existingLinks.forEach((l) => {
      if (l.category && l.category.trim()) merged.add(l.category.trim());
    });
    return Array.from(merged).map((cat) => ({ value: cat, label: cat }));
  }, [existingLinks]);

  useEffect(() => {
    if (!open) return;
    if (editLink) {
      const mode: 'auto' | 'custom' = editLink.custom_icon ? 'custom' : 'auto';
      form.setFieldsValue({
        name: editLink.name,
        url: editLink.url,
        category: editLink.category || 'Other',
        description: editLink.description || '',
        iconMode: mode,
        custom_icon: editLink.custom_icon || 'globe',
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        category: 'Design',
        iconMode: 'auto',
        custom_icon: 'globe',
      });
    }
  }, [open, editLink, form]);

  const validateUrlField = (_: unknown, value?: string) => {
    const raw = String(value || '').trim();
    if (!raw) return Promise.reject(new Error('URL is required'));

    let parsed: URL;
    try {
      parsed = new URL(raw);
    } catch {
      return Promise.reject(new Error('Enter a valid URL starting with http:// or https://'));
    }

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return Promise.reject(new Error('Only http:// and https:// links are allowed'));
    }

    if (parsed.username || parsed.password) {
      return Promise.reject(new Error('URL must not include credentials'));
    }

    const host = parsed.hostname.toLowerCase();
    if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
      return Promise.reject(new Error('Enter a valid domain name (e.g. https://figma.com/file/...)'));
    }

    const normalized = normalizeQuickLinkUrl(raw);
    if (normalized) {
      const duplicate = existingLinks.find(
        (l) =>
          l.id !== editLink?.id &&
          (l.normalized_url || normalizeQuickLinkUrl(l.url)) === normalized
      );
      if (duplicate) {
        return Promise.reject(
          new Error(`This URL is already added under "${duplicate.name}"`)
        );
      }
    }

    return Promise.resolve();
  };

  const handleSubmit = async (values: QuickLinkFormValues) => {
    const trimmedUrl = values.url.trim();
    const derivedFavicon = deriveFaviconUrlFromUrl(trimmedUrl);
    const payload = {
      name: values.name.trim(),
      url: trimmedUrl,
      category: (values.category || 'Other').trim(),
      description: values.description?.trim() || null,
      favicon_url: iconMode === 'auto' ? derivedFavicon : null,
      custom_icon: iconMode === 'custom' ? values.custom_icon || 'globe' : null,
    };

    try {
      let saved: BackendProjectQuickLink;
      if (editLink) {
        saved = await updateQuickLink({
          projectId,
          linkId: editLink.id,
          data: payload,
        }).unwrap();
        message.success('Quick link updated');
      } else {
        saved = await createQuickLink({
          projectId,
          data: payload,
        }).unwrap();
        message.success('Quick link added');
      }
      onSuccess?.(saved);
      onClose();
    } catch (err: unknown) {
      const errMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to save quick link';
      message.error(errMsg);
    }
  };

  const previewUrl = normalizeQuickLinkUrl(watchedUrl) || '';
  const { display: previewDisplayUrl } = formatShortQuickLinkUrl(watchedUrl);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      width={540}
      title={
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Link2 size={15} />
          </div>
          <span className="font-black text-base text-foreground">
            {editLink ? 'Edit Quick Link' : 'Add Quick Link'}
          </span>
        </div>
      }>
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        className="mt-4"
        requiredMark="optional">
        {/* Live Preview Strip */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle border border-border-subtle mb-4">
          <QuickLinkAvatar
            name={watchedName || 'Resource'}
            url={previewUrl}
            faviconUrl={iconMode === 'auto' ? deriveFaviconUrlFromUrl(previewUrl) : null}
            customIcon={iconMode === 'custom' ? watchedCustomIcon || 'globe' : null}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-foreground truncate">
              {watchedName?.trim() || 'Resource Preview'}
            </div>
            <div className="text-[11px] text-muted truncate">
              {previewDisplayUrl || 'https://example.com/resource'}
            </div>
          </div>
          <span className="text-[10px] font-semibold text-muted flex items-center gap-1 shrink-0">
            <Sparkles size={11} className="text-primary" /> Live Preview
          </span>
        </div>

        <Form.Item
          name="name"
          label={<span className="font-semibold text-xs">Link Name *</span>}
          rules={[
            { required: true, whitespace: true, message: 'Link name is required' },
            { max: 120, message: 'Link name must be 120 characters or less' },
          ]}>
          <Input
            placeholder="e.g. Design System, GitHub Repo, Sprint Board"
            className="rounded-xl"
            maxLength={120}
          />
        </Form.Item>

        <Form.Item
          name="url"
          label={<span className="font-semibold text-xs">Website URL *</span>}
          rules={[{ validator: validateUrlField }]}>
          <Input
            placeholder="https://..."
            className="rounded-xl"
            maxLength={1000}
          />
        </Form.Item>

        <Form.Item
          name="category"
          label={<span className="font-semibold text-xs">Category *</span>}
          rules={[
            { required: true, whitespace: true, message: 'Category is required' },
            { max: 60, message: 'Category must be 60 characters or less' },
          ]}>
          <AutoComplete
            options={categoryOptions}
            filterOption={(inputValue, option) =>
              String(option?.value || '')
                .toLowerCase()
                .includes(inputValue.toLowerCase())
            }
            placeholder="Select or type a category (e.g. Design, Development)">
            <Input className="rounded-xl" maxLength={60} />
          </AutoComplete>
        </Form.Item>

        <Form.Item
          name="description"
          label={<span className="font-semibold text-xs">Description (optional)</span>}
          rules={[{ max: 500, message: 'Description must be 500 characters or less' }]}>
          <Input.TextArea
            rows={2}
            placeholder="Briefly explain what this resource is used for..."
            className="rounded-xl"
            maxLength={500}
            showCount
          />
        </Form.Item>

        <div className="space-y-3 mb-5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-xs text-foreground">Icon</span>
            <Form.Item name="iconMode" noStyle>
              <Radio.Group
                size="small"
                optionType="button"
                options={[
                  { label: 'Auto Website Favicon', value: 'auto' },
                  { label: 'Custom Icon', value: 'custom' },
                ]}
              />
            </Form.Item>
          </div>

          {iconMode === 'custom' && (
            <Form.Item name="custom_icon" noStyle>
              <div className="grid grid-cols-6 sm:grid-cols-7 gap-2 p-2.5 rounded-xl bg-surface-subtle border border-border-subtle">
                {Object.entries(QUICK_LINK_ICON_MAP).map(([key, item]) => {
                  const IconComp = item.icon;
                  const selected = (watchedCustomIcon || 'globe') === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      title={item.label}
                      onClick={() => form.setFieldValue('custom_icon', key)}
                      className={`h-9 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                        selected
                          ? 'bg-primary text-white border-primary shadow-xs'
                          : 'bg-card text-muted border-border-subtle hover:border-primary/50 hover:text-foreground'
                      }`}>
                      <IconComp size={15} />
                    </button>
                  );
                })}
              </div>
            </Form.Item>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
          <Button onClick={onClose} className="rounded-xl font-semibold">
            Cancel
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={saving}
            className="rounded-xl font-bold">
            Save Link
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
