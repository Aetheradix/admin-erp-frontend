import { useCallback, useState, type FormEvent } from 'react';
import { EXPENSE_CATEGORIES, MULTI_USER_CATEGORIES } from '../constants';
import type { UserOption } from '../types';

export interface ExpenseFormSubmitPayload {
  title: string;
  amount: string | number;
  expenseDate: string;
  category: string;
  vendor_name?: string;
  payment_mode?: string;
  receiptFile?: File | null;
}

interface UseExpenseFormOptions {
  availableUsers: UserOption[];
  onCreate: (formData: FormData) => Promise<void>;
  onClose: () => void;
}

function isFormEvent(
  arg: FormEvent<HTMLFormElement> | ExpenseFormSubmitPayload
): arg is FormEvent<HTMLFormElement> {
  return 'preventDefault' in arg && typeof arg.preventDefault === 'function';
}

export function useExpenseForm({ availableUsers, onCreate, onClose }: UseExpenseFormOptions) {
  const [isSharedExpense, setIsSharedExpense] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    EXPENSE_CATEGORIES[1] || 'General'
  );
  const [selectedUserIds, setSelectedUserIds] = useState<Array<number | string>>([]);
  const [amountInput, setAmountInput] = useState('');

  const handleCategoryChange = useCallback((category: string) => {
    setSelectedCategory(category);
    if (
      MULTI_USER_CATEGORIES.some((multiCategory) =>
        category.toLowerCase().includes(multiCategory.toLowerCase())
      )
    ) {
      setIsSharedExpense(true);
    }
  }, []);

  const toggleUserSelection = useCallback((userId: number | string) => {
    setSelectedUserIds((previous) =>
      previous.includes(userId) ? previous.filter((id) => id !== userId) : [...previous, userId]
    );
  }, []);

  const handleSelectAllUsers = useCallback(() => {
    setSelectedUserIds((previous) =>
      previous.length === availableUsers.length ? [] : availableUsers.map((user) => user.id)
    );
  }, [availableUsers]);

  const closeForm = useCallback(() => {
    onClose();
    setIsSharedExpense(false);
    setSelectedUserIds([]);
    setAmountInput('');
  }, [onClose]);

  const submitForm = useCallback(
    async (eventOrPayload: FormEvent<HTMLFormElement> | ExpenseFormSubmitPayload) => {
      let formData: FormData;

      if (isFormEvent(eventOrPayload)) {
        eventOrPayload.preventDefault();
        formData = new FormData(eventOrPayload.currentTarget);
      } else {
        formData = new FormData();
        formData.append('title', eventOrPayload.title);
        formData.append('amount', String(eventOrPayload.amount));
        formData.append('expenseDate', eventOrPayload.expenseDate);
        formData.append('category', eventOrPayload.category);
        if (eventOrPayload.vendor_name) {
          formData.append('vendor_name', eventOrPayload.vendor_name);
        }
        if (eventOrPayload.payment_mode) {
          formData.append('payment_mode', eventOrPayload.payment_mode);
        }
        if (eventOrPayload.receiptFile) {
          formData.append('receipt', eventOrPayload.receiptFile);
        }
      }

      if (isSharedExpense && selectedUserIds.length > 0) {
        formData.append('is_shared', 'true');
        formData.append('participant_ids', JSON.stringify(selectedUserIds));
      }

      await onCreate(formData);
      closeForm();
    },
    [isSharedExpense, selectedUserIds, onCreate, closeForm]
  );

  const parsedAmount = parseFloat(amountInput) || 0;
  const participantCount = selectedUserIds.length;
  const splitAmount = participantCount > 0 ? parsedAmount / participantCount : 0;

  return {
    isSharedExpense,
    setIsSharedExpense,
    selectedCategory,
    handleCategoryChange,
    selectedUserIds,
    toggleUserSelection,
    handleSelectAllUsers,
    amountInput,
    setAmountInput,
    parsedAmount,
    participantCount,
    splitAmount,
    closeForm,
    submitForm,
  };
}
