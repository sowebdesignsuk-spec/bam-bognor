import * as migration_20260924_122119_initial from './20260924_122119_initial';

export const migrations = [
  {
    up: migration_20260924_122119_initial.up,
    down: migration_20260924_122119_initial.down,
    name: '20260924_122119_initial'
  },
];
