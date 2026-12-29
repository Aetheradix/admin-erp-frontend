export type PresenceStatusCode =
  | 'ONLINE'
  | 'AWAY'
  | 'ON_LUNCH_BREAK'
  | 'ON_TEA_BREAK'
  | 'ON_BREAK'
  | 'OFFLINE';

export interface UserPresence {
  user_id: number;
  status: PresenceStatusCode;
  status_label: string;
  detail_label: string;
  break_type: string | null;
  break_status_message: string | null;
  is_online: boolean;
  is_away: boolean;
  is_on_break: boolean;
  is_offline: boolean;
  active_sessions: number;
  last_active_at: string | null;
  last_seen_at: string | null;
  server_time: string;
}
