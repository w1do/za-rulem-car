/** Пункт сетки ссылок: карточка с подписью и коротким пояснением. */
export interface LinkItem {
  readonly href: string;
  readonly label: string;
  readonly note: string | null;
}
