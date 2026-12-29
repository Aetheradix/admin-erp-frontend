import { apiSlice } from '@/app/store/api/apiSlice';
import type { StorageModeTier } from '@/utils/storageMode';

export type PaidBucketProvider = 's3' | 'cloudinary' | 'sftp' | 'local';

export interface StoragePublicStatus {
  mode: StorageModeTier;
  paidProvider: PaidBucketProvider;
  allowUserModeChoice: boolean;
  isGoogleDriveConfigured: boolean;
  isPaidBucketConfigured: boolean;
  isS3Configured: boolean;
  isCloudinaryConfigured: boolean;
  isSftpConfigured: boolean;
  maxFileSizeBytes: number;
  supportedTypes: string[];
}

export interface StorageSettingsAdmin extends StoragePublicStatus {
  gdrive: {
    authType: 'oauth2' | 'service_account';
    clientId: string;
    clientSecret: string;
    hasClientSecret: boolean;
    refreshToken: string;
    hasRefreshToken: boolean;
    serviceAccountEmail: string;
    privateKey: string;
    hasPrivateKey: boolean;
    folderId: string;
    makePublic: boolean;
  };
  s3: {
    endpoint: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
    hasSecretAccessKey: boolean;
    publicBaseUrl: string;
    prefix: string;
    forcePathStyle: boolean;
  };
  cloudinary: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
    hasApiSecret: boolean;
    folder: string;
  };
  sftp: {
    host: string;
    port: number;
    username: string;
    password: string;
    hasPassword: boolean;
    remoteRoot: string;
    publicBaseUrl: string;
  };
}

export interface StorageConnectionTestResult {
  provider: string;
  mode: StorageModeTier;
  connected: boolean;
  user?: { emailAddress?: string; displayName?: string } | null;
  storageQuota?: {
    limit?: string;
    usage?: string;
    usageInDrive?: string;
  } | null;
  bucket?: string;
  region?: string;
  cloudName?: string;
  host?: string | null;
}

export const settingSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAutoApprove: builder.query<boolean, void>({
      query: () => '/settings/auto-approve',
      transformResponse: (response: unknown) => {
        const data = response as {
          data?: {
            autoapprove?: boolean;
          };
          autoapprove?: boolean;
        };

        return data.data?.autoapprove ?? data.autoapprove ?? false;
      },
      providesTags: ['Settings'],
    }),

    updateAutoApprove: builder.mutation<boolean, { autoapprove: boolean }>({
      query: (data) => ({
        url: '/settings/auto-approve',
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: unknown) => {
        const data = response as {
          data?: {
            autoapprove?: boolean;
          };
          autoapprove?: boolean;
        };

        return data.data?.autoapprove ?? data.autoapprove ?? false;
      },
      invalidatesTags: ['Settings'],
    }),
    getPayrollSettings: builder.query<any, void>({
      query: () => '/settings/payroll',
      transformResponse: (response: any) => response?.data ?? response,
      providesTags: ['PayrollSettings'],
    }),

    updatePayrollSettings: builder.mutation<any, any>({
      query: (data) => ({
        url: '/settings/payroll',
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: ['PayrollSettings', 'Settings'],
    }),

    getStorageStatus: builder.query<StoragePublicStatus, void>({
      query: () => '/settings/storage/status',
      transformResponse: (response: { data?: StoragePublicStatus }) =>
        (response?.data ?? response) as StoragePublicStatus,
      providesTags: ['Settings'],
    }),

    getStorageSettings: builder.query<StorageSettingsAdmin, void>({
      query: () => '/settings/storage',
      transformResponse: (response: { data?: StorageSettingsAdmin }) =>
        (response?.data ?? response) as StorageSettingsAdmin,
      providesTags: ['Settings'],
    }),

    updateStorageSettings: builder.mutation<StorageSettingsAdmin, Partial<StorageSettingsAdmin>>({
      query: (data) => ({
        url: '/settings/storage',
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: { data?: StorageSettingsAdmin }) =>
        (response?.data ?? response) as StorageSettingsAdmin,
      invalidatesTags: ['Settings'],
    }),

    testStorageConnection: builder.mutation<
      StorageConnectionTestResult,
      { target?: 'gdrive' | 'free' | 's3' | 'cloudinary' | 'sftp' | 'local' } | void
    >({
      query: (body) => ({
        url: '/settings/storage/test',
        method: 'POST',
        body: body || {},
      }),
      transformResponse: (response: { data?: StorageConnectionTestResult }) =>
        (response?.data ?? response) as StorageConnectionTestResult,
    }),
  }),
});

export const {
  useGetAutoApproveQuery,
  useUpdateAutoApproveMutation,
  useGetPayrollSettingsQuery,
  useUpdatePayrollSettingsMutation,
  useGetStorageStatusQuery,
  useGetStorageSettingsQuery,
  useUpdateStorageSettingsMutation,
  useTestStorageConnectionMutation,
} = settingSlice;
