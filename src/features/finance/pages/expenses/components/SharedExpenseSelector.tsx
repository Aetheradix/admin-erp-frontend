import { Button, Card, Checkbox, Col, Row, Switch } from 'antd';
import { formatCurrency } from '@/shared/utils/formatCurrency';
import type { UserOption } from '../types';

interface SharedExpenseSelectorProps {
  isSharedExpense: boolean;
  onSharedExpenseChange: (value: boolean) => void;
  availableUsers: UserOption[];
  selectedUserIds: Array<number | string>;
  onToggleUser: (userId: number | string) => void;
  onSelectAll: () => void;
  parsedAmount: number;
  participantCount: number;
  splitAmount: number;
}

export function SharedExpenseSelector({
  isSharedExpense,
  onSharedExpenseChange,
  availableUsers,
  selectedUserIds,
  onToggleUser,
  onSelectAll,
  parsedAmount,
  participantCount,
  splitAmount,
}: SharedExpenseSelectorProps) {
  return (
    <Card size="small" style={{ background: '#EFF6FF', borderColor: '#BFDBFE', borderRadius: 10 }}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-blue-900 block">
            Shared / Multi-User Expense
          </span>
          <p className="text-[11px] text-slate-600 m-0">
            Include involved team members (e.g. Travel, Outings, Group Meals)
          </p>
        </div>
        <Switch checked={isSharedExpense} onChange={onSharedExpenseChange} />
      </div>

      {isSharedExpense && (
        <div className="space-y-2 pt-3 mt-3 border-t border-blue-200/70">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Select Participants ({selectedUserIds.length} selected)
            </span>
            <Button type="link" size="small" onClick={onSelectAll} style={{ padding: 0 }}>
              {selectedUserIds.length === availableUsers.length ? 'Deselect All' : 'Select All'}
            </Button>
          </div>

          <div className="max-h-40 overflow-y-auto pr-1">
            <Row gutter={[8, 8]}>
              {availableUsers.map((user) => {
                const isChecked = selectedUserIds.includes(user.id);
                return (
                  <Col key={user.id} xs={24} sm={12}>
                    <div
                      onClick={() => onToggleUser(user.id)}
                      className={`flex items-center gap-2 p-2 rounded-lg border text-xs cursor-pointer select-none transition-colors ${
                        isChecked
                          ? 'bg-blue-100/80 border-blue-400 text-blue-900 font-medium'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}>
                      <Checkbox checked={isChecked} className="pointer-events-none" />
                      <div className="truncate">
                        <p className="truncate font-medium m-0">{user.name}</p>
                        {user.department && (
                          <p className="text-[10px] text-slate-500 truncate m-0">
                            {user.department}
                          </p>
                        )}
                      </div>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </div>

          {parsedAmount > 0 && participantCount > 0 && (
            <div className="flex items-center justify-between text-xs bg-white p-2.5 rounded-lg border border-blue-300 text-blue-900 mt-2 font-medium">
              <span>Cost per person ({participantCount} participants):</span>
              <span className="font-bold text-sm text-blue-700">
                {formatCurrency(splitAmount)}
              </span>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
