import React from 'react';
import { Button as AntButton } from 'antd';
import type { ButtonProps as AntButtonProps } from 'antd';
import { cn } from '@/utils/cn';
import { resolvePrimeIcon } from '@/utils/primeIcon';

interface ButtonProps extends Omit<AntButtonProps, 'size' | 'type' | 'variant' | 'icon'> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'small' | 'medium' | 'large';
  label?: string;
  icon?: string | React.ReactNode;
  htmlType?: AntButtonProps['htmlType'];
  type?: 'button' | 'submit' | 'reset';
}

const variantMap = {
  primary: 'primary' as const,
  secondary: 'default' as const,
  outline: 'default' as const,
  ghost: 'text' as const,
  danger: 'default' as const,
};

const variantClasses = {
  primary: '',
  secondary:
    '!bg-surface-elevated !border-border-subtle !text-foreground hover:!bg-surface-hover hover:!border-border-strong',
  outline:
    '!bg-surface-elevated !border-border-strong !text-foreground hover:!bg-surface-hover',
  ghost:
    '!bg-transparent !border-transparent !text-muted hover:!bg-surface-hover hover:!text-foreground !shadow-none',
  danger:
    '!bg-error/10 !border-error/30 !text-error hover:!bg-error/15 hover:!border-error/45',
};

const sizeClasses = {
  small: '!h-8 !px-3 !text-xs',
  medium: '!h-9 !px-3.5 !text-[13px]',
  large: '!h-10 !px-4 !text-sm',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'medium',
      className,
      label,
      icon,
      children,
      danger: dangerProp,
      htmlType,
      type,
      ...props
    },
    ref
  ) => {
    const content = children ?? label;
    const resolvedIcon = typeof icon === 'string' ? resolvePrimeIcon(icon) : icon;

    return (
      <AntButton
        ref={ref}
        htmlType={htmlType ?? type}
        type={variantMap[variant]}
        danger={dangerProp}
        icon={resolvedIcon}
        className={cn(
          'transition-colors duration-150 font-semibold flex items-center justify-center gap-2',
          !className?.includes('rounded-') && '!rounded-[10px]',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}>
        {content}
      </AntButton>
    );
  }
);

Button.displayName = 'Button';
