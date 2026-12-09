# noah-common

Noah 各前端 app 共用的 Angular services 與基礎功能。UI 元件與樣式留在 `noah-ui`。

## 目前提供

- `ToastService`：成功／失敗通知、成功 4 秒自動收起、淡出與手動關閉。
- `OperationLoadingService`：每個操作建立獨立狀態，延遲 200ms 顯示、至少顯示 500ms，並淡出收起。

## 開發

```sh
npm install
npm run build
```

## 發布套件

```sh
npm run publish patch
```

套件名稱為 `@dandy1103/common`，發布到 GitHub Packages。版本可使用 `patch`、`minor` 或 `major`。

## API 與資料庫環境

本專案本機只啟動前端 remote 或 Shell，不啟動 `noah-core`，也不使用本機 PostgreSQL。`/api`、登入與資料透過 dev proxy 連到 `noah-core` develop 與 dev DB。本專案不需要 `.env.local`。
