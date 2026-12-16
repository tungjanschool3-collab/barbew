import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        classic: resolve(process.cwd(), "wat/classic.html"),
        main: resolve(process.cwd(), "index.html"),
        wat: resolve(process.cwd(), "wat/index.html"),
        review: resolve(process.cwd(), "wat/review.html"),
      },
    },
  },
});
