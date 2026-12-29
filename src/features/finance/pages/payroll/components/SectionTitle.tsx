import React from 'react';
import { Typography } from 'antd';
import type { SectionTitleProps } from '../types';

const { Text, Title } = Typography;

const SectionTitle: React.FC<SectionTitleProps> = ({ icon, title, description }) => (
  <div className="flex items-center gap-2.5 pb-2 border-b border-border-subtle">
    <div className="p-2 bg-primary/10 text-primary rounded-xl">{icon}</div>
    <div>
      <Title level={5} style={{ margin: 0, fontSize: 15 }}>
        {title}
      </Title>
      <Text type="secondary" style={{ fontSize: 12 }}>
        {description}
      </Text>
    </div>
  </div>
);

export { SectionTitle };
