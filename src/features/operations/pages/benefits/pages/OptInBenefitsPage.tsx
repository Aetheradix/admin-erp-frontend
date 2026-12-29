import React, { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Button, Form, Input, InputNumber, Modal } from 'antd';
import { useBenefitsPage } from '../hooks/useBenefits'; // Adjust path as needed
import type { Perk, PerkType, UserPerk } from '../../../api/benefitsSlice';

export interface OptInBenefitsPageProps {
  userId: number; // Strictly required logged-in employee ID
}

// Safe helper to unwrap primitives or { value: ... } objects
const renderValue = (val: unknown): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object' && 'value' in (val as object)) {
    return String((val as { value: unknown }).value ?? '');
  }
  return String(val);
};

const OptInBenefitsPage: React.FC<OptInBenefitsPageProps> = ({ userId }) => {
  const {
    filteredPerks,
    perkTypes,
    userPerks,
    search,
    setSearch,
    activeStatus,
    setActiveStatus,
    handleAssignPerk,
    handleRecordPerkUsage,
    isLoading,
    isAssigningPerk,
    isRecordingUsage,
  } = useBenefitsPage(userId);

  // Claim modal state
  const [claimUserPerk, setClaimUserPerk] = useState<UserPerk | null>(null);
  const [claimAmount, setClaimAmount] = useState<string>('');
  const [claimTitle, setClaimTitle] = useState<string>('');

  // Map of perk_id -> UserPerk object for quick lookup and usage tracking
  const userPerksMap = useMemo(() => {
    const map = new Map<number, UserPerk>();
    if (!userPerks) return map;

    userPerks.forEach((userPerk: UserPerk) => {
      const id =
        typeof userPerk.perk_id === 'object' && userPerk.perk_id !== null
          ? (userPerk.perk_id as { value: number }).value
          : userPerk.perk_id;
      if (id !== undefined && id !== null) {
        map.set(Number(id), userPerk);
      }
    });

    return map;
  }, [userPerks]);

  // Helper function handling primitive IDs and { value: number } objects
  const getPerkTypeName = (perkTypeId?: number | { value: number } | null): string => {
    if (!perkTypeId) return 'General';
    const targetId =
      typeof perkTypeId === 'object' && 'value' in perkTypeId ? perkTypeId.value : perkTypeId;
    const match = perkTypes?.find((type: PerkType) => type.id === targetId);
    return match?.name ? renderValue(match.name) : 'General';
  };

  const onOptInClick = async (perkId: number): Promise<void> => {
    try {
      await handleAssignPerk({
        perkId,
        user_id: userId,
        valid_from: new Date().toISOString(),
        createExpense: true, // Automatically logs initial cost if applicable
      });
    } catch (error: unknown) {
      console.error('Opt-in failed:', error);
    }
  };

  const openClaimModal = (userPerk: UserPerk, perkName: string) => {
    setClaimUserPerk(userPerk);
    setClaimTitle(`Claim - ${perkName}`);
    setClaimAmount('');
  };

  const closeClaimModal = () => {
    setClaimUserPerk(null);
    setClaimAmount('');
    setClaimTitle('');
  };

  const onClaimSubmit = async (): Promise<void> => {
    if (!claimUserPerk) return;

    const rawUserPerkId =
      typeof claimUserPerk.id === 'object' && claimUserPerk.id !== null
        ? (claimUserPerk.id as { value: number }).value
        : claimUserPerk.id;

    try {
      await handleRecordPerkUsage({
        userPerkId: Number(rawUserPerkId),
        user_id: userId,
        amount: parseFloat(claimAmount) || 0,
        title: claimTitle,
      });
      closeClaimModal();
    } catch (error: unknown) {
      console.error('Claim failed:', error);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    setSearch(e.target.value);
  };

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>): void => {
    setActiveStatus(e.target.value);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-gray-500">
        Loading benefits catalog...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* HEADER SECTION */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Opt For Benefits</h1>
        <p className="text-sm text-gray-500">
          Explore available perks, enroll directly into benefits, and claim allowances.
        </p>
      </div>

      {/* CONTROLS BAR: SEARCH & STATUS FILTER */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
        <input
          type="text"
          placeholder="Search benefits by name or description..."
          value={search}
          onChange={handleSearchChange}
          className="w-full sm:w-80 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs font-semibold text-gray-500 uppercase">
            Status:
          </label>
          <select
            id="status-filter"
            value={activeStatus}
            onChange={handleStatusChange}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="All">All Benefits</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* BENEFIT CARDS GRID */}
      {filteredPerks.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-500">No benefits found matching your search criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPerks.map((perk: Perk) => {
            const rawId =
              typeof perk.id === 'object' && perk.id !== null
                ? (perk.id as { value: number }).value
                : perk.id;
            const numericPerkId = Number(rawId);
            const userPerkEntry = userPerksMap.get(numericPerkId);
            const isOptedIn = Boolean(userPerkEntry);
            const perkNameStr = renderValue(perk.name);

            return (
              <div
                key={renderValue(perk.id)}
                className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                {/* CARD CONTENT */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                      {getPerkTypeName(perk.perk_type_id)}
                    </span>
                    {perk.amount !== null && perk.amount !== undefined && (
                      <span className="text-xs font-semibold text-gray-500">
                        ${renderValue(perk.amount)}{' '}
                        {perk.frequency ? `/ ${renderValue(perk.frequency)}` : ''}
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-gray-900">{perkNameStr}</h3>
                  <p className="text-sm text-gray-600 line-clamp-3">
                    {renderValue(perk.description) || 'No description provided for this perk.'}
                  </p>
                </div>

                {/* CARD FOOTER / ACTIONS */}
                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                  {Boolean(perk.eligibility) && (
                    <span className="text-xs text-gray-400 line-clamp-1">
                      {String(perk.eligibility)}
                    </span>
                  )}

                  <div className="ml-auto flex items-center gap-2">
                    {isOptedIn ? (
                      <>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-100 text-emerald-800">
                          <CheckCircle2 size={13} /> Enrolled
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            userPerkEntry && openClaimModal(userPerkEntry, perkNameStr)
                          }
                          className="px-3 py-1.5 rounded-md text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors">
                          Claim Perk
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isAssigningPerk}
                        onClick={() => void onOptInClick(numericPerkId)}
                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors bg-blue-600 hover:bg-blue-700 text-white shadow-sm ${
                          isAssigningPerk ? 'opacity-50 cursor-wait' : ''
                        }`}>
                        Opt In
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CLAIM PERK MODAL */}
      <Modal
        open={Boolean(claimUserPerk)}
        onCancel={closeClaimModal}
        width={440}
        centered
        destroyOnHidden
        maskClosable={!isRecordingUsage}
        title="Claim Perk Allowance"
        footer={
          <div className="flex justify-end gap-2 pt-2">
            <Button onClick={closeClaimModal} disabled={isRecordingUsage}>
              Cancel
            </Button>
            <Button
              type="primary"
              loading={isRecordingUsage}
              disabled={!claimTitle.trim()}
              onClick={() => void onClaimSubmit()}>
              {isRecordingUsage ? 'Submitting...' : 'Submit Claim'}
            </Button>
          </div>
        }>
        <Form layout="vertical" onFinish={() => void onClaimSubmit()} className="mt-4">
          <Form.Item label="Description / Title" required>
            <Input
              value={claimTitle}
              onChange={(e) => setClaimTitle(e.target.value)}
              placeholder="e.g. Ergonomic Equipment Claim"
            />
          </Form.Item>

          <Form.Item label="Claim Amount ($)" required style={{ marginBottom: 0 }}>
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="0.00"
              value={claimAmount === '' ? undefined : Number(claimAmount)}
              onChange={(val) => setClaimAmount(val === null ? '' : String(val))}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default OptInBenefitsPage;
