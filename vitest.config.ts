import { defineConfig } from 'vitest/config';

/* 模擬一整局的測試要算很久，電腦忙的時候會超過預設的 5 秒 */
export default defineConfig({ test: { testTimeout: 20000 } });
