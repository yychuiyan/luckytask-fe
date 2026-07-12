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
    setWidth(30);

    // 模拟进度推进
    const id1 = setTimeout(() => setWidth(60), 100);
    const id2 = setTimeout(() => setWidth(85), 200);

    // 完成后收尾
    timerRef.current = setTimeout(() => {
      setWidth(100);
      // 等过渡动画结束再隐藏
      setTimeout(() => setWidth(0), 200);
    }, 400);

    return () => {
      clearTimeout(id1);
      clearTimeout(id2);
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
