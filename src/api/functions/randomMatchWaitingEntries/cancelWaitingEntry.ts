import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  CancelWaitingEntryRequest,
  RandomMatchWaitingEntry,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const cancelWaitingEntry = httpsCallable<
  CancelWaitingEntryRequest,
  RandomMatchWaitingEntry | null
>(functions, 'cancelWaitingEntry');
