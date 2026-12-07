export const statusLabels: Record<string, string> = {
  new: 'Новая',
  pending_payment: 'Ожидает оплаты',
  has_responses: 'Есть отклики',
  accepted: 'Исполнитель выбран',
  in_progress: 'В работе',
  completed: 'Выполнена',
  canceled: 'Отменена',
  rejected: 'Отклонена',
  expired: 'Просрочена',
};

export const statusTones: Record<
  string,
  'default' | 'secondary' | 'outline' | 'destructive' | 'success' | 'warning'
> = {
  new: 'default',
  pending_payment: 'warning',
  has_responses: 'warning',
  accepted: 'default',
  in_progress: 'default',
  completed: 'success',
  canceled: 'outline',
  rejected: 'destructive',
  expired: 'destructive',
};

export const responseStatusLabels: Record<string, string> = {
  pending: 'Ожидает решения',
  accepted: 'Выбран',
  rejected: 'Отклонён',
  withdrawn: 'Отозван',
};

export const urgencyDescriptions: Record<string, string> = {
  standard: 'Обычная — исполнители увидят заявку в общей ленте',
  urgent: 'Срочная — заявка выше в ленте и подсвечена',
  critical: 'Критическая — максимальный приоритет и надбавка',
};

export const roleLabels: Record<string, string> = {
  client: 'Клиент',
  executor: 'Исполнитель',
  admin: 'Администратор',
};

export const verificationStatusLabels: Record<string, string> = {
  none: 'Не пройдена',
  pending: 'На проверке',
  approved: 'Подтверждена',
  rejected: 'Отклонена',
};

export const subscriptionStatusLabels: Record<string, string> = {
  active: 'Активна',
  expired: 'Истекла',
  none: 'Не оформлена',
  canceled: 'Отменена',
  pending: 'Ожидает оплаты',
  past_due: 'Просрочена',
};

export const disputeStatusLabels: Record<string, string> = {
  open: 'Открыт',
  in_review: 'На рассмотрении',
  resolved: 'Решён',
  rejected: 'Отклонён',
};

export const partnerCategoryLabels: Record<string, string> = {
  fuel_card: 'Топливные карты',
  gas_station: 'Заправки',
  insurance: 'Страхование',
  parts: 'Запчасти',
  auto_goods: 'Автотовары',
  auto_service: 'Автосервисы и службы',
};

export const bannerPlacementLabels: Record<string, string> = {
  home: 'Главная — баннер',
  requests: 'Лента заявок',
  partners: 'Партнёры',
  affiliate: 'Партнёрские ссылки',
};

export const serviceTypeFallbackLabels: Record<string, string> = {
  fuel_delivery: 'Доставка топлива',
  tech_help: 'Техпомощь',
};

export const urgencyFallbackLabels: Record<string, string> = {
  standard: 'Обычная',
  urgent: 'Срочная',
  critical: 'Критическая',
};

export const urgencyPaymentStatusLabels: Record<string, string> = {
  none: 'Надбавка не требуется',
  pending: 'Ожидает оплаты',
  paid: 'Оплачена',
};

export const documentKindLabels: Record<string, string> = {
  passport: 'Паспорт',
  driver_license: 'Водительское удостоверение',
  vehicle_registration: 'Документ на транспорт',
  other: 'Другой документ',
};

export const roleOptions = ['client', 'executor', 'admin'] as const;

export const requestStatusOptions = [
  'new',
  'pending_payment',
  'has_responses',
  'accepted',
  'in_progress',
  'completed',
  'canceled',
  'rejected',
  'expired',
] as const;

export const disputeStatusOptions = ['open', 'in_review', 'resolved', 'rejected'] as const;

export const partnerCategoryOptions = Object.keys(partnerCategoryLabels);

export const bannerPlacementOptions = Object.keys(bannerPlacementLabels);

export const disputeReasonLabels: Record<string, string> = {
  not_delivered: 'Услуга не оказана',
  quality: 'Качество выполнения',
  price: 'Спор по стоимости',
  late: 'Исполнитель не приехал вовремя',
  other: 'Другое',
};

export const disputeReasonOptions = Object.keys(disputeReasonLabels);

export const planIntervalOptions = [
  { value: 'month', label: 'Месяц' },
  { value: 'year', label: 'Год' },
] as const;
