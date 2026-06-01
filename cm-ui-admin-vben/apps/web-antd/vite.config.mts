import { defineConfig } from '@vben/vite-config';

export default defineConfig(async () => {
  return {
    application: {},
    vite: {
      build: {
        // jiti@2.6.1 的 CJS 入口使用了 top-level await，es2015 不支持
        // es2022 支持 TLA，且覆盖 Chrome 89+/Firefox 89+/Safari 15+
        target: 'es2022',
      },
      server: {
        proxy: {
          '/admin-api': {
            changeOrigin: true,
            // 直接代理到后端，不rewrite路径
            target: 'http://localhost:48080',
            ws: true,
          },
          '/system': {
            changeOrigin: true,
            target: 'http://localhost:48080/admin-api',
            ws: true,
          },
        },
      },
    },
  };
});
