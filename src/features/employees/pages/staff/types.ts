/**
 * A pending administrative-privilege (elevation) request awaiting review on the
 * Elevation Requests page. The backend endpoint is still typed loosely in the
 * API slice, so the fields consumed by the UI are spelled out here.
 */
export interface ElevationRequest {
  id: string | number;
  username?: string;
  email?: string;
  reason?: string;
  created_at?: string;
}
