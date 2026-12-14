import type { Dispatch, SetStateAction } from 'react';
import { Compass, Navigation } from 'lucide-react';
import { Button, Card, Col, Form, InputNumber, Row } from 'antd';
import { LocationPinpointMap } from '@/shared/components/feedback/LocationPinpointMap';
import type { OfficeFormData } from '../types';

interface CoordinatesSectionProps {
  formData: OfficeFormData;
  setFormData: Dispatch<SetStateAction<OfficeFormData>>;
  isDetectingLocation: boolean;
  onDetectLocation: () => void;
}

export function CoordinatesSection({
  formData,
  setFormData,
  isDetectingLocation,
  onDetectLocation,
}: CoordinatesSectionProps) {
  return (
    <Card size="small" style={{ background: '#F8FAFC', borderRadius: 12 }}>
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Compass size={13} className="text-blue-600" />
            <span>Geofence Coordinates (Manual / Editable)</span>
          </span>
          <Button
            type="link"
            size="small"
            onClick={onDetectLocation}
            disabled={isDetectingLocation}
            icon={<Navigation size={12} className={isDetectingLocation ? 'animate-spin' : ''} />}
            style={{ padding: 0 }}>
            {isDetectingLocation ? 'Pinning GPS...' : 'Pin Current GPS'}
          </Button>
        </div>

        <Row gutter={[12, 4]}>
          <Col xs={24} sm={8}>
            <Form.Item label="Latitude" required style={{ marginBottom: 4 }}>
              <InputNumber
                style={{ width: '100%' }}
                step={0.0001}
                placeholder="e.g. 12.9716"
                value={formData.latitude === '' ? null : Number(formData.latitude)}
                onChange={(val) =>
                  setFormData({
                    ...formData,
                    latitude: val === null ? '' : Number(val),
                  })
                }
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={8}>
            <Form.Item label="Longitude" required style={{ marginBottom: 4 }}>
              <InputNumber
                style={{ width: '100%' }}
                step={0.0001}
                placeholder="e.g. 77.5946"
                value={formData.longitude === '' ? null : Number(formData.longitude)}
                onChange={(val) =>
                  setFormData({
                    ...formData,
                    longitude: val === null ? '' : Number(val),
                  })
                }
              />
            </Form.Item>
          </Col>

          <Col xs={24} sm={8}>
            <Form.Item label="Radius (meters)" required style={{ marginBottom: 4 }}>
              <InputNumber
                style={{ width: '100%' }}
                min={20}
                max={5000}
                placeholder="100"
                value={Number(formData.radius)}
                onChange={(val) => setFormData({ ...formData, radius: Number(val || 100) })}
              />
            </Form.Item>
          </Col>
        </Row>

        <div className="pt-1">
          <LocationPinpointMap
            latitude={formData.latitude === '' ? null : Number(formData.latitude)}
            longitude={formData.longitude === '' ? null : Number(formData.longitude)}
            radius={Number(formData.radius)}
            locationName={formData.name || formData.address}
            height="170px"
          />
        </div>
      </div>
    </Card>
  );
}
