import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type {
  SubmitSelectedActionRequest,
  SubmitSelectedActionResponse,
} from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const submitSelectedAction = httpsCallable<
  SubmitSelectedActionRequest,
  SubmitSelectedActionResponse
>(functions, 'submitSelectedAction');
