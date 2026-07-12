# luckytask-fe

任务管理系统前端，基于 React 19 + TypeScript + shadcn/ui + Tailwind CSS。

## 技术栈

| 类别   | 选型                       | 说明                        |
| ------ | -------------------------- | --------------------------- |
| 框架   | React 19 + TypeScript      | SPA                         |
| 构建   | Vite 8                     | 极速开发构建                |
| UI     | shadcn/ui + Tailwind CSS 4 | 原子化 CSS + Radix 无头组件 |
| 图标   | lucide-react               | 轻量 SVG 图标库             |
| 路由   | React Router v7            | 前端路由 + 权限守卫         |
| HTTP   | axios                      | 请求拦截器，自动 Token 注入 |
| Toast  | sonner                     | 轻量通知提示                |
| 状态   | React Context + useReducer | MVP 够用                    |
| 日期   | dayjs                      | 轻量日期处理                |
| 包管理 | pnpm                       | 严格的依赖隔离              |

## 本地启动

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm run dev
# → http://localhost:5173
```

> 默认连接到 `http://localhost:3000` 的后端 API，如需修改见 `src/api/client.ts`。

## 页面结构

```
/login              → 登录页（双栏布局，左侧品牌区）
/register           → 注册页
/tasks              → 任务列表（统计卡片 + 分段筛选 + 表格）
/todos              → 待办列表（含自动延期/停滞标记）
```

## 构建部署

```bash
pnpm run build      # 输出到 dist/
pnpm run preview    # 预览构建产物
```
