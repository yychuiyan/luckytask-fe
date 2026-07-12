import { useEffect } from "react";

const APP_NAME = "灵光任务";

/**
 * 动态更新 document.title
 * 组件卸载时自动恢复为默认标题
 */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    if (!title) return;

    const prev = document.title;
    document.title = `${title} | ${APP_NAME}`;

    return () => {
      document.title = prev;
    };
  }, [title]);
}
