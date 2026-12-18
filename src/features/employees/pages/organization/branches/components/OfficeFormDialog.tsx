import type { Dispatch, SetStateAction } from 'react';
import { Button, Card, Checkbox, Col, Form, Input, Modal, Row } from 'antd';
import { Building2, Check } from 'lucide-react';
import type { GeocodingResult } from '@/services/geocodingService';
import type { Office, OfficeFormData } from '../types';
import { PlaceSearchSection } from './PlaceSearchSection';
import { CoordinatesSection } from './CoordinatesSection';

interface OfficeFormDialogProps {
  visible: boolean;
  editingOffice: Office | null;
  formData: OfficeFormData;
  setFormData: Dispatch<SetStateAction<OfficeFormData>>;
  isDetectingLocation: boolean;
  isResolvingAddress: boolean;
  isCreating: boolean;
  isUpdating: boolean;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  searchResults: GeocodingResult[];
  isSearching: boolean;
  showSuggestions: boolean;
  setShowSuggestions: (show: boolean) => void;
  onClearSearch: () => void;
  onHide: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onSelectLocation: (place: GeocodingResult) => void;
  onDetectLocation: () => void;
  onAddressBlur: () => void;
}

export function OfficeFormDialog({
  visible,
  editingOffice,
  formData,
  setFormData,
  isDetectingLocation,
  isResolvingAddress,
  isCreating,
  isUpdating,
  searchQuery,
  setSearchQuery,
  searchResults,
  isSearching,
  showSuggestions,
  setShowSuggestions,
  onClearSearch,
  onHide,
  onSubmit,
  onSelectLocation,
  onDetectLocation,
  onAddressBlur,
}: OfficeFormDialogProps) {
  const isBusy = isCreating || isUpdating;

  return (
    <Modal
      open={visible}
      onCancel={() => {
        if (!isBusy) onHide();
      }}
      width={680}
      centered
      destroyOnHidden
      maskClosable={!isBusy}
      styles={{ body: { maxHeight: '72vh', overflowY: 'auto', paddingTop: 12, paddingRight: 6 } }}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-800 flex items-center justify-center">
            <Building2 size={18} />
          </div>
          <span>{editingOffice ? 'Edit Office Geofence' : 'Register New Office Geofence'}</span>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onHide} disabled={isBusy}>
            Cancel
          </Button>
          <Button
            type="primary"
            loading={isBusy}
            icon={<Check size={14} />}
            onClick={() => {
              const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
              onSubmit(fakeEvent);
            }}>
            {isBusy ? 'Saving...' : editingOffice ? 'Save Changes' : 'Create Office'}
          </Button>
        </div>
      }>
      <Form layout="vertical" component="form" onSubmitCapture={onSubmit} className="space-y-4">
        <PlaceSearchSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchResults={searchResults}
          isSearching={isSearching}
          showSuggestions={showSuggestions}
          onShowSuggestions={setShowSuggestions}
          onClearSearch={onClearSearch}
          onSelectLocation={onSelectLocation}
        />

        <Row gutter={[12, 0]}>
          <Col xs={24} sm={12}>
            <Form.Item label="Office Name" required style={{ marginBottom: 12 }}>
              <Input
                placeholder="e.g. Bangalore Headquarters"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={12}>
            <Form.Item label="Timezone" style={{ marginBottom: 12 }}>
              <Input
                placeholder="Asia/Kolkata"
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
              />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item label="Complete Address / Landmark" style={{ marginBottom: 12 }}>
          <Input
            placeholder="e.g. 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            onBlur={onAddressBlur}
            suffix={isResolvingAddress ? 'Locating…' : undefined}
          />
        </Form.Item>

        <CoordinatesSection
          formData={formData}
          setFormData={setFormData}
          isDetectingLocation={isDetectingLocation}
          onDetectLocation={onDetectLocation}
        />

        <Card
          size="small"
          style={{ background: '#FFFBEB', borderColor: '#FDE68A', borderRadius: 10 }}>
          <Checkbox
            checked={formData.is_hq}
            onChange={(e) => setFormData({ ...formData, is_hq: e.target.checked })}>
            <span className="text-xs font-semibold text-amber-900">
              Designate as Organization Global Headquarters (Global HQ)
            </span>
          </Checkbox>
        </Card>

        <Checkbox
          checked={formData.is_active}
          onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}>
          <span className="text-xs font-medium text-slate-700">
            Office is active for attendance geofence verification
          </span>
        </Checkbox>
      </Form>
    </Modal>
  );
}
