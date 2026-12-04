import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  DeclareRematchWillRequest,
  DeclareRematchWillResponse,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const declareRematchWill = httpsCallable<
  DeclareRematchWillRequest,
  DeclareRematchWillResponse
>(functions, 'declareRematchWill');
