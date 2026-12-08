import { routes } from '../routes';
import type { RequestStatus, ResponseStatus } from './types';

/** Куда ведёт ссылка входа: `/account` при сессии, `/login` без неё. */
export function accountHref(signedIn: boolean): string {
  return signedIn ? routes.account() : routes.login();
}

/** Отменить можно только живую заявку: закрытые статусы API всё равно отвергнет 409. */
export function canCancelRequest(status: RequestStatus): boolean {
  return status === 'pending_payment' || status === 'new' || status === 'has_responses';
}

export function canAcceptResponse(responseStatus: ResponseStatus, requestStatus: RequestStatus): boolean {
  return responseStatus === 'pending' && (requestStatus === 'new' || requestStatus === 'has_responses');
}
