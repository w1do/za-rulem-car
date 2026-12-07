import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { useSavePartner } from '@/features/admin-partners/model/use-save-partner';
import { partnerCategoryLabels, partnerCategoryOptions } from '@/shared/config/labels';
import { isHttpUrl } from '@/shared/lib/validation';
import type { AdminPartner, PartnerLink } from '@/shared/api/types/admin';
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
import { Textarea } from '@/shared/ui/textarea';
import { toast } from '@/shared/ui/use-toast';

const emptyLink: PartnerLink = { title: '', url: '' };

function toDateInput(value: string | null | undefined): string {
  return value ? value.slice(0, 10) : '';
}

function parseCoordinate(value: string): number {
  return Number.parseFloat(value.replace(',', '.'));
}

interface PartnerFormDialogProps {
  partner?: AdminPartner;
}

export function PartnerFormDialog({ partner }: PartnerFormDialogProps) {
  const [name, setName] = useState(partner?.name ?? '');
  const [category, setCategory] = useState(partner?.category ?? partnerCategoryOptions[0] ?? '');
  const [address, setAddress] = useState(partner?.address ?? '');
  const [lat, setLat] = useState(partner ? String(partner.lat) : '');
  const [lon, setLon] = useState(partner ? String(partner.lon) : '');
  const [logoUrl, setLogoUrl] = useState(partner?.logo_url ?? '');
  const [description, setDescription] = useState(partner?.description ?? '');
  const [links, setLinks] = useState<PartnerLink[]>(
    partner?.links && partner.links.length > 0 ? partner.links : [{ ...emptyLink }],
  );
  const [startsAt, setStartsAt] = useState(toDateInput(partner?.starts_at));
  const [endsAt, setEndsAt] = useState(toDateInput(partner?.ends_at));
  const [isAd, setIsAd] = useState(partner?.is_ad ?? false);
  const [isActive, setIsActive] = useState(partner?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useSavePartner();

  const isEditing = partner !== undefined;

  const updateLink = (index: number, patch: Partial<PartnerLink>) => {
    setLinks((current) =>
      current.map((link, linkIndex) => (linkIndex === index ? { ...link, ...patch } : link)),
    );
    setErrors((current) => ({ ...current, links: '' }));
  };

  const handleSubmit = async (): Promise<boolean> => {
    const nextErrors: Record<string, string> = {};
    const latNumber = parseCoordinate(lat);
    const lonNumber = parseCoordinate(lon);

    if (name.trim().length < 2) {
      nextErrors.name = 'Укажите название партнёра';
    }
    if (!category) {
      nextErrors.category = 'Выберите категорию';
    }
    if (address.trim().length < 3) {
      nextErrors.address = 'Укажите адрес';
    }
    if (!Number.isFinite(latNumber) || latNumber < -90 || latNumber > 90) {
      nextErrors.lat = 'Широта от -90 до 90';
    }
    if (!Number.isFinite(lonNumber) || lonNumber < -180 || lonNumber > 180) {
      nextErrors.lon = 'Долгота от -180 до 180';
    }
    if (logoUrl.trim() !== '' && !isHttpUrl(logoUrl)) {
      nextErrors.logo_url = 'Ссылка должна начинаться с https://';
    }
    if (startsAt && endsAt && endsAt < startsAt) {
      nextErrors.period = 'Дата окончания раньше даты начала';
    }

    const filledLinks = links.filter(
      (link) => link.title.trim() !== '' || link.url.trim() !== '',
    );
    if (filledLinks.some((link) => link.title.trim() === '' || !isHttpUrl(link.url))) {
      nextErrors.links = 'У каждой ссылки нужны название и адрес https://';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return false;
    }

    await mutation.mutateAsync({
      partnerId: partner?.id,
      payload: {
        name: name.trim(),
        category,
        address: address.trim(),
        lat: latNumber,
        lon: lonNumber,
        description: description.trim() || undefined,
        logo_url: logoUrl.trim() || undefined,
        links: filledLinks.map((link) => ({ title: link.title.trim(), url: link.url.trim() })),
        starts_at: startsAt || undefined,
        ends_at: endsAt || undefined,
        is_ad: isAd,
        is_active: isActive,
      },
    });
    toast({ variant: 'success', title: isEditing ? 'Карточка обновлена' : 'Партнёр добавлен' });
    return true;
  };

  return (
    <FormDialog
      trigger={
        isEditing ? (
          <Button variant="ghost" size="icon" className="size-8" aria-label="Изменить партнёра" title="Изменить партнёра">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" />
            Добавить партнёра
          </Button>
        )
      }
      title={isEditing ? `Партнёр «${partner.name}»` : 'Новый партнёр'}
      description="Полная карточка: категория, адрес, координаты, логотип, ссылки и период показа."
      submitLabel={isEditing ? 'Сохранить карточку' : 'Добавить партнёра'}
      onSubmit={handleSubmit}
      contentClassName="sm:max-w-2xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Название" htmlFor="partner-name" required error={errors.name}>
          <Input
            id="partner-name"
            value={name}
            placeholder="Топливные карты «Драйв»"
            onChange={(event) => {
              setName(event.target.value);
              setErrors((current) => ({ ...current, name: '' }));
            }}
          />
        </FormField>
        <FormField label="Категория" htmlFor="partner-category" required error={errors.category}>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger id="partner-category">
              <SelectValue placeholder="Выберите категорию" />
            </SelectTrigger>
            <SelectContent>
              {partnerCategoryOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {partnerCategoryLabels[option] ?? option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField label="Адрес" htmlFor="partner-address" required error={errors.address}>
        <Input
          id="partner-address"
          value={address}
          placeholder="Москва, Ленинградский проспект, 1"
          onChange={(event) => {
            setAddress(event.target.value);
            setErrors((current) => ({ ...current, address: '' }));
          }}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Широта" htmlFor="partner-lat" required error={errors.lat}>
          <Input
            id="partner-lat"
            inputMode="decimal"
            value={lat}
            placeholder="55.7558"
            onChange={(event) => {
              setLat(event.target.value);
              setErrors((current) => ({ ...current, lat: '' }));
            }}
          />
        </FormField>
        <FormField label="Долгота" htmlFor="partner-lon" required error={errors.lon}>
          <Input
            id="partner-lon"
            inputMode="decimal"
            value={lon}
            placeholder="37.6173"
            onChange={(event) => {
              setLon(event.target.value);
              setErrors((current) => ({ ...current, lon: '' }));
            }}
          />
        </FormField>
      </div>

      <FormField label="Логотип" htmlFor="partner-logo" error={errors.logo_url}>
        <Input
          id="partner-logo"
          value={logoUrl}
          placeholder="https://cdn.example.com/logo.png"
          onChange={(event) => {
            setLogoUrl(event.target.value);
            setErrors((current) => ({ ...current, logo_url: '' }));
          }}
        />
      </FormField>

      <FormField label="Описание" htmlFor="partner-description">
        <Textarea
          id="partner-description"
          value={description}
          rows={2}
          placeholder="Коротко о предложении и условиях"
          onChange={(event) => setDescription(event.target.value)}
        />
      </FormField>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Партнёрские ссылки</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLinks((current) => [...current, { ...emptyLink }])}
          >
            <Plus className="size-4" />
            Добавить
          </Button>
        </div>
        {links.map((link, index) => (
          <div key={index} className="flex flex-col gap-2 rounded-lg border border-border/60 p-3 sm:flex-row">
            <Input
              className="sm:w-44"
              placeholder="Название"
              value={link.title}
              onChange={(event) => updateLink(index, { title: event.target.value })}
            />
            <Input
              placeholder="https://partner.example.com/offer"
              value={link.url}
              onChange={(event) => updateLink(index, { url: event.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Удалить ссылку"
              disabled={links.length === 1}
              onClick={() => setLinks((current) => current.filter((_, linkIndex) => linkIndex !== index))}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ))}
        {errors.links ? (
          <p className="text-xs text-destructive">{errors.links}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Переходы по ссылкам учитываются в статистике партнёра.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Показ с" htmlFor="partner-start">
          <Input
            id="partner-start"
            type="date"
            value={startsAt}
            onChange={(event) => {
              setStartsAt(event.target.value);
              setErrors((current) => ({ ...current, period: '' }));
            }}
          />
        </FormField>
        <FormField label="Показ по" htmlFor="partner-end" error={errors.period}>
          <Input
            id="partner-end"
            type="date"
            value={endsAt}
            onChange={(event) => {
              setEndsAt(event.target.value);
              setErrors((current) => ({ ...current, period: '' }));
            }}
          />
        </FormField>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">Рекламная карточка</p>
            <p className="text-xs text-muted-foreground">На сайте будет пометка «Реклама»</p>
          </div>
          <Switch checked={isAd} onCheckedChange={setIsAd} />
        </div>
        <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2.5">
          <div>
            <p className="text-sm font-medium">Активна</p>
            <p className="text-xs text-muted-foreground">Скрытые карточки не показываются клиентам</p>
          </div>
          <Switch checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </div>
    </FormDialog>
  );
}
