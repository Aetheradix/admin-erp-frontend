import {
  Modal,
  Input,
  Select,
  Button,
  Row,
  Col,
  Form,
  Radio,
  Divider,
  Checkbox,
  DatePicker,
  Collapse,
} from 'antd';
import type { FormInstance } from 'antd';
import { PROJECT_TYPE_TEMPLATES, type ProjectTypeTemplate } from '../config/projectTemplates';
import type { BackendProject } from '@/store/api/projectApiSlice';
import { UserSelect } from '@/components/projects/UserSelect';
import type { ProjectFormValues } from '../types';
import { PROJECT_PRIORITY_OPTIONS, PROJECT_TYPE_OPTIONS } from '../constants';

const { TextArea } = Input;

interface DeptOption {
  id: number;
  name: string;
}

interface OrgUserOption {
  id: number;
  username?: string;
  email?: string;
}

interface ProjectFormModalProps {
  modalMode: 'create' | 'edit' | null;
  configMode: 'simple' | 'advanced';
  selectedType: ProjectTypeTemplate;
  editingProject: BackendProject | null;
  form: FormInstance<ProjectFormValues>;
  availableDepts: DeptOption[];
  flatUsers: OrgUserOption[];
  isSubmitting: boolean;
  onConfigModeChange: (mode: 'simple' | 'advanced') => void;
  onSelectType: (tpl: ProjectTypeTemplate) => void;
  onClose: () => void;
  onFinish: (values: ProjectFormValues) => void;
}

export function ProjectFormModal({
  modalMode,
  configMode,
  selectedType,
  editingProject,
  form,
  availableDepts,
  flatUsers,
  isSubmitting,
  onConfigModeChange,
  onSelectType,
  onClose,
  onFinish,
}: ProjectFormModalProps) {
  const deptOptions = availableDepts.map((d) => ({ value: d.id, label: d.name }));

  return (
    <Modal
      title={
        <div className="pb-1">
          <div className="flex items-center gap-2">
            <span className="text-lg font-black text-foreground">
              {modalMode === 'edit' ? 'Edit Project' : 'Start a new project'}
            </span>
            {modalMode === 'edit' && editingProject?.project_key && (
              <span className="font-mono text-xs font-bold text-primary px-1.5 py-0.5 rounded bg-primary/10">
                {editingProject.project_key}
              </span>
            )}
          </div>
          {modalMode === 'create' && (
            <p className="text-xs font-normal text-muted m-0">Pick what kind of project it is.</p>
          )}
        </div>
      }
      open={modalMode !== null}
      onCancel={onClose}
      footer={null}
      destroyOnClose
      centered
      width={680}
    >
      <Form form={form} layout="vertical" onFinish={onFinish} className="pt-2">
        {modalMode === 'create' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
              {PROJECT_TYPE_TEMPLATES.map((tpl) => {
                const isSelected = selectedType.id === tpl.id;
                const TypeIcon = tpl.icon;
                return (
                  <button
                    type="button"
                    key={tpl.id}
                    onClick={() => {
                      onSelectType(tpl);
                      form.setFieldsValue({
                        project_type: tpl.id,
                        methodology: tpl.defaultMethodology,
                      });
                    }}
                    className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30 shadow-xs'
                        : 'border-border-subtle bg-card hover:border-primary/40'
                    }`}
                  >
                    <div className="mb-1.5">
                      <TypeIcon
                        className={`w-4 h-4 ${isSelected ? 'text-primary' : tpl.iconColor}`}
                      />
                    </div>
                    <div className="text-xs font-bold text-foreground">{tpl.label}</div>
                    <div className="text-[11px] text-muted leading-snug mt-0.5">{tpl.subtitle}</div>
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-2 rounded-lg bg-surface-subtle border border-border-subtle text-[11px] text-muted mb-4">
              <span className="font-bold text-foreground">Steps: </span>
              {selectedType.steps.length > 0 ? (
                <>
                  <span>{selectedType.steps.join(' → ')}</span>
                  <span className="opacity-75"> · you can rename, add or remove steps later</span>
                </>
              ) : (
                <span>Empty · add your own steps after creation</span>
              )}
            </div>

            <Form.Item
              name="project_name"
              label="Project name"
              rules={[{ required: true, message: 'Please enter a project name' }]}
            >
              <Input placeholder="e.g. Lotus clinic website" className="rounded-lg" />
            </Form.Item>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="start_date" label="Start date">
                  <DatePicker className="w-full rounded-lg" format="DD-MM-YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="end_date" label="Finish by (optional)">
                  <DatePicker
                    className="w-full rounded-lg"
                    format="DD-MM-YYYY"
                    placeholder="Select finish date"
                  />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item name="member_ids" label="Who's working on it?" className="mb-2">
              {flatUsers.length > 0 ? (
                <Checkbox.Group className="w-full flex flex-wrap gap-x-4 gap-y-1.5 p-2.5 rounded-xl border border-border-subtle bg-surface-subtle max-h-28 overflow-y-auto">
                  {flatUsers.map((u) => (
                    <Checkbox key={u.id} value={u.id} className="text-xs m-0">
                      {u.username || u.email}
                    </Checkbox>
                  ))}
                </Checkbox.Group>
              ) : (
                <div className="p-2.5 rounded-xl border border-border-subtle bg-surface-subtle text-xs text-muted">
                  Loading team members...
                </div>
              )}
            </Form.Item>

            <Collapse
              ghost
              size="small"
              className="mb-2 -mx-3"
              items={[
                {
                  key: 'more',
                  label: <span className="text-xs font-semibold text-muted">More options</span>,
                  children: (
                    <div className="p-3 rounded-xl border border-border-subtle bg-surface-subtle/50 space-y-2">
                      <Row gutter={12}>
                        <Col span={12}>
                          <Form.Item name="project_key" label="Short code (made from the name)">
                            <Input
                              maxLength={10}
                              placeholder="Auto"
                              className="rounded-lg font-mono uppercase"
                            />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="client_name" label="Client">
                            <Input placeholder="Optional" className="rounded-lg" />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Row gutter={12}>
                        <Col span={12}>
                          <Form.Item name="owner_user_id" label="Project lead">
                            <UserSelect placeholder="Select lead" />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="mode" label="Advanced tools">
                            <Select
                              onChange={(val: 'simple' | 'advanced') => onConfigModeChange(val)}
                              options={[
                                { value: 'simple', label: 'Off: keep it simple' },
                                { value: 'advanced', label: 'On: Sprints, Timeline & Time' },
                              ]}
                            />
                          </Form.Item>
                        </Col>
                      </Row>

                      <Row gutter={12}>
                        <Col span={12}>
                          <Form.Item name="department_id" label="Department">
                            <Select placeholder="Select department" allowClear options={deptOptions} />
                          </Form.Item>
                        </Col>
                        <Col span={12}>
                          <Form.Item name="priority" label="Priority">
                            <Select options={PROJECT_PRIORITY_OPTIONS} />
                          </Form.Item>
                        </Col>
                      </Row>
                    </div>
                  ),
                },
              ]}
            />
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-border-subtle">
              <span className="text-xs font-semibold text-muted">Configuration Mode</span>
              <Radio.Group
                value={configMode}
                onChange={(e) => onConfigModeChange(e.target.value)}
                size="small"
                buttonStyle="solid"
              >
                <Radio.Button value="simple">Simple Mode</Radio.Button>
                <Radio.Button value="advanced">Advanced Mode</Radio.Button>
              </Radio.Group>
            </div>

            <Row gutter={12}>
              <Col span={14}>
                <Form.Item
                  name="project_name"
                  label="Project Name"
                  rules={[{ required: true, message: 'Please enter a project name' }]}
                >
                  <Input placeholder="e.g. Customer Portal Redesign" className="rounded-lg" />
                </Form.Item>
              </Col>
              <Col span={10}>
                <Form.Item name="project_type" label="Project Type">
                  <Select options={PROJECT_TYPE_OPTIONS} placeholder="Select type" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col span={10}>
                <Form.Item name="project_key" label="Project Key">
                  <Input
                    maxLength={10}
                    placeholder="e.g. CPR"
                    className="rounded-lg font-mono uppercase"
                  />
                </Form.Item>
              </Col>
              <Col span={14}>
                <Form.Item name="department_id" label="Department">
                  <Select placeholder="Select department" allowClear options={deptOptions} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="owner_user_id" label="Project Owner">
                  <UserSelect placeholder="Select owner" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="project_manager_id" label="Project Manager">
                  <UserSelect placeholder="Select manager" />
                </Form.Item>
              </Col>
            </Row>

            {configMode === 'advanced' && (
              <Row gutter={12}>
                <Col span={8}>
                  <Form.Item name="client_name" label="Client Name">
                    <Input placeholder="e.g. Acme Corp" className="rounded-lg" />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="estimation_unit" label="Estimation Unit">
                    <Select
                      options={[
                        { value: 'hours', label: 'Hours' },
                        { value: 'points', label: 'Story Points' },
                      ]}
                    />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item name="auto_shift_mode" label="Auto-Shift Mode">
                    <Select
                      options={[
                        { value: 'flexible', label: 'Flexible' },
                        { value: 'strict', label: 'Strict' },
                        { value: 'off', label: 'Off' },
                      ]}
                    />
                  </Form.Item>
                </Col>
              </Row>
            )}

            <Form.Item name="description" label="Description">
              <TextArea
                rows={2}
                placeholder="Scope, deliverables, key goals..."
                className="rounded-lg"
              />
            </Form.Item>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="start_date" label="Start Date">
                  <DatePicker className="w-full rounded-lg" format="DD-MM-YYYY" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="end_date" label="Due Date">
                  <DatePicker className="w-full rounded-lg" format="DD-MM-YYYY" />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={12}>
              <Col span={8} />
              <Col span={8}>
                <Form.Item name="priority" label="Priority">
                  <Select options={PROJECT_PRIORITY_OPTIONS} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item name="methodology" label="Methodology">
                  <Select
                    options={[
                      { value: 'scrum', label: 'Scrum' },
                      { value: 'kanban', label: 'Kanban' },
                      { value: 'waterfall', label: 'Waterfall' },
                      { value: 'timeline_first', label: 'Timeline First' },
                    ]}
                  />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}

        <Divider className="my-3" />

        <div className="flex justify-end gap-2">
          <Button onClick={onClose} className="rounded-lg">
            Cancel
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={isSubmitting}
            className="rounded-lg font-bold shadow-xs"
          >
            {modalMode === 'edit' ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </Form>
    </Modal>
  );
}
