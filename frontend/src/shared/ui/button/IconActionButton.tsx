import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Button } from '@/shared/ui/button/Button';
import { Tooltip } from '@/shared/ui/tooltip/Tooltip';

type IconActionVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface IconActionButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: ReactNode;
  label: string;
  variant?: IconActionVariant;
  tooltipDelayMs?: number;
}

export const IconActionButton = ({
  icon,
  label,
  variant = 'ghost',
  tooltipDelayMs,
  ...buttonProps
}: IconActionButtonProps) => {
  return (
    <Tooltip content={label} delayMs={tooltipDelayMs}>
      <Button
        {...buttonProps}
        variant={variant}
        iconOnly
        startIcon={icon}
        aria-label={label}
      />
    </Tooltip>
  );
};
