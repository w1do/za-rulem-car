import { FileCheck2, Loader2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';

import { useSubmitExecutorVerification } from '@/features/executor-profile/model/use-submit-executor-verification';
import { documentKindLabels, verificationStatusLabels } from '@/shared/config/labels';
import { getErrorMessage } from '@/shared/lib/errors';
import { isHttpUrl, isPhone } from '@/shared/lib/validation';
import type { ExecutorProfile, VerificationDocument } from '@/shared/api/types/executor';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FormField } from '@/shared/ui/form-field';
import { Input } from '@/shared/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { toast } from '@/shared/ui/use-toast';

const documentKinds = Object.entries(documentKindLabels);

interface VerificationFormProps {
  profile?: ExecutorProfile;
}

export function VerificationForm({ profile }: VerificationFormProps) {
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [documents, setDocuments] = useState<VerificationDocument[]>([
    { kind: 'passport', url: '' },
  ]);
  const [errors, setErrors] = useState<{ phone?: string; documents?: string }>({});
  const mutation = useSubmitExecutorVerification();

  const status = profile?.verification_status ?? 'none';
  const isLocked = status === 'pending' || status === 'approved';

  const updateDocument = (index: number, patch: Partial<VerificationDocument>) => {
    setDocuments((current) =>
      current.map((document, documentIndex) =>
        documentIndex === index ? { ...document, ...patch } : document,
      ),
    );
    setErrors((current) => ({ ...current, documents: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: { phone?: string; documents?: string } = {};
    if (!isPhone(phone)) {
      nextErrors.phone = 'Укажите телефон для верификации';
    }
    const filledDocuments = documents.filter(
      (document) => document.url.trim() !== '',
    );
    if (filledDocuments.length === 0) {
      nextErrors.documents = 'Добавьте хотя бы один документ со ссылкой';
    } else if (filledDocuments.some((document) => !isHttpUrl(document.url))) {
      nextErrors.documents = 'Ссылки на документы должны начинаться с https://';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }
    try {
      await mutation.mutateAsync({
        phone: phone.trim(),
        documents: filledDocuments.map((document) => ({
          kind: document.kind,
          url: document.url.trim(),
        })),
      });
      toast({
        variant: 'success',
        title: 'Документы отправлены',
        description: 'Верификация занимает до одного рабочего дня.',
      });
    } catch {
      setErrors({});
    }
  };

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-base font-semibold">Верификация</p>
          <p className="text-sm text-muted-foreground">
            Проверенный исполнитель видит полные данные заявок и может откликаться.
          </p>
        </div>
        <Badge variant={status === 'approved' ? 'success' : status === 'rejected' ? 'destructive' : 'secondary'}>
          {verificationStatusLabels[status] ?? status}
        </Badge>
      </div>

      {status === 'pending' ? (
        <Alert
          tone="info"
          className="mb-4"
          title="Документы на проверке"
          description="Мы проверим данные и обновим статус профиля."
        />
      ) : null}
      {status === 'approved' ? (
        <Alert
          tone="success"
          className="mb-4"
          title="Верификация пройдена"
          description="Профиль подтверждён, доступ к откликам открыт."
        />
      ) : null}
      {status === 'rejected' ? (
        <Alert
          tone="destructive"
          className="mb-4"
          title="Верификация отклонена"
          description="Проверьте документы и отправьте заявку повторно."
        />
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Телефон для верификации"
          htmlFor="verification-phone"
          required
          error={errors.phone}
        >
          <Input
            id="verification-phone"
            type="tel"
            inputMode="tel"
            placeholder="+7 900 000-00-00"
            value={phone}
            disabled={isLocked}
            onChange={(event) => {
              setPhone(event.target.value);
              setErrors((current) => ({ ...current, phone: undefined }));
            }}
          />
        </FormField>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">
              Документы <span className="text-primary">*</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isLocked}
              onClick={() =>
                setDocuments((current) => [...current, { kind: 'other', url: '' }])
              }
            >
              <Plus className="size-4" />
              Добавить
            </Button>
          </div>

          {documents.map((document, index) => (
            <div key={index} className="flex flex-col gap-2 rounded-lg border border-border/60 p-3 sm:flex-row">
              <div className="sm:w-52">
                <Select
                  value={document.kind}
                  disabled={isLocked}
                  onValueChange={(value) => updateDocument(index, { kind: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {documentKinds.map(([kind, label]) => (
                      <SelectItem key={kind} value={kind}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Input
                placeholder="https://ссылка-на-документ"
                value={document.url}
                disabled={isLocked}
                onChange={(event) => updateDocument(index, { url: event.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Удалить документ"
                disabled={documents.length === 1 || isLocked}
                onClick={() =>
                  setDocuments((current) => current.filter((_, documentIndex) => documentIndex !== index))
                }
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          {errors.documents ? (
            <p className="text-xs text-destructive">{errors.documents}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Загрузите документы в файловое хранилище и вставьте ссылки.
            </p>
          )}
        </div>

        {mutation.isError ? (
          <Alert
            tone="destructive"
            title="Не удалось отправить документы"
            description={getErrorMessage(mutation.error)}
          />
        ) : null}

        <Button type="submit" disabled={mutation.isPending || isLocked}>
          {mutation.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <FileCheck2 className="size-4" />
          )}
          {status === 'approved'
            ? 'Верификация пройдена'
            : status === 'pending'
              ? 'Документы на проверке'
              : status === 'rejected'
                ? 'Отправить повторно'
                : 'Отправить на проверку'}
        </Button>
      </form>
    </Card>
  );
}
