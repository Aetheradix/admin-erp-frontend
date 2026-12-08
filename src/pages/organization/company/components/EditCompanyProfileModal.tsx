import { useEffect } from 'react';
import { Button, Divider, Form, Input, Modal, Select } from 'antd';
import { MapPin, Plus } from 'lucide-react';
import type { Office } from '@/store/api/attendanceSlice';
import { InternationalPhoneInput } from '../../components/InternationalPhoneInput';
import type { CompanyInfoState } from '../types';

interface EditCompanyProfileModalProps {
  visible: boolean;
  onHide: () => void;
  editForm: CompanyInfoState;
  setEditForm: (form: CompanyInfoState) => void;
  offices: Office[];
  phoneError: string;
  setPhoneError: (error: string) => void;
  isSaving: boolean;
  onSave: () => void;
  onAddLocation: () => void;
}

export function EditCompanyProfileModal({
  visible,
  onHide,
  editForm,
  setEditForm,
  offices,
  phoneError,
  setPhoneError,
  isSaving,
  onSave,
  onAddLocation,
}: EditCompanyProfileModalProps) {
  const [form] = Form.useForm<CompanyInfoState>();

  useEffect(() => {
    if (visible) form.setFieldsValue(editForm);
  }, [visible, form]);

  const syncForm = (_changed: Partial<CompanyInfoState>, values: CompanyInfoState) => {
    setEditForm({ ...editForm, ...values });
  };

  return (
    <Modal
      open={visible}
      onCancel={onHide}
      title="Edit company information"
      width="min(900px, calc(100vw - 24px))"
      centered
      destroyOnClose
      mask={{ closable: !isSaving }}
      closable={!isSaving}
      styles={{
        root: { padding: 0, overflow: 'hidden' },
        header: { padding: '20px 24px', marginBottom: 0, borderBottom: '1px solid var(--border)' },
        body: { padding: '20px 24px', maxHeight: 'min(70vh, 680px)', overflowY: 'auto' },
        footer: { padding: '16px 24px', marginTop: 0, borderTop: '1px solid var(--border)' },
      }}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button size="large" onClick={onHide} disabled={isSaving} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            type="primary"
            size="large"
            htmlType="submit"
            form="company-profile-form"
            loading={isSaving}
            className="w-full sm:w-auto">
            Save changes
          </Button>
        </div>
      }>
      <Form<CompanyInfoState>
        id="company-profile-form"
        form={form}
        layout="vertical"
        requiredMark="optional"
        onValuesChange={syncForm}
        onFinish={onSave}
        initialValues={editForm}
        className="company-profile-form">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5">
          <Form.Item
            label="Company legal name"
            name="name"
            rules={[
              { required: true, whitespace: true, message: 'Enter the company legal name.' },
            ]}>
            <Input size="large" placeholder="Company name" autoComplete="organization" />
          </Form.Item>
          <Form.Item label="Industry sector" name="industry">
            <Input size="large" placeholder="e.g. Technology" />
          </Form.Item>
        </div>

        <Form.Item label="Tagline / headline" name="tagline">
          <Input size="large" placeholder="A short description of your company" />
        </Form.Item>

        <Form.Item label="Company overview & description" name="description">
          <Input.TextArea
            rows={4}
            maxLength={2000}
            showCount
            placeholder="Share an overview of your company"
            className="resize-y"
          />
        </Form.Item>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5">
          <Form.Item
            label="Official website"
            name="website"
            rules={[{ type: 'url', warningOnly: true, message: 'Enter a valid website URL.' }]}>
            <Input size="large" placeholder="https://example.com" autoComplete="url" />
          </Form.Item>
          <Form.Item
            label="Contact email"
            name="email"
            rules={[{ type: 'email', warningOnly: true, message: 'Enter a valid email address.' }]}>
            <Input size="large" placeholder="name@company.com" autoComplete="email" />
          </Form.Item>
        </div>

        <Form.Item
          label="Phone number"
          validateStatus={phoneError ? 'error' : undefined}
          help={phoneError || undefined}>
          <InternationalPhoneInput
            countryCode={editForm.phone_country_code || '+1'}
            phoneNumber={editForm.phone_number || ''}
            error={phoneError}
            onChange={(code, number) => {
              setEditForm({
                ...editForm,
                phone_country_code: code,
                phone_number: number,
                phone: `${code} ${number}`.trim(),
              });
              form.setFieldsValue({
                phone_country_code: code,
                phone_number: number,
                phone: `${code} ${number}`.trim(),
              });
              if (phoneError) setPhoneError('');
            }}
          />
        </Form.Item>

        <Form.Item
          label={
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span>Global headquarters</span>
              <Button
                type="link"
                size="small"
                icon={<Plus size={14} />}
                onClick={onAddLocation}
                className="h-auto px-0">
                Add new location
              </Button>
            </div>
          }
          name="hq_office_id">
          <Select
            size="large"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Select headquarters location"
            onChange={(officeId) => {
              const selectedOffice = offices.find((office) => office.id === Number(officeId));
              if (selectedOffice?.address) {
                form.setFieldsValue({ address: selectedOffice.address });
                setEditForm({
                  ...editForm,
                  hq_office_id: officeId ?? null,
                  address: selectedOffice.address,
                });
              }
            }}
            options={offices.map((office) => ({
              value: office.id,
              label: `${office.name} — ${office.address || 'No address'}`,
              name: office.name,
              address: office.address,
              isHq: Boolean(office.is_hq || office.isHq),
            }))}
            optionRender={(option) => {
              const data = option.data as { name: string; address?: string; isHq?: boolean };
              return (
                <div className="flex items-start gap-2.5 py-1">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <MapPin size={13} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                      {data.name}
                      {data.isHq && (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">
                          Current HQ
                        </span>
                      )}
                    </span>
                    <span className="truncate text-[11px] text-muted">
                      {data.address || 'No address specified'}
                    </span>
                  </span>
                </div>
              );
            }}
            notFoundContent={
              <div className="px-3 py-4 text-center text-xs text-muted">
                No office locations added yet
                <div>
                  <Button type="link" size="small" onClick={onAddLocation}>
                    Add a location
                  </Button>
                </div>
              </div>
            }
            dropdownRender={(menu) => (
              <>
                {menu}
                <Divider className="my-1" />
                <Button
                  type="text"
                  block
                  icon={<Plus size={14} />}
                  onClick={onAddLocation}
                  className="justify-start text-primary">
                  Add new location · Offices & branches
                </Button>
              </>
            )}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
