import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const API_TARGET = process.env.API_TARGET ?? "http://127.0.0.1:8787";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        id: "/",
        name: "Ferrara Study Map — sale studio aperte",
        short_name: "Study Map",
        description:
          "Trova la sala studio o la biblioteca aperta a Ferrara: orari ufficiali, stato in tempo reale, posti, servizi e mappa 3D.",
        lang: "it",
        dir: "ltr",
        start_url: "/?fonte=pwa",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        background_color: "#f8f4ed",
        theme_color: "#9a3b26",
        categories: ["education", "navigation", "utilities"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          { name: "Aperto ora", short_name: "Aperto ora", url: "/#/aperto", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
          { name: "Orari e informazioni", short_name: "Info", url: "/#/info" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,mjs,css,html,svg,png,webmanifest,woff2,json,txt}"],
        globIgnores: ["**/photos/**", "**/icons/icon-*.png", "**/og-image.png", "**/404.html", "**/three-*.js", "**/three.module-*.js", "**/three.core-*.js", "**/GLTFLoader-*.js"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/photos/"),
            handler: "CacheFirst",
            options: {
              cacheName: "fsm-photos",
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname === "/map-style.json" || url.pathname === "/map-style-dark.json",
            handler: "StaleWhileRevalidate",
            options: { cacheName: "fsm-map-style", cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // Monumenti 3D: chunk di Three.js/GLTFLoader e modelli GLB non sono
            // nel precache (alleggerisce l installazione); si scaricano al primo
            // 3D e restano in cache runtime.
            urlPattern: ({ url }) => /\/assets\/(three|GLTFLoader|BufferGeometryUtils)[^/]*\.js$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "fsm-3d-runtime",
              expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Manifest dei modelli: SEMPRE dalla rete quando possibile (contiene
            // gli hash ?v= dei GLB); la cache resta solo come fallback offline.
            // Va registrata PRIMA della regola generica su /models/landmarks/.
            urlPattern: ({ url }) => url.pathname === "/models/landmarks/manifest.json",
            handler: "NetworkFirst",
            options: {
              cacheName: "fsm-landmarks-manifest",
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 2, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // GLB: CacheFirst e sicuro perche l URL e versionato (?v=<sha1>):
            // un modello aggiornato ha un URL nuovo e non trova la cache vecchia.
            // CacheName nuovo (v2) per non riusare i GLB non versionati di prima.
            urlPattern: ({ url }) => url.pathname.startsWith("/models/landmarks/"),
            handler: "CacheFirst",
            options: {
              cacheName: "fsm-landmarks-v2",
              expiration: { maxEntries: 24, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.hostname === "tiles.openfreemap.org",
            handler: "CacheFirst",
            options: {
              cacheName: "fsm-map-tiles",
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 14 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    port: 5173,
    proxy: { "/api": { target: API_TARGET, changeOrigin: true } },
  },
  build: {
    target: "es2022",
    cssMinify: "lightningcss",
  },
});
