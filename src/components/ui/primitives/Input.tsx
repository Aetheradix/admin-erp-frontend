import React from 'react';
import { Input as AntInput } from 'antd';
import type { InputProps as AntInputProps } from 'antd';
import { cn } from '@/utils/cn';

export const Input = React.forwardRef<unknown, AntInputProps>(({ className, ...props }, ref) => {
  return (
    <AntInput
      ref={ref as React.Ref<never>}
      className={cn(
        'w-full h-9 px-3 border-border-subtle rounded-[10px] bg-surface-elevated text-foreground text-[13px]',
        className
      )}
      {...props}
    />
  );
});

Input.displayName = 'Input';
