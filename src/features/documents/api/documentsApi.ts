import { apiSlice } from '@/app/store/api/apiSlice';
import { API_URL } from '@/config/env';
import type {
  DocumentTemplateRecord,
  ProjectDocumentRecord,
  ProjectDocumentVersion,
} from '../model/constants';

type ApiResult<T> = { data?: T; message?: string; success?: boolean };
const bodyData = <T>(value: ApiResult<T> | T): T => ((value as ApiResult<T>)?.data ?? value) as T;

export const documentsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProjectDocumentsV2: builder.query<ProjectDocumentRecord[], number>({
      query: (projectId) => `/projects/${projectId}/documents`,
      transformResponse: (response: ApiResult<ProjectDocumentRecord[]>) => bodyData(response),
      providesTags: (_result, _error, projectId) => [{ type: 'ProjectDocuments', id: projectId }],
    }),
    getProjectDocumentSummary: builder.query<Record<string, unknown>, number>({
      query: (projectId) => `/projects/${projectId}/documents/summary`,
      transformResponse: (response: ApiResult<Record<string, unknown>>) => bodyData(response),
      providesTags: (_result, _error, projectId) => [{ type: 'ProjectDocuments', id: projectId }],
    }),
    getDocumentTemplatesV2: builder.query<
      DocumentTemplateRecord[],
      { includeRetired?: boolean; projectType?: string } | void
    >({
      query: (filters) => {
        const params = new URLSearchParams();
        if (filters?.includeRetired) params.set('include_retired', '1');
        if (filters?.projectType) params.set('project_type', filters.projectType);
        return `/doc-templates${params.size ? `?${params.toString()}` : ''}`;
      },
      transformResponse: (response: ApiResult<DocumentTemplateRecord[]>) => bodyData(response),
      providesTags: ['DocTemplates'],
    }),
    createProjectDocumentV2: builder.mutation<
      ProjectDocumentRecord,
      {
        projectId: number;
        name: string;
        phase: string;
        owner_role: string;
        assigned_user_id?: number;
        due_date?: string;
      }
    >({
      query: ({ projectId, ...body }) => ({
        url: `/projects/${projectId}/documents`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: ApiResult<ProjectDocumentRecord>) => bodyData(response),
      invalidatesTags: (_r, _e, arg) => [
        { type: 'ProjectDocuments', id: arg.projectId },
        'Projects',
      ],
    }),
    updateProjectDocumentV2: builder.mutation<
      ProjectDocumentRecord,
      { projectId: number; documentId: number; data: Record<string, unknown> }
    >({
      query: ({ projectId, documentId, data }) => ({
        url: `/projects/${projectId}/documents/${documentId}`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: ApiResult<ProjectDocumentRecord>) => bodyData(response),
      invalidatesTags: (_r, _e, arg) => [
        { type: 'ProjectDocuments', id: arg.projectId },
        'Projects',
      ],
    }),
    updateProjectDocumentStatusV2: builder.mutation<
      ProjectDocumentRecord,
      { projectId: number; documentId: number; status: string; reason?: string }
    >({
      query: ({ projectId, documentId, ...body }) => ({
        url: `/projects/${projectId}/documents/${documentId}/status`,
        method: 'PATCH',
        body,
      }),
      transformResponse: (response: ApiResult<ProjectDocumentRecord>) => bodyData(response),
      invalidatesTags: (_r, _e, arg) => [
        { type: 'ProjectDocuments', id: arg.projectId },
        'Projects',
      ],
    }),
    uploadProjectDocumentV2: builder.mutation<
      ProjectDocumentVersion,
      { projectId: number; documentId: number; file: File }
    >({
      query: ({ projectId, documentId, file }) => {
        const form = new FormData();
        form.append('file', file);
        return {
          url: `/projects/${projectId}/documents/${documentId}/upload`,
          method: 'POST',
          body: form,
        };
      },
      transformResponse: (response: ApiResult<ProjectDocumentVersion>) => bodyData(response),
      invalidatesTags: (_r, _e, arg) => [{ type: 'ProjectDocuments', id: arg.projectId }],
    }),
    attachProjectDocumentLink: builder.mutation<
      ProjectDocumentVersion,
      { projectId: number; documentId: number; url: string }
    >({
      query: ({ projectId, documentId, url }) => ({
        url: `/projects/${projectId}/documents/${documentId}/link`,
        method: 'POST',
        body: { url },
      }),
      transformResponse: (response: ApiResult<ProjectDocumentVersion>) => bodyData(response),
      invalidatesTags: (_r, _e, arg) => [{ type: 'ProjectDocuments', id: arg.projectId }],
    }),
    getProjectDocumentVersionsV2: builder.query<
      ProjectDocumentVersion[],
      { projectId: number; documentId: number }
    >({
      query: ({ projectId, documentId }) =>
        `/projects/${projectId}/documents/${documentId}/versions`,
      transformResponse: (response: ApiResult<ProjectDocumentVersion[]>) => bodyData(response),
      providesTags: (_r, _e, arg) => [{ type: 'ProjectDocuments', id: arg.projectId }],
    }),
    deleteCustomProjectDocumentV2: builder.mutation<
      void,
      { projectId: number; documentId: number }
    >({
      query: ({ projectId, documentId }) => ({
        url: `/projects/${projectId}/documents/${documentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_r, _e, arg) => [
        { type: 'ProjectDocuments', id: arg.projectId },
        'Projects',
      ],
    }),
    createDocumentTemplateV2: builder.mutation<DocumentTemplateRecord, FormData>({
      query: (body) => ({ url: '/doc-templates', method: 'POST', body }),
      transformResponse: (response: ApiResult<DocumentTemplateRecord>) => bodyData(response),
      invalidatesTags: ['DocTemplates'],
    }),
    replaceDocumentTemplateV2: builder.mutation<DocumentTemplateRecord, { id: number; file: File }>(
      {
        query: ({ id, file }) => {
          const body = new FormData();
          body.append('file', file);
          return { url: `/doc-templates/${id}/replace`, method: 'POST', body };
        },
        transformResponse: (response: ApiResult<DocumentTemplateRecord>) => bodyData(response),
        invalidatesTags: ['DocTemplates'],
      }
    ),
    retireDocumentTemplateV2: builder.mutation<DocumentTemplateRecord, number>({
      query: (id) => ({ url: `/doc-templates/${id}/retire`, method: 'POST' }),
      transformResponse: (response: ApiResult<DocumentTemplateRecord>) => bodyData(response),
      invalidatesTags: ['DocTemplates'],
    }),
    restoreDocumentTemplateV2: builder.mutation<DocumentTemplateRecord, number>({
      query: (id) => ({ url: `/doc-templates/${id}/restore`, method: 'POST' }),
      transformResponse: (response: ApiResult<DocumentTemplateRecord>) => bodyData(response),
      invalidatesTags: ['DocTemplates'],
    }),
  }),
});

export const {
  useGetProjectDocumentsV2Query,
  useGetProjectDocumentSummaryQuery,
  useGetDocumentTemplatesV2Query,
  useCreateProjectDocumentV2Mutation,
  useUpdateProjectDocumentV2Mutation,
  useUpdateProjectDocumentStatusV2Mutation,
  useUploadProjectDocumentV2Mutation,
  useAttachProjectDocumentLinkMutation,
  useGetProjectDocumentVersionsV2Query,
  useDeleteCustomProjectDocumentV2Mutation,
  useCreateDocumentTemplateV2Mutation,
  useReplaceDocumentTemplateV2Mutation,
  useRetireDocumentTemplateV2Mutation,
  useRestoreDocumentTemplateV2Mutation,
} = documentsApi;

export const downloadProtectedDocument = async (url: string, filename = 'document') => {
  const token = localStorage.getItem('token');
  const response = await fetch(`${API_URL}${url}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || 'Download failed');
  }
  const blob = await response.blob();
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
};

export const uploadDocumentWithProgress = (
  projectId: number,
  documentId: number,
  file: File,
  onProgress: (percent: number) => void
) =>
  new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append('file', file);
    xhr.open('POST', `${API_URL}/projects/${projectId}/documents/${documentId}/upload`);
    const token = localStorage.getItem('token');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        let message = 'Upload failed';
        try {
          message = JSON.parse(xhr.responseText).message || message;
        } catch {
          /* invalid server response */
        }
        reject(new Error(message));
      }
    };
    xhr.send(form);
  });
