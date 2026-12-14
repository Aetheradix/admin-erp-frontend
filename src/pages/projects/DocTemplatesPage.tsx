import { useMemo, useState } from 'react';
import { Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Upload, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Download, FileText, Eye, Plus, RotateCcw, Search, UploadCloud } from 'lucide-react';
import {
  DOCUMENT_MAX_BYTES,
  DOCUMENT_PHASES,
  type DocumentTemplateRecord,
} from '@/features/documents/model/constants';
import {
  downloadProtectedDocument,
  useCreateDocumentTemplateV2Mutation,
  useGetDocumentTemplatesV2Query,
  useReplaceDocumentTemplateV2Mutation,
  useRetireDocumentTemplateV2Mutation,
  useRestoreDocumentTemplateV2Mutation,
} from '@/features/documents/api/documentsApi';
import { useHasPermission } from '@/hooks/useHasPermission';

const PROJECT_TYPES = [
  'Client project',
  'Product or app',
  'Launch or event',
  'Construction or build',
  'Ongoing work',
];
const parseTypes = (v: string[] | string) =>
  Array.isArray(v)
    ? v
    : (() => {
        try {
          return JSON.parse(v);
        } catch {
          return [];
        }
      })();

export function DocTemplatesPage() {
  const canManage = useHasPermission('project.documents.templates.manage');
  const {
    data: templates = [],
    isLoading,
    isError,
    refetch,
  } = useGetDocumentTemplatesV2Query({ includeRetired: canManage });
  const [createTemplate, { isLoading: creating }] = useCreateDocumentTemplateV2Mutation();
  const [replaceTemplate, { isLoading: replacing }] = useReplaceDocumentTemplateV2Mutation();
  const [retireTemplate] = useRetireDocumentTemplateV2Mutation();
  const [restoreTemplate] = useRestoreDocumentTemplateV2Mutation();
  const [form] = Form.useForm();
  const [openCreate, setOpenCreate] = useState(false);
  const [preview, setPreview] = useState<DocumentTemplateRecord | null>(null);
  const [replaceFor, setReplaceFor] = useState<DocumentTemplateRecord | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [search, setSearch] = useState('');
  const [phase, setPhase] = useState<string>();
  const [type, setType] = useState<string>();
  const rows = useMemo(
    () =>
      templates.filter((t) => {
        const types = parseTypes(t.project_types_json);
        return (
          (!search ||
            `${t.name} ${t.description || ''}`.toLowerCase().includes(search.toLowerCase())) &&
          (!phase || t.phase === phase) &&
          (!type || types.includes(type))
        );
      }),
    [templates, search, phase, type]
  );

  const download = async (template: DocumentTemplateRecord) => {
    try {
      await downloadProtectedDocument(
        `/doc-templates/${template.id}/download`,
        `${template.slug}-v${template.version}.${template.format.toLowerCase()}`
      );
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Template download failed');
    }
  };
  const create = async (values: {
    name: string;
    slug: string;
    description?: string;
    phase: string;
    owner_role: string;
    format: 'DOCX' | 'XLSX';
    project_types_json: string[];
  }) => {
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => {
      if (key === 'file') return;
      body.append(key, key === 'project_types_json' ? JSON.stringify(value) : String(value ?? ''));
    });
    if (templateFile) body.append('file', templateFile);
    try {
      await createTemplate(body).unwrap();
      message.success('Template added');
      form.resetFields();
      setTemplateFile(null);
      setOpenCreate(false);
    } catch (error) {
      message.error(
        (error as { data?: { message?: string } })?.data?.message || 'Could not add template'
      );
    }
  };
  const replace = async () => {
    if (!replaceFor || !replaceFile) return;
    if (replaceFile.size > DOCUMENT_MAX_BYTES) {
      message.error('File must be 25 MB or smaller');
      return;
    }
    try {
      await replaceTemplate({ id: replaceFor.id, file: replaceFile }).unwrap();
      message.success('Template replaced');
      setReplaceFor(null);
      setReplaceFile(null);
    } catch (error) {
      message.error(
        (error as { data?: { message?: string } })?.data?.message || 'Could not replace template'
      );
    }
  };
  const retire = (row: DocumentTemplateRecord) => {
    Modal.confirm({
      title: `Retire “${row.name}”?`,
      content: 'It will stay on existing project checklists and will not be added to new projects.',
      okText: 'Retire template',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await retireTemplate(row.id).unwrap();
          message.success('Template retired');
        } catch (error) {
          message.error(
            (error as { data?: { message?: string } })?.data?.message || 'Could not retire template'
          );
          throw error;
        }
      },
    });
  };
  const restore = async (row: DocumentTemplateRecord) => {
    try {
      await restoreTemplate(row.id).unwrap();
      message.success('Template restored for new projects');
    } catch (error) {
      message.error(
        (error as { data?: { message?: string } })?.data?.message || 'Could not restore template'
      );
    }
  };

  const columns: ColumnsType<DocumentTemplateRecord> = [
    {
      title: 'Template',
      dataIndex: 'name',
      render: (name: string, row) => (
        <div>
          <div className="font-semibold">{name}</div>
          <div className="max-w-md text-xs text-muted">{row.description}</div>
        </div>
      ),
    },
    {
      title: 'Phase',
      dataIndex: 'phase',
      render: (v: string) => <Tag>{DOCUMENT_PHASES.find((p) => p.id === v)?.label || v}</Tag>,
    },
    {
      title: 'Format',
      dataIndex: 'format',
      render: (v: string) => <Tag color={v === 'DOCX' ? 'blue' : 'green'}>{v}</Tag>,
    },
    { title: 'Owner role', dataIndex: 'owner_role' },
    { title: 'Version', dataIndex: 'version', render: (v: number) => `v${v}` },
    {
      title: 'Project types',
      dataIndex: 'project_types_json',
      render: (v: string[] | string) => parseTypes(v).join(', '),
    },
    { title: 'Projects', dataIndex: 'project_count', align: 'right' },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) => (
        <Space wrap>
          <Button size="small" icon={<Eye size={14} />} onClick={() => setPreview(row)}>
            Preview
          </Button>
          <Button size="small" icon={<Download size={14} />} onClick={() => void download(row)}>
            Download
          </Button>
          {canManage && !row.is_retired && (
            <Button
              size="small"
              icon={<UploadCloud size={14} />}
              onClick={() => {
                setReplaceFor(row);
                setReplaceFile(null);
              }}>
              Replace
            </Button>
          )}
          {canManage && Boolean(row.is_retired) ? (
            <Button size="small" icon={<RotateCcw size={14} />} onClick={() => void restore(row)}>
              Restore
            </Button>
          ) : canManage ? (
            <Button size="small" danger onClick={() => void retire(row)}>
              Retire
            </Button>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="m-0 flex items-center gap-2 text-xl font-black">
            <FileText size={22} /> Document Template Library
          </h1>
          <p className="mt-1 text-xs text-muted">
            Company templates are privately stored and added to new project checklists by project
            type.
          </p>
        </div>
        {canManage && (
          <Button type="primary" icon={<Plus size={14} />} onClick={() => setOpenCreate(true)}>
            Add template
          </Button>
        )}
      </div>
      <Card className="rounded-2xl">
        <div className="mb-4 flex flex-wrap gap-2">
          <Input
            allowClear
            prefix={<Search size={14} />}
            placeholder="Search templates"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <Select
            allowClear
            placeholder="All phases"
            value={phase}
            onChange={setPhase}
            options={DOCUMENT_PHASES.map((p) => ({ value: p.id, label: p.label }))}
            className="min-w-40"
          />
          <Select
            allowClear
            placeholder="All project types"
            value={type}
            onChange={setType}
            options={PROJECT_TYPES.map((v) => ({ value: v, label: v }))}
            className="min-w-48"
          />
        </div>
        {isError ? (
          <div className="py-8 text-center">
            Template library could not load. <Button onClick={() => refetch()}>Retry</Button>
          </div>
        ) : (
          <Table
            rowKey="id"
            loading={isLoading}
            columns={columns}
            dataSource={rows}
            pagination={{ pageSize: 12 }}
            scroll={{ x: 1000 }}
          />
        )}
      </Card>
      <Modal
        title="Add template"
        open={openCreate}
        onCancel={() => setOpenCreate(false)}
        footer={null}
        destroyOnClose>
        <Form form={form} layout="vertical" onFinish={create}>
          <Form.Item name="name" label="Template name" rules={[{ required: true }]}>
            <Input maxLength={255} />
          </Form.Item>
          <Form.Item
            name="slug"
            label="Stable slug"
            rules={[
              {
                required: true,
                pattern: /^[a-z0-9-]+$/,
                message: 'Use lowercase letters, numbers, and hyphens',
              },
            ]}>
            <Input placeholder="project-charter" />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea maxLength={1000} />
          </Form.Item>
          <Form.Item name="phase" label="Phase" rules={[{ required: true }]}>
            <Select options={DOCUMENT_PHASES.map((p) => ({ value: p.id, label: p.label }))} />
          </Form.Item>
          <Form.Item name="owner_role" label="Owner role" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="format" label="Format" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'DOCX', label: 'Word (.docx)' },
                { value: 'XLSX', label: 'Excel (.xlsx)' },
              ]}
            />
          </Form.Item>
          <Form.Item name="project_types_json" label="Project types" rules={[{ required: true }]}>
            <Select mode="multiple" options={PROJECT_TYPES.map((v) => ({ value: v, label: v }))} />
          </Form.Item>
          <Form.Item label="Optional template file">
            <Upload
              beforeUpload={(file) => {
                if (file.size > DOCUMENT_MAX_BYTES) {
                  message.error('File must be 25 MB or smaller');
                  return Upload.LIST_IGNORE;
                }
                setTemplateFile(file);
                return false;
              }}
              maxCount={1}
              accept=".docx,.xlsx">
              <Button icon={<UploadCloud size={14} />}>Choose DOCX or XLSX</Button>
            </Upload>
            {templateFile && <div className="text-xs text-muted">{templateFile.name}</div>}
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={creating} block>
            Add template
          </Button>
        </Form>
      </Modal>
      <Modal
        title="Template preview"
        open={Boolean(preview)}
        onCancel={() => setPreview(null)}
        footer={
          <Button
            type="primary"
            icon={<Download size={14} />}
            onClick={() => preview && void download(preview)}>
            Download to preview
          </Button>
        }>
        {preview && (
          <div className="space-y-2">
            <h3>{preview.name}</h3>
            <p>{preview.description}</p>
            <div>Phase: {DOCUMENT_PHASES.find((p) => p.id === preview.phase)?.label}</div>
            <div>Owner role: {preview.owner_role}</div>
            <div>
              Format: {preview.format} · Version {preview.version}
            </div>
            <div>Used by {preview.project_count || 0} projects</div>
            <p className="text-xs text-muted">
              Office files are downloaded through authenticated private storage; they are not
              exposed as public links.
            </p>
          </div>
        )}
      </Modal>
      <Modal
        title={`Replace ${replaceFor?.name || 'template'}`}
        open={Boolean(replaceFor)}
        onCancel={() => setReplaceFor(null)}
        onOk={() => void replace()}
        okText="Replace and increment version"
        confirmLoading={replacing}
        okButtonProps={{ disabled: !replaceFile }}>
        <p>
          The replacement must stay in {replaceFor?.format} format. The current project checklists
          keep their saved template version.
        </p>
        <Upload
          beforeUpload={(file) => {
            if (file.size > DOCUMENT_MAX_BYTES) {
              message.error('File must be 25 MB or smaller');
              return Upload.LIST_IGNORE;
            }
            setReplaceFile(file);
            return false;
          }}
          maxCount={1}
          accept={replaceFor?.format === 'DOCX' ? '.docx' : '.xlsx'}>
          <Button icon={<UploadCloud size={14} />}>Choose replacement</Button>
        </Upload>
        {replaceFile && (
          <p className="text-xs">
            {replaceFile.name} · {(replaceFile.size / 1024 / 1024).toFixed(2)} MB
          </p>
        )}
      </Modal>
    </div>
  );
}
export default DocTemplatesPage;
