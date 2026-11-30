# `useState`で定義したstate変数に対する`setXXX`に対して関数を渡す場合

通常、`useState`には更新後の値を渡すことによりstate変数を更新するが<br>
これは必ずレンダー時点の値しか使わないので「最新のstate変数が持つ値」を<br>
利用した更新を行わなければならない場合には期待通りの挙動とならない。

## 具体例

```
// ❌ 値渡し：countが0のとき、両方とも 0 + 1 になり結果は 1 になる
const handleClick = () => {
  setCount(count + 1);
  setCount(count + 1);
};

// ⭕ 関数渡し：0 -> 1 -> 2 と順番に計算され、結果は 2 になる
const handleClick = () => {
  setCount((prevCount) => prevCount + 1);
  setCount((prevCount) => prevCount + 1);
};
```

## 特に有効な状況の例

- `setTimeout`や`setInterval`、非同期処理（`async/await`）のコールバック内で<br>
  最新のstate変数を使った更新処理が必要な場合
- `useEffect`や`useCallback`の依存配列に含まれる要素数を減らすことができる
