import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  ReconnectIfPossibleRequest,
  ReconnectIfPossibleResponse,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const reconnectIfPossible = httpsCallable<
  ReconnectIfPossibleRequest,
  ReconnectIfPossibleResponse
>(functions, 'reconnectIfPossible');
