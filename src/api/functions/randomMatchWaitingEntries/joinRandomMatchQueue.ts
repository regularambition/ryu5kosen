import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  JoinRandomMatchQueueRequest,
  RandomMatchWaitingEntry,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const joinRandomMatchQueue = httpsCallable<
  JoinRandomMatchQueueRequest,
  RandomMatchWaitingEntry
>(functions, 'joinRandomMatchQueue');
