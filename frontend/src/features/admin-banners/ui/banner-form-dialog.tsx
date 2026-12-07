import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { useSaveBanner } from '@/features/admin-banners/model/use-save-banner';
import { bannerPlacementLabels, bannerPlacementOptions } from '@/shared/config/labels';
import { isHttpUrl } from '@/shared/lib/validation';
import type { AdminBanner } from '@/shared/api/types/admin';
import type { BannerPlacement } from '@/shared/api/types/catalog';
import { Button } from '@/shared/ui/button';
import { FormDialog } from '@/shared/ui/form-dialog';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { Switch } from '@/shared/ui/switch';
import { toast } from '@/shared/ui/use-toast';

function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

interface BannerFormDialogProps {
  banner?: AdminBanner;
}

export function BannerFormDialog({ banner }: BannerFormDialogProps) {
  const [title, setTitle] = useState(banner?.title ?? '');
  const [placement, setPlacement] = useState<BannerPlacement>(
    banner?.placement ?? 'home',
  );
  const [imageUrl, setImageUrl] = useState(banner?.image_url ?? '');
  const [targetUrl, setTargetUrl] = useState(banner?.target_url ?? '');
  const [validFrom, setValidFrom] = useState(toDateInput(banner?.valid_from));
  const [validTo, setValidTo] = useState(toDateInput(banner?.valid_to));
  const [isActive, setIsActive] = useState(banner?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useSaveBanner();

  const isEditing = banner !== undefined;

  const handleSubmit = async (): Promise<boolean> => {
    const nextErrors: Record<string, string> = {};
    if (title.trim().length < 2) {
      nextErrors.title = 'Укажите заголовок баннера';
    }
    if (!placement) {
      nextErrors.placement = 'Выберите место показа';
    }
    if (!isHttpUrl(imageUrl)) {
      nextErrors.image_url = 'Ссылка должна начинаться с https://';
    }
    if (!isHttpUrl(targetUrl)) {
      nextErrors.target_url = 'Ссылка должна начинаться с https://';
    }
    if (validFrom && validTo && validTo < validFrom) {
      nextErrors.period = 'Дата окончания раньше даты начала';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return false;
    }

    const payload = {
      title: title.trim(),
      placement,
      image_url: imageUrl.trim(),
      target_url: targetUrl.trim(),
      valid_from: validFrom || undefined,
      valid_to: validTo || undefined,
      is_active: isActive,
    };

    await mutation.mutateAsync(
      isEditing ? { bannerId: banner.id, payload } : { payload },
    );
    toast({ variant: 'success', title: isEditing ? 'Баннер обновлён' : 'Баннер создан' });
    return true;
  };

  return (
    <FormDialog
      trigger={
        isEditing ? (
          <Button variant="ghost" size="icon" className="size-8" aria-label="Изменить баннер" title="Изменить баннер">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Добавить баннер
          </Button>
        )
      }
      title={isEditing ? `Баннер «${banner.title}»` : 'Новый баннер'}
      description="Баннер показывается на выбранном месте в период показа. По окончании периода блок скрывается."
      submitLabel={isEditing ? 'Сохранить баннер' : 'Создать баннер'}
      onSubmit={handleSubmit}
    >
      <FormField label="Заголовок" htmlFor="banner-title" required error={errors.title}>
        <Input
          id="banner-title"
          value={title}
          placeholder="Топливная карта с кэшбэком"
          onChange={(event) => {
            setTitle(event.target.value);
            setErrors((current) => ({ ...current, title: '' }));
          }}
        />
      </FormField>

      <FormField label="Место показа" htmlFor="banner-placement" required error={errors.placement}>
        <Select value={placement} onValueChange={(value) => setPlacement(value as BannerPlacement)}>
          <SelectTrigger id="banner-placement">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {bannerPlacementOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {bannerPlacementLabels[option] ?? option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>

      <FormField label="Ссылка на изображение" htmlFor="banner-image" required error={errors.image_url}>
        <Input
          id="banner-image"
          value={imageUrl}
          placeholder="https://cdn.example.com/banner.jpg"
          onChange={(event) => {
            setImageUrl(event.target.value);
            setErrors((current) => ({ ...current, image_url: '' }));
          }}
        />
      </FormField>

      <FormField label="Ссылка перехода" htmlFor="banner-target" required error={errors.target_url}>
        <Input
          id="banner-target"
          value={targetUrl}
          placeholder="https://partner.example.com/offer"
          onChange={(event) => {
            setTargetUrl(event.target.value);
            setErrors((current) => ({ ...current, target_url: '' }));
          }}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Показ с" htmlFor="banner-valid-from">
          <Input
            id="banner-valid-from"
            type="date"
            value={validFrom}
            onChange={(event) => {
              setValidFrom(event.target.value);
              setErrors((current) => ({ ...current, period: '' }));
            }}
          />
        </FormField>
        <FormField label="Показ по" htmlFor="banner-valid-to" error={errors.period}>
          <Input
            id="banner-valid-to"
            type="date"
            value={validTo}
            onChange={(event) => {
              setValidTo(event.target.value);
              setErrors((current) => ({ ...current, period: '' }));
            }}
          />
        </FormField>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5">
        <div>
          <p className="text-sm font-medium">Баннер активен</p>
          <p className="text-xs text-muted-foreground">Неактивные баннеры не показываются на сайте</p>
        </div>
        <Switch checked={isActive} onCheckedChange={setIsActive} />
      </div>
    </FormDialog>
  );
}
