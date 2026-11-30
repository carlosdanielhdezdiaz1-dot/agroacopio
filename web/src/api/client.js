import { pb } from '../lib/pb'

export function escapeFilter(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function buildFilter(parts) {
  return parts.filter(Boolean).join(' && ')
}

export async function listAll(collection, options = {}) {
  const { filter, sort, expand, fields, batch = 200 } = options
  return pb.collection(collection).getFullList({ filter, sort, expand, fields, batch })
}

export async function getOne(collection, id, options = {}) {
  return pb.collection(collection).getOne(id, options)
}

export async function createRecord(collection, data) {
  return pb.collection(collection).create(data)
}

export async function updateRecord(collection, id, data) {
  return pb.collection(collection).update(id, data)
}

export async function deleteRecord(collection, id) {
  return pb.collection(collection).delete(id)
}
