import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

/** A path relative to the repo root (one level above web/) */
const fromRoot = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url))

function readJson(path: string, fallback: unknown) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : fallback
}

/**
 * Dev-only endpoint for the book review screen (/review/books).
 * GET  reads the pipeline drafts in data/ (gitignored) and the approved shelf.
 * POST writes the approved shelf to content/curated/books.json.
 * `apply: 'serve'` keeps it out of production builds entirely.
 */
function bookReview(): Plugin {
  const files = {
    classified: fromRoot('data/book_classified.json'),
    candidates: fromRoot('data/book_candidates.json'),
    seeds: fromRoot('content/curated/book_seeds.json'),
    books: fromRoot('content/curated/books.json'),
  }
  return {
    name: 'book-review',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__review/books', (req, res) => {
        res.setHeader('Content-Type', 'application/json')
        if (req.method === 'GET') {
          res.end(JSON.stringify({
            classified: readJson(files.classified, []),
            candidates: readJson(files.candidates, { candidates: [] }).candidates,
            seeds: readJson(files.seeds, []),
            books: readJson(files.books, []),
          }))
          return
        }
        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk) => (body += chunk))
          req.on('end', () => {
            const books = JSON.parse(body)
            if (!Array.isArray(books)) {
              res.statusCode = 400
              res.end(JSON.stringify({ error: 'expected a list of books' }))
              return
            }
            writeFileSync(files.books, JSON.stringify(books, null, 2) + '\n')
            res.end(JSON.stringify({ saved: books.length }))
          })
          return
        }
        res.statusCode = 405
        res.end()
      })
    },
  }
}

// The browser only talks to its own origin; Vite forwards /api/* to FastAPI.
// Production can do the same with one domain and /api routed to the backend.
export default defineConfig({
  plugins: [react(), tailwindcss(), bookReview()],
  server: {
    // Articles live in /content/articles (shared with the backend), one level above web/
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
