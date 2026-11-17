# pages/ (để trống có chủ đích)

Thư mục này giữ cho Next.js không coi `src/pages` (tầng *pages* của Feature-Sliced Design) là Pages Router. Route thật nằm ở `app/` gốc; mỗi `app/<route>/page.tsx` chỉ `export { default } from "@/pages/<slug>"`.
