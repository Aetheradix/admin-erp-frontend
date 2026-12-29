import { useState } from 'react';
import { Button, Form, Modal } from 'antd';
import { Receipt } from 'lucide-react';
import type { UserOption } from '../types';
import type { ExpenseFormSubmitPayload, useExpenseForm } from '../hooks/useExpenseForm';
import { ExpenseBasicFields } from './ExpenseBasicFields';
import { SharedExpenseSelector } from './SharedExpenseSelector';

interface CreateExpenseModalProps {
  availableUsers: UserOption[];
  form: ReturnType<typeof useExpenseForm>;
  isSubmitting: boolean;
  onSubmit: (payload: ExpenseFormSubmitPayload) => Promise<void> | void;
  onClose: () => void;
}

interface ExpenseAntFormValues {
  title: string;
  amount: number;
  expenseDate: string;
  category: string;
  vendor_name?: string;
  payment_mode?: string;
}

export function CreateExpenseModal({
  availableUsers,
  form,
  isSubmitting,
  onSubmit,
  onClose,
}: CreateExpenseModalProps) {
  const [antForm] = Form.useForm<ExpenseAntFormValues>();
  const [receiptFile, setReceiptFile] = useState<File | null>(null);

  const handleFinish = async (values: ExpenseAntFormValues) => {
    await onSubmit({
      title: values.title.trim(),
      amount: values.amount,
      expenseDate: values.expenseDate,
      category: values.category,
      vendor_name: values.vendor_name?.trim(),
      payment_mode: values.payment_mode?.trim(),
      receiptFile,
    });
    antForm.resetFields();
    setReceiptFile(null);
  };

  const handleCancel = () => {
    if (isSubmitting) return;
    antForm.resetFields();
    setReceiptFile(null);
    onClose();
  };

  return (
    <Modal
      open
      onCancel={handleCancel}
      width={600}
      centered
      destroyOnHidden
      maskClosable={!isSubmitting}
      styles={{ body: { maxHeight: '72vh', overflowY: 'auto', paddingTop: 12 } }}
      title={
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Receipt size={18} />
          </div>
          <div>
            <div className="text-base font-bold text-slate-900">Record New Expense</div>
            <div className="text-xs font-normal text-slate-500">
              Submit an individual or shared operational expense.
            </div>
          </div>
        </div>
      }
      footer={
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={handleCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="primary" loading={isSubmitting} onClick={() => antForm.submit()}>
            {isSubmitting ? 'Submitting...' : 'Save Expense'}
          </Button>
        </div>
      }>
      <Form
        form={antForm}
        layout="vertical"
        initialValues={{
          expenseDate: new Date().toISOString().split('T')[0],
          category: form.selectedCategory,
        }}
        onFinish={handleFinish}>
        <ExpenseBasicFields
          selectedCategory={form.selectedCategory}
          onCategoryChange={(cat) => {
            form.handleCategoryChange(cat);
            antForm.setFieldValue('category', cat);
          }}
          amountInput={form.amountInput}
          onAmountChange={form.setAmountInput}
          receiptFile={receiptFile}
          onReceiptFileChange={setReceiptFile}
        />

        <SharedExpenseSelector
          isSharedExpense={form.isSharedExpense}
          onSharedExpenseChange={form.setIsSharedExpense}
          availableUsers={availableUsers}
          selectedUserIds={form.selectedUserIds}
          onToggleUser={form.toggleUserSelection}
          onSelectAll={form.handleSelectAllUsers}
          parsedAmount={form.parsedAmount}
          participantCount={form.participantCount}
          splitAmount={form.splitAmount}
        />
      </Form>
    </Modal>
  );
}
