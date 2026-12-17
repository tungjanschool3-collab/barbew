import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        decimal: resolve(process.cwd(), "decimal/index.html"),
        board: resolve(process.cwd(), "board/index.html"),
        club: resolve(process.cwd(), "club/index.html"),
        classic: resolve(process.cwd(), "wat/classic.html"),
        main: resolve(process.cwd(), "index.html"),
        wat: resolve(process.cwd(), "wat/index.html"),
        review: resolve(process.cwd(), "wat/review.html"),
      },
    },
  },
});
