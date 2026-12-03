/** During index rollout, fall back only for Firestore's missing-index error. */
export async function withIndexFallback<T>(aggregate: () => Promise<T>, fromDocuments: () => Promise<T>) {
  try {
    return await aggregate();
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== 9 || !/index/i.test(error.message)) throw error;
    return fromDocuments();
  }
}
