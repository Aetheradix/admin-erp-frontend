import { Avatar, Checkbox, Empty, Segmented, Select, Spin, Tag, Tooltip } from 'antd';
import { Crown, Lock, UserPlus } from 'lucide-react';
import type { SmartTaskCreateFormModel } from '../hooks/useSmartTaskCreateForm';
import type { TeamScopeMode } from '../types';
import { getTeamMemberState } from '../utils/assignees';

export function TeamAssigneePicker({ form }: { form: SmartTaskCreateFormModel }) {
  const {
    canManageMembers,
    handleScopeToggle,
    handleToggleTeamMember,
    isLoadingTeamMembers,
    isLoadingTeams,
    ownerUserId,
    projectMemberIdSet,
    selectedTeam,
    selectedTeamId,
    selectedTeamMemberIds,
    selectedTeamMembers,
    selectTeam,
    setAccountableOwner,
    teamOwnerOptions,
    teamScopeMode,
    teams,
  } = form;
  return (
    <div className="space-y-3">
      {/* Team picker */}
      {isLoadingTeams ? (
        <div className="py-6 flex justify-center">
          <Spin size="small" />
        </div>
      ) : teams.length === 0 ? (
        <Empty description="No teams found" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {teams.map((t) => {
            const isSel = Number(selectedTeamId) === Number(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => selectTeam(Number(t.id))}
                className={`text-left p-2.5 rounded-xl border transition-all ${
                  isSel
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border/60 hover:border-border bg-surface'
                }`}>
                <div className="text-xs font-bold text-main truncate">{t.name}</div>
                <div className="text-[11px] text-muted truncate mt-0.5">
                  {t.member_count ?? 0} members
                  {t.manager_name ? ` · Lead: ${t.manager_name}` : ''}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Selected team members */}
      {selectedTeamId && (
        <div className="rounded-xl border border-border/60 p-3 space-y-3 bg-surface/50">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs font-bold text-main">{selectedTeam?.name} members</div>
            <Segmented
              size="small"
              value={teamScopeMode}
              onChange={(v) => handleScopeToggle(v as TeamScopeMode)}
              options={[
                { value: 'all', label: `All ${selectedTeamMembers.length} members` },
                { value: 'some', label: 'Only some of them' },
              ]}
            />
          </div>

          {isLoadingTeamMembers ? (
            <div className="py-4 flex justify-center">
              <Spin size="small" />
            </div>
          ) : selectedTeamMembers.length === 0 ? (
            <div className="text-xs text-muted py-2">No members in this team.</div>
          ) : (
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto pr-1">
              {selectedTeamMembers.map((member) => {
                const {
                  id: uid,
                  isOnProject,
                  isDisabled,
                  isChecked,
                  isLead,
                } = getTeamMemberState(
                  Number(member.id),
                  selectedTeamMemberIds,
                  projectMemberIdSet,
                  canManageMembers,
                  selectedTeam?.manager_id
                );

                return (
                  <Tooltip
                    key={uid}
                    title={
                      isDisabled ? 'Not on this project; ask the lead to add them' : undefined
                    }>
                    <div
                      onClick={() => !isDisabled && handleToggleTeamMember(member)}
                      className={`flex items-center justify-between p-2 rounded-lg border transition-all ${
                        isDisabled
                          ? 'opacity-50 cursor-not-allowed border-border/30 bg-surface'
                          : isChecked
                            ? 'border-primary/40 bg-primary/5 cursor-pointer'
                            : 'border-border/40 hover:border-border cursor-pointer'
                      }`}>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Checkbox checked={isChecked} disabled={isDisabled} />
                        <Avatar src={member.image_url} size={26}>
                          {(member.name || member.username || 'U').slice(0, 1).toUpperCase()}
                        </Avatar>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-main truncate flex items-center gap-1.5">
                            {member.name || member.username}
                            {isLead && (
                              <Tag color="gold" className="m-0 text-[10px] leading-tight px-1">
                                Lead
                              </Tag>
                            )}
                          </div>
                          <div className="text-[11px] text-muted truncate">
                            {member.designation || 'Team member'}
                          </div>
                        </div>
                      </div>

                      {!isOnProject && (
                        <span className="shrink-0">
                          {canManageMembers ? (
                            <Tag
                              color="blue"
                              icon={<UserPlus size={10} />}
                              className="m-0 inline-flex items-center gap-1 text-[10px]">
                              Will be added to the project
                            </Tag>
                          ) : (
                            <Tag
                              icon={<Lock size={10} />}
                              className="m-0 inline-flex items-center gap-1 text-[10px]">
                              Not on project
                            </Tag>
                          )}
                        </span>
                      )}
                    </div>
                  </Tooltip>
                );
              })}
            </div>
          )}

          {/* Accountable owner selector when 2 or more people are picked */}
          {selectedTeamMemberIds.length >= 2 && (
            <div className="pt-2 border-t border-border/50">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-main mb-1">
                <Crown size={13} className="text-amber-500" />
                Accountable owner (stored first, marked ★)
              </label>
              <Select
                className="w-full"
                value={ownerUserId}
                onChange={setAccountableOwner}
                options={teamOwnerOptions}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
