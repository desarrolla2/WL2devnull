import { vi } from 'vitest';

globalThis.chrome = {
  storage: {
    sync: {
      get: vi.fn(async () => ({})),
      set: vi.fn(async () => {}),
    },
    local: {
      get: vi.fn(async () => ({})),
      set: vi.fn(async () => {}),
      remove: vi.fn(async () => {}),
    },
  },
  alarms: {
    create: vi.fn(),
    clear: vi.fn(async () => {}),
    onAlarm: {
      addListener: vi.fn(),
    },
  },
  notifications: {
    create: vi.fn(),
  },
  i18n: {
    getMessage: vi.fn((key) => key),
  },
  runtime: {
    onInstalled: {
      addListener: vi.fn(),
    },
    onStartup: {
      addListener: vi.fn(),
    },
    onMessage: {
      addListener: vi.fn(),
    },
  },
};
