export const BUCKETS = ['0-5', '6-10', '11+'];

export function bucketFor(runs) {
  if (runs <= 5) return '0-5';
  return runs <= 10 ? '6-10' : '11+';
}

// Exact bucket 10 points, neighbouring bucket 3, otherwise 0
export function pointsFor(bucket, runs) {
  const distance = Math.abs(BUCKETS.indexOf(bucket) - BUCKETS.indexOf(bucketFor(runs)));
  return [10, 3, 0][distance];
}