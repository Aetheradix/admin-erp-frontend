import { useMemo, useState } from 'react';
import {
  Card,
  Button,
  Input,
  Tag,
  Skeleton,
  Popconfirm,
  Tooltip,
  Empty,
  Alert,
  message,
} from 'antd';
import {
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  Search,
  Link2,
  Globe,
  Copy,
  Check,
} from 'lucide-react';
import {
  useGetProjectQuickLinksQuery,
  useDeleteProjectQuickLinkMutation,
  type BackendProjectQuickLink,
} from '@/store/api/projectApiSlice';
import { QuickLinkAvatar } from '@/components/projects/QuickLinkAvatar';
import { formatShortQuickLinkUrl, getQuickLinkCategoryColor } from '@/utils/quickLinks';
import { QuickLinkModal } from '../modals/QuickLinkModal';
import { AssigneeAvatar } from '@/components/projects/AssigneeAvatar';

interface QuickLinksTabProps {
  projectId: number;
  canManageLinks?: boolean;
}

export function QuickLinksTab({ projectId, canManageLinks = true }: QuickLinksTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<BackendProjectQuickLink | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const {
    data: links = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetProjectQuickLinksQuery(projectId, {
    skip: !projectId || isNaN(projectId),
  });

  const [deleteQuickLink, { isLoading: deleting }] = useDeleteProjectQuickLinkMutation();

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    links.forEach((link) => {
      const cat = (link.category || 'Other').trim();
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [links]);

  const filteredLinks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return links.filter((link) => {
      if (selectedCategory !== 'ALL' && (link.category || 'Other') !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        link.name.toLowerCase().includes(q) ||
        link.url.toLowerCase().includes(q) ||
        (link.description || '').toLowerCase().includes(q) ||
        (link.category || '').toLowerCase().includes(q)
      );
    });
  }, [links, searchTerm, selectedCategory]);

  const handleOpenAdd = () => {
    setEditingLink(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (link: BackendProjectQuickLink) => {
    setEditingLink(link);
    setModalOpen(true);
  };

  const handleDelete = async (link: BackendProjectQuickLink) => {
    try {
      await deleteQuickLink({ projectId, linkId: link.id }).unwrap();
      message.success(`Removed "${link.name}"`);
    } catch (err: unknown) {
      const errMsg =
        (err as { data?: { message?: string } })?.data?.message ||
        'Failed to delete quick link';
      message.error(errMsg);
    }
  };

  const handleCopyUrl = async (link: BackendProjectQuickLink) => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedId(link.id);
      message.success('URL copied to clipboard');
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === link.id ? null : curr));
      }, 1500);
    } catch {
      message.error('Could not copy URL');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls Card */}
      <Card
        className="rounded-2xl border-border-subtle bg-card shadow-xs"
        styles={{ body: { padding: '20px' } }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Link2 size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-foreground m-0">Quick Links</h3>
                <Tag className="rounded-full text-[11px] font-bold m-0" color="blue">
                  {links.length}
                </Tag>
              </div>
              <p className="text-xs text-muted m-0 mt-0.5">
                Centralized external tools, repositories, designs, and shared resources for this project.
              </p>
            </div>
          </div>

          {canManageLinks && (
            <Button
              type="primary"
              icon={<Plus size={14} />}
              onClick={handleOpenAdd}
              className="rounded-xl font-bold text-xs shadow-xs shrink-0">
              + Add Link
            </Button>
          )}
        </div>

        {links.length > 0 && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mt-4 pt-4 border-t border-border-subtle">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-subtle text-muted border-border-subtle hover:text-foreground'
                }`}>
                All ({links.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    selectedCategory === cat.name
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface-subtle text-muted border-border-subtle hover:text-foreground'
                  }`}>
                  {cat.name} ({cat.count})
                </button>
              ))}
            </div>

            <Input
              allowClear
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              prefix={<Search size={14} className="text-muted" />}
              placeholder="Search links by name, domain, category..."
              className="w-full md:w-72 rounded-xl"
            />
          </div>
        )}
      </Card>

      {/* Error State */}
      {isError && (
        <Alert
          type="error"
          showIcon
          message="Could not load project quick links"
          action={
            <Button size="small" onClick={() => refetch()}>
              Retry
            </Button>
          }
          className="rounded-2xl"
        />
      )}

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="rounded-2xl border-border-subtle bg-card shadow-xs">
              <Skeleton active avatar paragraph={{ rows: 2 }} />
            </Card>
          ))}
        </div>
      ) : links.length === 0 ? (
        /* Empty State */
        <Card className="rounded-2xl border-border-subtle bg-card shadow-xs">
          <div className="py-10 flex flex-col items-center justify-center text-center">
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                <div className="space-y-1">
                  <div className="text-sm font-bold text-foreground">
                    No quick links added yet
                  </div>
                  <div className="text-xs text-muted max-w-md">
                    Save external resources like design boards, repositories, docs, or dashboards so
                    the team can open them with one click.
                  </div>
                </div>
              }>
              {canManageLinks && (
                <Button
                  type="primary"
                  icon={<Plus size={14} />}
                  onClick={handleOpenAdd}
                  className="rounded-xl font-bold text-xs mt-2">
                  Add your first link
                </Button>
              )}
            </Empty>
          </div>
        </Card>
      ) : filteredLinks.length === 0 ? (
        <Card className="rounded-2xl border-border-subtle bg-card shadow-xs">
          <div className="py-8 text-center space-y-2">
            <div className="text-sm font-bold text-foreground">
              No quick links match your filter
            </div>
            <Button
              size="small"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
              }}
              className="rounded-xl">
              Clear filters
            </Button>
          </div>
        </Card>
      ) : (
        /* Responsive Link Card Grid */
        <div
          className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity ${
            isFetching ? 'opacity-80' : 'opacity-100'
          }`}>
          {filteredLinks.map((link) => {
            const { display: shortUrl } = formatShortQuickLinkUrl(link.url);
            return (
              <Card
                key={link.id}
                className="rounded-2xl border-border-subtle bg-card shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-200 flex flex-col"
                styles={{
                  body: {
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                  },
                }}>
                {/* Top Row: Icon + Name + Category */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <QuickLinkAvatar
                      name={link.name}
                      url={link.url}
                      faviconUrl={link.favicon_url}
                      customIcon={link.custom_icon}
                      size="md"
                    />
                    <div className="min-w-0">
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-black text-foreground hover:text-primary transition-colors block truncate">
                        {link.name}
                      </a>
                      <Tooltip title={link.url}>
                        <div className="flex items-center gap-1 text-[11px] text-muted truncate mt-0.5">
                          <Globe size={11} className="shrink-0" />
                          <span className="truncate">{shortUrl}</span>
                        </div>
                      </Tooltip>
                    </div>
                  </div>

                  <Tag
                    color={getQuickLinkCategoryColor(link.category)}
                    className="text-[10px] font-bold uppercase m-0 shrink-0 rounded-md">
                    {link.category || 'Other'}
                  </Tag>
                </div>

                {/* Optional Description */}
                {link.description ? (
                  <p className="text-xs text-muted mt-3 mb-0 line-clamp-2 leading-relaxed">
                    {link.description}
                  </p>
                ) : (
                  <p className="text-xs text-muted/60 italic mt-3 mb-0">
                    No description added.
                  </p>
                )}

                {/* Bottom Action Footer */}
                <div className="mt-auto pt-4 border-t border-border-subtle flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-muted">
                    {link.created_by_name && (
                      <AssigneeAvatar
                        name={link.created_by_name}
                        imageUrl={link.created_by_image || undefined}
                        size={18}
                        showName
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Tooltip title="Copy URL">
                      <Button
                        size="small"
                        type="text"
                        icon={
                          copiedId === link.id ? (
                            <Check size={13} className="text-emerald-500" />
                          ) : (
                            <Copy size={13} />
                          )
                        }
                        onClick={() => handleCopyUrl(link)}
                        className="rounded-lg"
                        aria-label="Copy link URL"
                      />
                    </Tooltip>

                    {canManageLinks && (
                      <>
                        <Tooltip title="Edit link">
                          <Button
                            size="small"
                            type="text"
                            icon={<Pencil size={13} />}
                            onClick={() => handleOpenEdit(link)}
                            className="rounded-lg"
                            aria-label="Edit link"
                          />
                        </Tooltip>
                        <Popconfirm
                          title="Delete quick link?"
                          description={`Remove "${link.name}" from this project?`}
                          okText="Delete"
                          okButtonProps={{ danger: true, loading: deleting }}
                          onConfirm={() => handleDelete(link)}>
                          <Tooltip title="Delete link">
                            <Button
                              size="small"
                              type="text"
                              danger
                              icon={<Trash2 size={13} />}
                              className="rounded-lg"
                              aria-label="Delete link"
                            />
                          </Tooltip>
                        </Popconfirm>
                      </>
                    )}

                    <Button
                      size="small"
                      type="primary"
                      ghost
                      icon={<ExternalLink size={12} />}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg text-xs font-bold">
                      Open
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Quick Link Modal */}
      <QuickLinkModal
        open={modalOpen}
        projectId={projectId}
        editLink={editingLink}
        existingLinks={links}
        onClose={() => {
          setModalOpen(false);
          setEditingLink(null);
        }}
      />
    </div>
  );
}
