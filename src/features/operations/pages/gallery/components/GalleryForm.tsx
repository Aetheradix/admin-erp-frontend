import { useUploadImageMutation } from '@/app/store/api/uploadSlice';
import { resolveImageUrl, cleanUploadPath, downloadImageFile } from '@/utils/imageUrl';
import { useState } from 'react';
import { Input } from '@/shared/components/ui/primitives/Input';
import { Select } from '@/shared/components/ui/primitives/Select';
import { FormField } from '@/shared/components/ui/composed/FormField';
import { FileUpload } from '@/shared/components/ui/composed/FileUpload';
import { StorageDestinationSelector } from '@/shared/components/ui/composed/StorageDestinationSelector';
import { Button } from '@/shared/components/ui/primitives/Button';
import { showToast } from '@/shared/components/ui/composed/Toast.utils';
import type { GalleryItem } from '@/types/models';

interface GalleryFormProps {
  initialData?: GalleryItem | null;
  onSubmit: (data: Partial<GalleryItem>) => void;
  onCancel: () => void;
}

import { Calendar } from '@/shared/components/ui/primitives/Calendar';

const createDefaultFormData = (): Partial<GalleryItem> => ({
  title: '',
  category: 'Workplace',
  image_url: '',
  date: new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }),
});

export const GalleryForm = ({ initialData, onSubmit, onCancel }: GalleryFormProps) => {
  const [uploadImage, { isLoading: isUploadingImage }] = useUploadImageMutation();
  const [previewUrl, setPreviewUrl] = useState<string>(initialData?.image_url || '');
  const [formData, setFormData] = useState<Partial<GalleryItem>>(
    () => initialData ?? createDefaultFormData()
  );

  // Re-seed the form whenever `initialData` changes (was an effect) — guarded
  // during render so it only runs when the prop actually changes.
  const [syncedInitialData, setSyncedInitialData] = useState(initialData);
  if (syncedInitialData !== initialData) {
    setSyncedInitialData(initialData);
    if (initialData) {
      setFormData(initialData);
      setPreviewUrl(initialData.image_url || '');
    } else {
      setFormData(createDefaultFormData());
      setPreviewUrl('');
    }
  }

  const handleFormSubmit = () => {
    if (!formData.title?.trim()) {
      showToast({
        severity: 'warn',
        summary: 'Title Required',
        detail: 'Please provide a title for the media asset.',
      });
      return;
    }
    if (!formData.image_url?.trim()) {
      showToast({
        severity: 'warn',
        summary: 'Image Required',
        detail: 'Please upload an image or provide an asset source URL.',
      });
      return;
    }
    onSubmit(formData);
  };

  const categories = [
    { label: 'Events', value: 'Events' },
    { label: 'Workplace', value: 'Workplace' },
    { label: 'Team', value: 'Team' },
    { label: 'Product', value: 'Product' },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Upload Area */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-sm font-black text-foreground uppercase tracking-widest">
              Media Asset
            </label>
            <StorageDestinationSelector compact />
          </div>
          <div className="aspect-square w-full rounded-4xl border-2 border-dashed border-border-subtle bg-surface-subtle flex flex-col items-center justify-center gap-4 group hover:border-primary/50 hover:bg-primary/5 transition-all overflow-hidden relative shadow-inner">
            {previewUrl || formData.image_url ? (
              <>
                <img
                  src={resolveImageUrl(previewUrl || formData.image_url)}
                  alt="Preview"
                  width={400}
                  height={400}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 hover:opacity-100 transition-all flex items-center justify-center gap-3">
                  <Button
                    variant="primary"
                    className="rounded-full! p-4!"
                    aria-label="Change image">
                    <i className="pi pi-pencil text-xl"></i>
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    className="rounded-full! p-4! bg-emerald-500! text-white! hover:bg-emerald-600! border-none!"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadImageFile(
                        previewUrl || formData.image_url,
                        `${(formData.title || 'gallery-asset').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`
                      );
                    }}
                    aria-label="Download image">
                    <i className="pi pi-download text-xl"></i>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center shadow-soft text-primary group-hover:scale-110 transition-transform">
                  <i className="pi pi-cloud-upload text-3xl"></i>
                </div>
                <div className="text-center px-6">
                  <p className="text-base font-black text-foreground">Drop image here</p>
                  <p className="text-[10px] text-muted font-black mt-1 uppercase tracking-widest">
                    or click to browse library
                  </p>
                </div>
              </>
            )}
            <FileUpload
              mode="basic"
              auto
              className="absolute inset-0 opacity-0 cursor-pointer"
              onUpload={async (e) => {
                if (e.files && e.files[0]) {
                  const file = e.files[0];
                  const objectUrl = URL.createObjectURL(file);
                  setPreviewUrl(objectUrl);
                  try {
                    const res = await uploadImage({ file, category: 'gallery' }).unwrap();
                    const serverUrl = res.data?.url ? cleanUploadPath(res.data.url) : '';
                    if (serverUrl) {
                      setFormData((prev) => ({ ...prev, image_url: serverUrl }));
                    }
                  } catch (err) {
                    console.error('[GalleryForm] Upload failed:', err);
                    setPreviewUrl('');
                  }
                }
              }}
              aria-label="Upload media asset"
            />
            {isUploadingImage && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-xs flex items-center justify-center z-10">
                <span className="text-xs font-black text-primary animate-pulse uppercase tracking-widest">
                  Uploading Image...
                </span>
              </div>
            )}
          </div>
          <div className="pt-2">
            <p className="text-[10px] font-black text-muted uppercase tracking-widest mb-3">
              Asset Source
            </p>
            <Input
              id="gallery-source"
              value={formData.image_url}
              onChange={(e) => {
                setFormData({ ...formData, image_url: e.target.value });
                setPreviewUrl(e.target.value);
              }}
              placeholder="Paste image URL if not uploading..."
              className="text-[11px]! py-3!"
              aria-label="Image URL"
            />
          </div>
        </div>

        {/* Right: Metadata */}
        <div className="flex flex-col gap-6">
          <FormField label="Asset Title" required id="gallery-title">
            <Input
              id="gallery-title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Give your capture a name..."
            />
          </FormField>

          <FormField label="Category" id="gallery-category">
            <Select
              id="gallery-category"
              options={categories}
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.value })}
              placeholder="Select category"
            />
          </FormField>

          <FormField label="Capture Date" id="gallery-date">
            <Calendar
              id="gallery-date"
              value={formData.date ? new Date(formData.date) : null}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  date:
                    e.value?.toLocaleDateString('en-US', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    }) || '',
                })
              }
              placeholder="Select date"
              dateFormat="MM d, yy"
            />
          </FormField>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-6 border-t border-border-subtle">
        <Button
          variant="ghost"
          onClick={onCancel}
          className="px-8! rounded-3xl! font-bold text-muted!"
          aria-label="Cancel asset upload">
          Cancel
        </Button>
        <Button
          variant="primary"
          onClick={handleFormSubmit}
          disabled={isUploadingImage}
          className="px-10! h-12 rounded-3xl! font-black tracking-wide shadow-lg shadow-primary/20"
          aria-label={initialData ? 'Update asset details' : 'Add asset to gallery collection'}>
          {isUploadingImage ? 'Uploading...' : initialData ? 'Update Asset' : 'Add to Collection'}
        </Button>
      </div>
    </div>
  );
};
