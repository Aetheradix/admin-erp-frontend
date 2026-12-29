import { Row, Col } from 'antd';
import { FolderKanban, AlertTriangle } from 'lucide-react';
import { PROJECT_STATUS_CONFIG, normalizeProjectStatus } from '@/config/projectModule';
import { StatCard } from './StatCard';

interface ProjectStatsGridProps {
  stats: {
    total: number;
    statusCounts: Record<string, number>;
    overdue: number;
  };
  statusFilter: string;
  onToggleFilter: (key: string) => void;
}

export function ProjectStatsGrid({
  stats,
  statusFilter,
  onToggleFilter,
}: ProjectStatsGridProps) {
  const statCards = [
    {
      key: 'all',
      label: 'All Projects',
      value: stats.total,
      icon: <FolderKanban size={16} />,
      color: '#6366f1',
      accent: '#6366f1',
    },
    ...PROJECT_STATUS_CONFIG.statuses.map((status) => ({
      key: normalizeProjectStatus(status.value),
      label: status.label,
      value: stats.statusCounts[status.value] || 0,
      icon: <status.icon size={16} />,
      color: status.statColor,
      accent: status.statColor,
    })),
    {
      key: 'overdue',
      label: 'Overdue',
      value: stats.overdue,
      icon: <AlertTriangle size={16} />,
      color: '#ef4444',
      accent: '#ef4444',
    },
  ];

  return (
    <Row gutter={[12, 12]}>
      {statCards.map((card) => (
        <Col xs={12} sm={8} lg={4} key={card.key}>
          <StatCard
            label={card.label}
            value={card.value}
            icon={card.icon}
            color={card.color}
            accent={card.accent}
            active={statusFilter === card.key}
            onClick={() => onToggleFilter(card.key)}
          />
        </Col>
      ))}
    </Row>
  );
}
