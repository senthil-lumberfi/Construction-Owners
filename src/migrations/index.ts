import * as migration_20261202_150619_initial from './20261202_150619_initial'
import * as migration_20261203_052104_blob_object_key from './20261203_052104_blob_object_key'

export const migrations = [
  {
    up: migration_20261202_150619_initial.up,
    down: migration_20261202_150619_initial.down,
    name: '20261202_150619_initial',
  },
  {
    up: migration_20261203_052104_blob_object_key.up,
    down: migration_20261203_052104_blob_object_key.down,
    name: '20261203_052104_blob_object_key',
  },
]
