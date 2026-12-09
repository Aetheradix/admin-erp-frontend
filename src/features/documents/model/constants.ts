export const DOCUMENT_PHASES = [
  { id: 'initiation', label: 'Initiation' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'planning', label: 'Planning' },
  { id: 'design', label: 'Design' },
  { id: 'build', label: 'Build' },
  { id: 'testing', label: 'Testing' },
  { id: 'feedback', label: 'Feedback and fixes' },
  { id: 'release', label: 'Release' },
  { id: 'closure', label: 'Closure' },
  { id: 'throughout', label: 'Throughout the project' },
] as const;

export const DOCUMENT_STATUSES = ['not_started', 'in_progress', 'done', 'not_needed'] as const;
export const DOCUMENT_EXTENSIONS = [
  '.docx',
  '.xlsx',
  '.pptx',
  '.pdf',
  '.csv',
  '.png',
  '.jpg',
  '.jpeg',
  '.zip',
];
export const DOCUMENT_MAX_BYTES = 25 * 1024 * 1024;

export type DocumentPhase = (typeof DOCUMENT_PHASES)[number]['id'];
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export interface ProjectDocumentVersion {
  id: number;
  document_id: number;
  version_number: number;
  source_type: 'file' | 'link';
  original_file_name?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
  external_url?: string | null;
  platform_label?: string | null;
  uploaded_by_name?: string | null;
  created_at: string;
  is_current?: boolean | number;
  scan_status?: 'clean' | 'infected' | 'not_configured' | 'not_applicable' | string;
}

export interface ProjectDocumentRecord {
  id: number;
  project_id: number;
  template_id?: number | null;
  template_version?: number | null;
  template_format?: 'DOCX' | 'XLSX' | null;
  is_custom: boolean | number;
  name: string;
  phase: DocumentPhase;
  owner_role: string;
  assigned_user_id?: number | null;
  assigned_user_name?: string | null;
  assigned_user_image?: string | null;
  due_date?: string | null;
  milestone_id?: number | null;
  milestone_name?: string | null;
  milestone_target_date?: string | null;
  status: DocumentStatus;
  not_needed_reason?: string | null;
  current_version_id?: number | null;
  latest_version_number?: number | null;
  latest_source_type?: 'file' | 'link' | null;
  latest_file_name?: string | null;
  latest_platform_label?: string | null;
  latest_external_url?: string | null;
  latest_file_size?: number | null;
  working_days_late?: number;
  latest_scan_status?: string;
}

export interface DocumentTemplateRecord {
  id: number;
  slug: string;
  name: string;
  description?: string;
  phase: DocumentPhase;
  owner_role: string;
  format: 'DOCX' | 'XLSX';
  project_types_json: string[] | string;
  version: number;
  is_retired: boolean | number;
  custom_file_name?: string | null;
  project_count?: number;
}
