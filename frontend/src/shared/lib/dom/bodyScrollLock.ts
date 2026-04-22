let activeBodyScrollLocks = 0;

const getScrollbarCompensation = () => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 0;
  }

  return Math.max(0, window.innerWidth - document.documentElement.clientWidth);
};

const applyScrollLockStyles = () => {
  const body = document.body;
  const root = document.documentElement;
  const compensation = getScrollbarCompensation();

  root.style.setProperty('--scrollbar-compensation', `${compensation}px`);
  body.style.overflow = 'hidden';

  if (compensation > 0) {
    const computedPadding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${computedPadding + compensation}px`;
  }
};

const clearScrollLockStyles = () => {
  const body = document.body;
  const root = document.documentElement;

  body.style.removeProperty('overflow');
  body.style.removeProperty('padding-right');
  root.style.removeProperty('--scrollbar-compensation');
};

export const lockBodyScroll = () => {
  if (typeof document === 'undefined') {
    return;
  }

  activeBodyScrollLocks += 1;

  if (activeBodyScrollLocks === 1) {
    applyScrollLockStyles();
  }
};

export const unlockBodyScroll = () => {
  if (typeof document === 'undefined') {
    return;
  }

  activeBodyScrollLocks = Math.max(0, activeBodyScrollLocks - 1);

  if (activeBodyScrollLocks === 0) {
    clearScrollLockStyles();
  }
};
