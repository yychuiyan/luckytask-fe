import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

export default function PageLoadingBar() {
  const [width, setWidth] = useState(0);
  const location = useLocation();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // 清除上一次的动画
    clearTimeout(timerRef.current!);

    // 开始加载
    setWidth(40);

    // 快速推进，大部分页面150ms内就能加载完
    const id1 = setTimeout(() => setWidth(80), 80);

    // 完成后收尾
    timerRef.current = setTimeout(() => {
      setWidth(100);
      setTimeout(() => setWidth(0), 150);
    }, 200);

    return () => {
      clearTimeout(id1);
      clearTimeout(timerRef.current!);
    };
  }, [location.pathname]);

  if (width === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 z-50 h-0.5 bg-blue-500 transition-all duration-300 ease-out"
      style={{ width: `${width}%` }}
    />
  );
}
