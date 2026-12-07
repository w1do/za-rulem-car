import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';

import { useSaveBanner } from '@/features/admin-banners/model/use-save-banner';
import { bannerPlacementLabels, bannerPlacementOptions } from '@/shared/config/labels';
import { isHttpUrl } from '@/shared/lib/validation';
import type { AdminBanner } from '@/shared/api/types/admin';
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
  const [placement, setPlacement] = useState(banner?.placement ?? bannerPlacementOptions[0] ?? 'home');
  const [imageUrl, setImageUrl] = useState(banner?.image_url ?? '');
  const [targetUrl, setTargetUrl] = useState(banner?.target_url ?? '');
  const [startsAt, setStartsAt] = useState(toDateInput(banner?.starts_at));
  const [endsAt, setEndsAt] = useState(toDateInput(banner?.ends_at));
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
    if (imageUrl.trim() !== '' && !isHttpUrl(imageUrl)) {
      nextErrors.image_url = 'Ссылка должна начинаться с https://';
    }
    if (targetUrl.trim() !== '' && !isHttpUrl(targetUrl)) {
      nextErrors.target_url = 'Ссылка должна начинаться с https://';
    }
    if (startsAt && endsAt && endsAt < startsAt) {
      nextErrors.period = 'Дата окончания раньше даты начала';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return false;
    }
    await mutation.mutateAsync({
      bannerId: banner?.id,
      payload: {
        title: title.trim(),
        placement,
        image_url: imageUrl.trim() || undefined,
        target_url: targetUrl.trim() || undefined,
        starts_at: startsAt || undefined,
        ends_at: endsAt || undefined,
        is_active: isActive,
      },
    });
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
        <Select value={placement} onValueChange={setPlacement}>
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

      <FormField label="Ссылка на изображение" htmlFor="banner-image" error={errors.image_url}>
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

      <FormField label="Ссылка перехода" htmlFor="banner-target" error={errors.target_url}>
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
        <FormField label="Показ с" htmlFor="banner-start">
          <Input
            id="banner-start"
            type="date"
            value={startsAt}
            onChange={(event) => {
              setStartsAt(event.target.value);
              setErrors((current) => ({ ...current, period: '' }));
            }}
          />
        </FormField>
        <FormField label="Показ по" htmlFor="banner-end" error={errors.period}>
          <Input
            id="banner-end"
            type="date"
            value={endsAt}
            onChange={(event) => {
              setEndsAt(event.target.value);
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
