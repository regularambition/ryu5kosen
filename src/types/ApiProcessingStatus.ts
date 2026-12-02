export const ApiProcessingStatus = {
  IDLE: 'idle',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
} as const;

export type ApiProcessingStatus =
  (typeof ApiProcessingStatus)[keyof typeof ApiProcessingStatus];
