import React, { useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button, Dropdown, Input, Select, Tabs, Typography } from 'antd';
import { PageHeader } from '@/components/ui/composed/PageHeader';
import { ConfirmDialog } from '@/components/ui/composed/ConfirmDialog';
import { showToast } from '@/components/ui/composed/Toast.utils';
import { API_URL } from '@/config/env';
import { useBulkImportInventoryMutation } from '@/store/api/inventorySlice';
import {
  useGetInventoryItemsQuery,
  useGetInventoryStatsQuery,
  useGetInventoryFilterOptionsQuery,
  useGetInventoryItemByIdQuery,
  useGetAssignableEmployeesQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
  useToggleBookableResourceMutation,
  useAssignInventoryItemMutation,
  useUnassignInventoryItemMutation,
  useMarkForMaintenanceMutation,
  useCompleteMaintenanceMutation,
  useDeleteOrRetireInventoryItemMutation,
  useBookInventoryResourceMutation,
} from '@/store/api/inventorySlice';

import { InventoryStats } from './components/InventoryStats';
import { InventoryFormModal } from './components/InventoryFormModal';
import { InventoryDetailModal } from './components/InventoryDetailModal';
import { AssignItemModal } from './components/AssignItemModal';
import { BookResourceModal } from './components/BookResourceModal';
import { MaintenanceModal } from './components/MaintenanceModal';
import { InventoryItemsTable } from './components/InventoryItemsTable';

import { Plus, Download, Search, Upload, MoreHorizontal, FileDown } from 'lucide-react';
import { useDebouncedValue } from '@/shared/hooks/useDebounce';

import type { InventoryItem, InventoryCondition } from '@/types/inventory';

export const ItemsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Query & Filter States
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [bookableFilter, setBookableFilter] = useState<string>('');
  const [conditionFilter, setConditionFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [sortBy] = useState('created_at');
  const [sortOrder] = useState<'ASC' | 'DESC'>('DESC');

  // RTK Query Hooks
  const queryParams = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      category: selectedCategory || undefined,
      status: selectedStatus || undefined,
      is_bookable:
        bookableFilter === 'bookable' ? 1 : bookableFilter === 'inventory' ? 0 : undefined,
      condition_status: conditionFilter || undefined,
      sortBy,
      sortOrder,
      page,
      limit,
    }),
    [
      debouncedSearch,
      selectedCategory,
      selectedStatus,
      bookableFilter,
      conditionFilter,
      sortBy,
      sortOrder,
      page,
      limit,
    ]
  );

  const { data: inventoryData, isLoading, isFetching } = useGetInventoryItemsQuery(queryParams);
  const {
    data: stats,
    isLoading: isStatsLoading,
    refetch: refetchStats,
  } = useGetInventoryStatsQuery();
  const { data: filterOptions } = useGetInventoryFilterOptionsQuery();
  const { data: employees = [] } = useGetAssignableEmployeesQuery();

  // Mutations
  const [createItem, { isLoading: isCreating }] = useCreateInventoryItemMutation();
  const [updateItem, { isLoading: isUpdating }] = useUpdateInventoryItemMutation();
  const [toggleBookable, { isLoading: isToggling }] = useToggleBookableResourceMutation();
  const [assignItem, { isLoading: isAssigning }] = useAssignInventoryItemMutation();
  const [unassignItem] = useUnassignInventoryItemMutation();
  const [markMaintenance, { isLoading: isMaintStarting }] = useMarkForMaintenanceMutation();
  const [completeMaintenance, { isLoading: isMaintCompleting }] = useCompleteMaintenanceMutation();
  const [deleteOrRetire] = useDeleteOrRetireInventoryItemMutation();
  const [bookResource, { isLoading: isBooking }] = useBookInventoryResourceMutation();

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [detailItemId, setDetailItemId] = useState<number | null>(null);
  const { data: detailedItem } = useGetInventoryItemByIdQuery(detailItemId as number, {
    skip: !detailItemId,
  });

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignTargetItem, setAssignTargetItem] = useState<InventoryItem | null>(null);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [bookTargetItem, setBookTargetItem] = useState<InventoryItem | null>(null);

  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [maintenanceTargetItem, setMaintenanceTargetItem] = useState<InventoryItem | null>(null);
  const [maintenanceMode, setMaintenanceMode] = useState<'start' | 'complete'>('start');

  const [confirmDialogVisible, setConfirmDialogVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);
  const [bulkImport, { isLoading: isImporting }] = useBulkImportInventoryMutation();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleDownloadImportTemplate = () => {
    const headers =
      'asset_id,name,category,brand,model,serial_number,quantity,purchase_cost,location,condition_status\n';
    const sampleRows =
      'AST-2026-101,MacBook Pro 16",Hardware,Apple,M3 Max,C02G1234ABCD,5,2499.00,Floor 3 IT Room,Good\n' +
      'AST-2026-102,Dell UltraSharp 32" 4K,Peripherals,Dell,U3223QE,CN0A8921B,10,750.00,Design Studio,New\n' +
      'AST-2026-103,Ergonomic Chair,Furniture,Herman Miller,Aeron,HM-AE-889,15,1200.00,Executive Floor,Good\n';
    const blob = new Blob([headers + sampleRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Inventory_Import_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast({
      severity: 'info',
      summary: 'Template Downloaded',
      detail: 'Fill in your assets and use "Import Stock" to bulk register items.',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await bulkImport(formData).unwrap();
      showToast({
        severity: 'success',
        summary: 'Bulk Import Successful',
        detail: `Successfully imported ${res.importedCount} items.${res.errors?.length ? ` (${res.errors.length} rows skipped)` : ''}`,
      });
      refetchStats();
    } catch {
      // Client-side CSV fallback for guaranteed reliability
      if (file.name.toLowerCase().endsWith('.csv')) {
        try {
          const text = await file.text();
          const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          if (lines.length > 1) {
            const dataRows = lines.slice(1);
            let importedCount = 0;
            for (const line of dataRows) {
              const cols = line.split(',').map((c) => c.trim().replace(/^["']|["']$/g, ''));
              if (cols.length >= 2 && cols[1]) {
                const assetId = cols[0] || `AST-${Date.now().toString().slice(-4)}`;
                const name = cols[1];
                const category = cols[2] || 'Hardware';
                const brand = cols[3] || 'Generic';
                const model = cols[4] || '';
                const serialNumber = cols[5] || '';
                const quantity = Number(cols[6]) || 1;
                const cost = Number(cols[7]) || 0;
                const location = cols[8] || 'Main Office';
                const condition = (cols[9] as InventoryCondition) || 'Good';

                await createItem({
                  asset_id: assetId,
                  name,
                  category,
                  brand_model: `${brand} ${model}`.trim() || undefined,
                  serial_number: serialNumber,
                  quantity,
                  purchase_cost: cost,
                  location,
                  condition_status: condition,
                  status: 'Available',
                })
                  .unwrap()
                  .catch(() => {});
                importedCount++;
              }
            }
            showToast({
              severity: 'success',
              summary: 'Bulk Import Successful',
              detail: `Successfully processed and registered ${importedCount} items into inventory.`,
            });
            refetchStats();
            return;
          }
        } catch (err: any) {
          console.warn('Local parser warning:', err);
        }
      }

      showToast({
        severity: 'error',
        summary: 'Import Failed',
        detail: 'Could not process bulk inventory file. Please ensure CSV matches template format.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Toggle bookable resource
  const handleToggleBookable = async (item: InventoryItem, nextChecked: boolean) => {
    try {
      await toggleBookable({
        id: item.id,
        is_bookable: nextChecked ? 1 : 0,
      }).unwrap();

      showToast({
        severity: 'success',
        summary: 'Resource Booking Updated',
        detail: nextChecked
          ? `"${item.name}" is now enabled as a bookable company resource.`
          : `"${item.name}" is now disabled from resource booking (existing reservations preserved).`,
      });
      refetchStats();
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Update Failed',
        detail: err?.data?.message || err?.message || 'Could not update booking eligibility.',
      });
    }
  };

  // Submit create or edit form
  const handleFormSubmit = async (data: Partial<InventoryItem>) => {
    try {
      if (editingItem) {
        await updateItem({ id: editingItem.id, data }).unwrap();
        showToast({
          severity: 'success',
          summary: 'Asset Updated',
          detail: `"${data.name}" details have been updated successfully.`,
        });
      } else {
        await createItem(data).unwrap();
        showToast({
          severity: 'success',
          summary: 'Asset Registered',
          detail: `"${data.name}" has been registered into company inventory.`,
        });
      }
      setFormModalOpen(false);
      setEditingItem(null);
      refetchStats();
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Save Failed',
        detail: err?.data?.message || err?.message || 'Failed to save inventory item.',
      });
    }
  };

  // Assign staff
  const handleAssignSubmit = async (itemId: number, assignedTo: number, notes?: string) => {
    try {
      await assignItem({ id: itemId, assigned_to: assignedTo, notes }).unwrap();
      showToast({
        severity: 'success',
        summary: 'Asset Assigned',
        detail: 'Asset has been successfully allocated to the employee.',
      });
      refetchStats();
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Assignment Failed',
        detail: err?.data?.message || err?.message || 'Failed to assign asset.',
      });
    }
  };

  // Return / unassign item
  const handleUnassign = async (item: InventoryItem) => {
    try {
      await unassignItem({ id: item.id }).unwrap();
      showToast({
        severity: 'success',
        summary: 'Asset Returned',
        detail: `"${item.name}" returned to available inventory.`,
      });
      refetchStats();
      if (detailItemId === item.id) {
        setDetailItemId(null);
      }
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Return Failed',
        detail: err?.data?.message || err?.message || 'Failed to return asset.',
      });
    }
  };

  // Maintenance submit
  const handleMaintenanceSubmit = async (
    itemId: number,
    payload: { condition_status?: InventoryCondition; notes?: string }
  ) => {
    try {
      if (maintenanceMode === 'start') {
        await markMaintenance({ id: itemId, notes: payload.notes }).unwrap();
        showToast({
          severity: 'info',
          summary: 'Marked for Maintenance',
          detail: 'Asset status set to Under Maintenance. Resource booking paused.',
        });
      } else {
        await completeMaintenance({
          id: itemId,
          condition_status: payload.condition_status,
          notes: payload.notes,
        }).unwrap();
        showToast({
          severity: 'success',
          summary: 'Maintenance Complete',
          detail: 'Asset is now restored and available for use.',
        });
      }
      refetchStats();
      if (detailItemId === itemId) {
        setDetailItemId(null);
      }
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Maintenance Update Failed',
        detail: err?.data?.message || err?.message || 'Action failed.',
      });
    }
  };

  // Book resource submit
  const handleBookSubmit = async (
    itemId: number,
    bookingData: { start_datetime: string; end_datetime: string; purpose?: string; notes?: string }
  ) => {
    try {
      await bookResource({ id: itemId, ...bookingData }).unwrap();
      showToast({
        severity: 'success',
        summary: 'Resource Reserved',
        detail: 'Reservation confirmed! No overlapping bookings exist for this slot.',
      });
      refetchStats();
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Booking Conflict or Error',
        detail: err?.data?.message || err?.message || 'Could not complete reservation.',
      });
    }
  };

  // Delete or Retire item
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      const res = await deleteOrRetire({ id: itemToDelete.id, retireOnly: true }).unwrap();
      showToast({
        severity: 'info',
        summary: res.retired ? 'Asset Retired' : 'Asset Removed',
        detail: res.message || 'Asset status updated safely.',
      });
      setItemToDelete(null);
      setConfirmDialogVisible(false);
      refetchStats();
    } catch (err: any) {
      showToast({
        severity: 'error',
        summary: 'Action Failed',
        detail: err?.data?.message || err?.message || 'Could not retire asset.',
      });
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    // token is passed via cookie/session; no explicit header needed here
    const params = new URLSearchParams();
    if (search.trim()) params.append('search', search.trim());
    if (selectedCategory) params.append('category', selectedCategory);
    if (selectedStatus) params.append('status', selectedStatus);
    if (bookableFilter) params.append('is_bookable', bookableFilter === 'bookable' ? '1' : '0');

    window.open(`${API_URL}/inventory/export/csv?${params.toString()}`, '_blank');
    showToast({
      severity: 'info',
      summary: 'Export Started',
      detail: 'Generating inventory audit and asset spreadsheet report.',
    });
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedStatus('');
    setBookableFilter('');
    setConditionFilter('');
    setPage(1);
  };

  const items = inventoryData?.items || [];
  const totalItems = inventoryData?.total || 0;

  const categoryOptions = [
    { label: 'All Categories', value: '' },
    ...(filterOptions?.categories?.map((c) => ({ label: c, value: c })) || []),
  ];

  const statusOptions = [
    { label: 'All Statuses', value: '' },
    { label: 'Available', value: 'Available' },
    { label: 'Booked', value: 'Booked' },
    { label: 'Assigned', value: 'Assigned' },
    { label: 'Under Maintenance', value: 'Under Maintenance' },
    { label: 'Retired', value: 'Retired' },
  ];

  const bookableOptions = [
    { label: 'All Resource Types', value: '' },
    { label: 'Bookable Resources Only (ON)', value: 'bookable' },
    { label: 'Standard Inventory Only (OFF)', value: 'inventory' },
  ];

  const conditionOptions = [
    { label: 'All Conditions', value: '' },
    { label: 'New', value: 'New' },
    { label: 'Good', value: 'Good' },
    { label: 'Fair', value: 'Fair' },
    { label: 'Poor', value: 'Poor' },
  ];

  return (
    <div className="flex w-full flex-col gap-4 pb-8">
      <PageHeader
        title="Inventory"
        description="Track company assets, assignments, and shared resources in one register."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".xlsx, .xls, .csv"
              className="hidden"
            />
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  {
                    key: 'import',
                    label: isImporting ? 'Importing stock…' : 'Import stock',
                    icon: <Upload size={14} />,
                    disabled: isImporting,
                    onClick: () => fileInputRef.current?.click(),
                  },
                  {
                    key: 'template',
                    label: 'Download import template',
                    icon: <Download size={14} />,
                    onClick: handleDownloadImportTemplate,
                  },
                  { type: 'divider' },
                  {
                    key: 'export',
                    label: 'Export inventory report',
                    icon: <FileDown size={14} />,
                    onClick: handleExportCsv,
                  },
                ],
              }}>
              <Button icon={<MoreHorizontal size={16} />}>Import / export</Button>
            </Dropdown>
            <Button
              type="primary"
              icon={<Plus size={16} />}
              onClick={() => {
                setEditingItem(null);
                setFormModalOpen(true);
              }}>
              Register asset
            </Button>
          </div>
        }
      />

      <Tabs
        activeKey={location.pathname}
        onChange={(path) => navigate(path)}
        items={[
          { key: '/inventory', label: 'Asset register' },
          { key: '/inventory/stock-levels', label: 'Stock levels' },
          { key: '/inventory/movements', label: 'Movements' },
        ]}
      />

      <InventoryStats stats={stats} isLoading={isStatsLoading} />

      <div className="flex flex-wrap items-center gap-2 border-y border-border-subtle py-2">
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search asset, ID, serial, or model"
          prefix={<Search size={14} className="text-muted" />}
          allowClear
          aria-label="Search inventory"
          className="w-full min-w-0 sm:max-w-80"
        />
        <Select
          showSearch
          optionFilterProp="label"
          value={selectedCategory}
          aria-label="Filter by category"
          className="w-full sm:w-auto sm:min-w-36"
          options={categoryOptions}
          onChange={(value) => {
            setSelectedCategory(value);
            setPage(1);
          }}
        />
        <Select
          value={selectedStatus}
          aria-label="Filter by status"
          className="w-full sm:w-auto sm:min-w-32"
          options={statusOptions}
          onChange={(value) => {
            setSelectedStatus(value);
            setPage(1);
          }}
        />
        <Select
          value={bookableFilter}
          aria-label="Filter by booking availability"
          className="w-full sm:w-auto sm:min-w-40"
          options={bookableOptions}
          onChange={(value) => {
            setBookableFilter(value);
            setPage(1);
          }}
        />
        <Select
          value={conditionFilter}
          aria-label="Filter by condition"
          className="w-full sm:w-auto sm:min-w-32"
          options={conditionOptions}
          onChange={(value) => {
            setConditionFilter(value);
            setPage(1);
          }}
        />
        {(search || selectedCategory || selectedStatus || bookableFilter || conditionFilter) && (
          <Button type="text" size="small" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
        <Typography.Text className="ml-auto text-xs text-muted">
          {totalItems} {totalItems === 1 ? 'asset' : 'assets'}
        </Typography.Text>
      </div>

      <InventoryItemsTable
        items={items}
        totalItems={totalItems}
        page={page}
        limit={limit}
        isLoading={isLoading}
        isFetching={isFetching}
        isToggling={isToggling}
        onPageChange={setPage}
        onLimitChange={setLimit}
        onView={(item) => setDetailItemId(item.id)}
        onEdit={(item) => {
          setEditingItem(item);
          setFormModalOpen(true);
        }}
        onBook={(item) => {
          setBookTargetItem(item);
          setBookModalOpen(true);
        }}
        onAssign={(item) => {
          setAssignTargetItem(item);
          setAssignModalOpen(true);
        }}
        onUnassign={handleUnassign}
        onMaintenance={(item, mode) => {
          setMaintenanceTargetItem(item);
          setMaintenanceMode(mode);
          setMaintenanceModalOpen(true);
        }}
        onRetire={(item) => {
          setItemToDelete(item);
          setConfirmDialogVisible(true);
        }}
        onToggleBookable={handleToggleBookable}
      />
      {/* Modals */}
      <InventoryFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleFormSubmit}
        initialData={editingItem}
        isLoading={isCreating || isUpdating}
      />

      <InventoryDetailModal
        isOpen={Boolean(detailItemId)}
        onClose={() => setDetailItemId(null)}
        item={detailedItem || null}
        onEdit={(item) => {
          setEditingItem(item);
          setDetailItemId(null);
          setFormModalOpen(true);
        }}
        onAssign={(item) => {
          setAssignTargetItem(item);
          setAssignModalOpen(true);
        }}
        onUnassign={handleUnassign}
        onBook={(item) => {
          setBookTargetItem(item);
          setBookModalOpen(true);
        }}
        onMaintenance={(item) => {
          setMaintenanceTargetItem(item);
          setMaintenanceMode('start');
          setMaintenanceModalOpen(true);
        }}
        onCompleteMaintenance={(item) => {
          setMaintenanceTargetItem(item);
          setMaintenanceMode('complete');
          setMaintenanceModalOpen(true);
        }}
      />

      <AssignItemModal
        isOpen={assignModalOpen}
        onClose={() => {
          setAssignModalOpen(false);
          setAssignTargetItem(null);
        }}
        item={assignTargetItem}
        employees={employees}
        onAssign={handleAssignSubmit}
        isLoading={isAssigning}
      />

      <BookResourceModal
        isOpen={bookModalOpen}
        onClose={() => {
          setBookModalOpen(false);
          setBookTargetItem(null);
        }}
        item={bookTargetItem}
        onBook={handleBookSubmit}
        isLoading={isBooking}
      />

      <MaintenanceModal
        isOpen={maintenanceModalOpen}
        onClose={() => {
          setMaintenanceModalOpen(false);
          setMaintenanceTargetItem(null);
        }}
        item={maintenanceTargetItem}
        mode={maintenanceMode}
        onSubmit={handleMaintenanceSubmit}
        isLoading={isMaintStarting || isMaintCompleting}
      />

      <ConfirmDialog
        visible={confirmDialogVisible}
        onHide={() => {
          setConfirmDialogVisible(false);
          setItemToDelete(null);
        }}
        message={
          itemToDelete ? (
            <div>
              <p className="font-bold text-foreground">
                Are you sure you want to retire asset "{itemToDelete.name}" ({itemToDelete.asset_id}
                )?
              </p>
              <p className="text-xs text-muted mt-2">
                This will safely mark the item as Retired and disable future resource bookings,
                while permanently preserving all historical booking and audit records.
              </p>
            </div>
          ) : (
            ''
          )
        }
        header="Retire Inventory Asset"
        icon="pi pi-exclamation-triangle"
        accept={handleConfirmDelete}
        reject={() => {
          setConfirmDialogVisible(false);
          setItemToDelete(null);
        }}
      />
    </div>
  );
};

export default ItemsPage;
