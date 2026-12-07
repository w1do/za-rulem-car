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

const emptyLink: PartnerLink = { title: '', target_url: '' };

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,127}$/;

function parseCoordinate(value: string): number {
  return Number.parseFloat(value.replace(',', '.'));
}

interface PartnerFormDialogProps {
  partner?: AdminPartner;
}

export function PartnerFormDialog({ partner }: PartnerFormDialogProps) {
  const [name, setName] = useState(partner?.name ?? '');
  const [slug, setSlug] = useState(partner?.slug ?? '');
  const [category, setCategory] = useState(partner?.category ?? partnerCategoryOptions[0] ?? '');
  const [address, setAddress] = useState(partner?.address ?? '');
  const [lat, setLat] = useState(partner ? String(partner.lat) : '');
  const [lon, setLon] = useState(partner ? String(partner.lon) : '');
  const [logoUrl, setLogoUrl] = useState(partner?.logo_url ?? '');
  const [description, setDescription] = useState(partner?.description ?? '');
  const [links, setLinks] = useState<PartnerLink[]>(
    partner?.links && partner.links.length > 0 ? partner.links : [{ ...emptyLink }],
  );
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
    if (!isEditing && !SLUG_PATTERN.test(slug.trim())) {
      nextErrors.slug = 'Латиница, цифры и дефис — от 2 до 128 символов';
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

    const filledLinks = links.filter(
      (link) => link.title.trim() !== '' || link.target_url.trim() !== '',
    );
    if (filledLinks.some((link) => link.title.trim() === '' || !isHttpUrl(link.target_url))) {
      nextErrors.links = 'У каждой ссылки нужны название и адрес https://';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return false;
    }

    const linksPayload = filledLinks.map((link) => ({
      title: link.title.trim(),
      target_url: link.target_url.trim(),
    }));

    await mutation.mutateAsync(
      isEditing
        ? {
            partnerId: partner.id,
            payload: {
              name: name.trim(),
              category,
              address: address.trim(),
              lat: latNumber,
              lon: lonNumber,
              description: description.trim() || undefined,
              logo_url: logoUrl.trim() || undefined,
              links: linksPayload,
              is_ad: isAd,
              is_active: isActive,
            },
          }
        : {
            payload: {
              slug: slug.trim(),
              name: name.trim(),
              category,
              address: address.trim(),
              lat: latNumber,
              lon: lonNumber,
              description: description.trim() || undefined,
              logo_url: logoUrl.trim() || undefined,
              links: linksPayload,
              is_ad: isAd,
              is_active: isActive,
            },
          },
    );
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
      description="Полная карточка: категория, адрес, координаты, логотип и партнёрские ссылки."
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
        <FormField
          label="Адрес карточки"
          htmlFor="partner-slug"
          required
          hint="Латиница: fuel-cards"
          error={errors.slug}
        >
          <Input
            id="partner-slug"
            value={slug}
            disabled={isEditing}
            placeholder="fuel-cards"
            onChange={(event) => {
              setSlug(event.target.value);
              setErrors((current) => ({ ...current, slug: '' }));
            }}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>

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
              value={link.target_url}
              onChange={(event) => updateLink(index, { target_url: event.target.value })}
            />
            {link.clicks !== undefined ? (
              <span className="whitespace-nowrap self-center text-xs text-muted-foreground">
                {link.clicks} перех.
              </span>
            ) : null}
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
