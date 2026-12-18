import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  build: {
    rollupOptions: {
      preserveEntrySignatures: "exports-only",
      output: { entryFileNames: chunk => chunk.name === "teamExcel" ? "team-game/excel.js" : chunk.name === "reports" ? "team-game/reports.js" : chunk.name === "portraits" ? "team-game/portraits.js" : "assets/[name]-[hash].js" },
      input: {
        teamExcel: resolve(process.cwd(), "src/team-excel.js"),
        reports: resolve(process.cwd(), "src/team-reports.js"),
        portraits: resolve(process.cwd(), "src/team-portraits.js"),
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
