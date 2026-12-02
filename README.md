# 前提とする開発環境

- Node.js v24.22.3
- VSCode （以下2つの拡張機能を利用）
  - Prettier - Code formatter(`esbenp.prettier-vscode`)
  - ESLint(`dbaeumer.vscode-eslint`)

# Webアプリの基本構成

- React + TypeScript + Vite
- Firebase

# 開発中の注意

Firebaseコンソール画面で実際の値を確認しつつ<br>
`.env.example`の形式に従って記載した<br>
`.env.local`というファイルをプロジェクトルートに配置する必要あり

## ビルドコマンド（プロジェクトのルートで実行）

### フロントと Vite を対象とするもの

```
npm run build
```

### `functions` 以下を対象とするもの

普段はこちら

```
npm.cmd --prefix functions run build
```

ローカルの `functions/lib` が古いままな疑いがあって確認したい場合はこちら

```
npm.cmd --prefix functions run build -- --listEmittedFiles
```
