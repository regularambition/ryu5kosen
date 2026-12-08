import { httpsCallable } from 'firebase/functions';
import { functions } from '../../../firebase';
import type { ReservePrivateRoomResponse } from '../../../../functions/src/shared';

/**
 * httpsCallable の型パラメータは
 * <requestType, responseType>
 */
export const reservePrivateRoom = httpsCallable<
  void,
  ReservePrivateRoomResponse
>(functions, 'reservePrivateRoom');
