# `useEffect`と`useEffectEvent`を組み合わせて使う

## 従来の状態が抱えていたジレンマ

`useEffect`の中で最新の props / state を使いたい

1. 依存配列に入れると値が変わる度に再実行されて重たくなりまくる
1. 依存配列に入れない選択をすると古い値を参照してしまう（所謂`stale closure`の問題）
1. `useRef`で最新値を保持すると解決できるのは事実だがコードが煩雑化して実装ミスが起こりやすい

## `useEffectEvent`の役割

`useEffectEvent`は「Effect Event」と呼ばれる特殊な関数を作る

- 常に最新の props / state / context を読む（クロージャが古くならない）
- それ自体を依存配列に入れる必要がなく、値の変化でEffectが再実行されない
- Effect（`useEffect`/`useLayoutEffect`など）の中からしか呼べない

## 使用例

やりたいことの概要

- `roomId`が変わったときだけ接続を張り直す
- `theme`や`muted`が変わっても接続は維持したまま、通知の内容だけ最新になる

```
function ChatRoom({ roomId, theme, muted }) {
  // 非反応的なロジックを抽出
  const onConnected = useEffectEvent(() => {
    if (!muted) {
      showNotification('Connected!', theme); // 常に最新の theme / muted を見る
    }
  });

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.on('connected', () => {
      onConnected(); // ここで呼ぶ
    });
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]); // ← roomId だけ。theme や muted は入れない
}
```

## `useEffect`で複数回実行されると困る処理の例

- WebSocket / SSE / 外部ライブラリの購読
- `window.addEventListener`
- `setInterval`/`setTimeout`
- アニメーションやDOM操作のセットアップ
