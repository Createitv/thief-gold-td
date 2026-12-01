import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

let lastLightAt = 0;

export const haptics = {
  /** Subtle tick on Golden Pig hits (throttled so rapid ASPD never overwhelms Taptic Engine) */
  impactLight() {
    const now = performance.now();
    if (now - lastLightAt < 90) return;
    lastLightAt = now;
    try {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },

  impactMedium() {
    try {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },

  /** Strong Taptic thump on Saint Breakthrough, UR Pull, All-In Win/Loss */
  impactHeavy() {
    try {
      void Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },

  notifySuccess() {
    try {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },

  notifyWarning() {
    try {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },

  notifyError() {
    try {
      void Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    } catch {
      // No-op in web browser
    }
  },
};
