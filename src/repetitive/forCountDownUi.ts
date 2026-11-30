const DELTA = 1000;

export const startCountDownUi = (handler: () => void) => {
  return window.setInterval(handler, DELTA);
};

export const toDisplayedSecond = (val: number) => {
  return Math.max(0, Math.ceil(val / 1_000));
};
