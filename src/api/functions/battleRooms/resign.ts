import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  ResignRequest,
  ResignResponse,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const resign = httpsCallable<ResignRequest, ResignResponse>(
  functions,
  'resign',
);
