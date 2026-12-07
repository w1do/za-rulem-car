import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { useUpdateUserRoles } from '@/features/admin-users/model/use-admin-user-mutations';
import { roleLabels, roleOptions } from '@/shared/config/labels';
import { cn } from '@/shared/lib/utils';
import type { AdminUser } from '@/shared/api/types/admin';
import type { UserRole } from '@/shared/api/types/auth';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { toast } from '@/shared/ui/use-toast';

export function UserRolesDialog({ user }: { user: AdminUser }) {
  const [roles, setRoles] = useState<UserRole[]>(user.roles);
  const [error, setError] = useState<string | null>(null);
  const mutation = useUpdateUserRoles();

  const toggleRole = (role: UserRole) => {
    setError(null);
    setRoles((current) =>
      current.includes(role) ? current.filter((item) => item !== role) : [...current, role],
    );
  };

  return (
    <FormDialog
      trigger={
        <Button variant="ghost" size="icon" className="size-8" aria-label="Роли" title="Роли">
          <ShieldCheck className="size-4" />
        </Button>
      }
      title={`Роли пользователя ${user.email}`}
      description="Роли определяют доступ к кабинетам и админке. Изменения вступают в силу при следующем запросе."
      submitLabel="Сохранить роли"
      onSubmit={async () => {
        if (roles.length === 0) {
          setError('Оставьте хотя бы одну роль');
          return false;
        }
        setError(null);
        await mutation.mutateAsync({ userId: user.id, roles });
        toast({ variant: 'success', title: 'Роли обновлены' });
        return true;
      }}
    >
      <div className="space-y-2">
        <span className="text-sm font-medium">Роли</span>
        <div className="flex flex-wrap gap-2">
          {roleOptions.map((role) => {
            const isSelected = roles.includes(role);
            return (
              <button
                key={role}
                type="button"
                onClick={() => toggleRole(role)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                  isSelected
                    ? 'border-primary/50 bg-primary/15 text-primary'
                    : 'border-border bg-surface/60 text-muted-foreground hover:text-foreground',
                )}
              >
                {roleLabels[role]}
              </button>
            );
          })}
        </div>
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </div>
    </FormDialog>
  );
}
