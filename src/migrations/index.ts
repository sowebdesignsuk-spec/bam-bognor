import * as migration_20260924_122119_initial from './20260924_122119_initial';
import * as migration_20260924_163921_media_storage_object_key from './20260924_163921_media_storage_object_key';

export const migrations = [
  {
    up: migration_20260924_122119_initial.up,
    down: migration_20260924_122119_initial.down,
    name: '20260924_122119_initial',
  },
  {
    up: migration_20260924_163921_media_storage_object_key.up,
    down: migration_20260924_163921_media_storage_object_key.down,
    name: '20260924_163921_media_storage_object_key'
  },
];
