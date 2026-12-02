/** Route paths the buyer pages link to (contract routes). App re-validates returnTo. */
export const bookPath = (listingId: string) => `/books/${encodeURIComponent(listingId)}`;
export const chatPath = (conversationId: string) => `/messages/${encodeURIComponent(conversationId)}`;
/** 未驗證 → 6 的驗證頁，帶站內 returnTo，成功後回原商品。 */
export const verifyPath = (returnTo: string) => `/verify?returnTo=${encodeURIComponent(returnTo)}`;
export const departmentPath = (departmentId: string) => `/departments/${encodeURIComponent(departmentId)}`;
