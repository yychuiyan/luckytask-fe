import { useState, useEffect, useCallback } from 'react';
import {
  Drawer,
  Descriptions,
  Tag,
  Progress,
  List,
  Checkbox,
  Button,
  Space,
  Popconfirm,
  Typography,
  Input,
  Empty,
  Tooltip,
} from 'antd';
import {
  PlusOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  InboxOutlined,
  MinusCircleOutlined,
} from '@ant-design/icons';
import { getTask, type Task, type TodoItem } from '../api/tasks';
import { createTodo, updateTodo, deleteTodo } from '../api/todos';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const TASK_STATUS: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  pool: { color: '#8c8c8c', icon: <InboxOutlined />, label: '任务池' },
  in_progress: { color: '#1677ff', icon: <SyncOutlined spin />, label: '进行中' },
  done: { color: '#52c41a', icon: <CheckCircleOutlined />, label: '已完成' },
  closed: { color: '#bfbfbf', icon: <MinusCircleOutlined />, label: '已关闭' },
};

const PRIORITY_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  urgent_important: { color: '#ff4d4f', bg: '#fff1f0', label: '重要紧急' },
  not_urgent_important: { color: '#fa8c16', bg: '#fff7e6', label: '重要不紧急' },
  urgent_not_important: { color: '#faad14', bg: '#fffbe6', label: '紧急不重要' },
  not_urgent_not_important: { color: '#8c8c8c', bg: '#fafafa', label: '不重要不紧急' },
};

interface Props {
  task: Task | null;
  open: boolean;
  onClose: (changed?: boolean) => void;
}

export default function TaskDetailDrawer({ task, open, onClose }: Props) {
  const [detail, setDetail] = useState<Task | null>(null);
  const [loading, setLoading] = useState(false);
  const [newTodoTitle, setNewTodoTitle] = useState('');

  const fetchDetail = useCallback(async () => {
    if (!task) return;
    setLoading(true);
    try {
      const data = await getTask(task.id);
      setDetail(data);
    } finally {
      setLoading(false);
    }
  }, [task]);

  useEffect(() => {
    if (open && task) fetchDetail();
  }, [open, task, fetchDetail]);

  const handleCheckTodo = async (todo: TodoItem, checked: boolean) => {
    await updateTodo(todo.id, { status: checked ? 'done' : 'pending' });
    fetchDetail();
  };

  const handleAddTodo = async () => {
    if (!newTodoTitle.trim() || !task) return;
    await createTodo({ taskId: task.id, title: newTodoTitle.trim() });
    setNewTodoTitle('');
    fetchDetail();
  };

  const handleDeleteTodo = async (todoId: number) => {
    await deleteTodo(todoId);
    fetchDetail();
  };

  const stats = detail?.stats;

  if (!detail) return null;

  const statusCfg = TASK_STATUS[detail.status];
  const priorityCfg = PRIORITY_CONFIG[detail.priority];

  return (
    <Drawer
      title={
        <Space>
          <span style={{ fontSize: 18 }}>📋</span>
          <span>任务详情</span>
        </Space>
      }
      open={open}
      onClose={() => onClose()}
      size="large"
      loading={loading}
      styles={{ body: { padding: 0 } }}
    >
      {/* 标题区 */}
      <div style={{ padding: '8px 24px', borderBottom: '1px solid #f0f0f0' }}>
        <Title level={4} style={{ margin: 0 }}>{detail.title}</Title>
        <Space size={8} style={{ marginTop: 8 }}>
          <Tag color={statusCfg.color}>{statusCfg.label}</Tag>
          <Tag style={{ color: priorityCfg.color, background: priorityCfg.bg, border: 'none' }}>
            {priorityCfg.label}
          </Tag>
          {detail.assignee && <Text type="secondary">👤 {detail.assignee}</Text>}
        </Space>
      </div>

      {/* 进度条 */}
      <div style={{ padding: '16px 24px', background: '#fafafa', borderBottom: '1px solid #f0f0f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginBottom: 8 }}>
          <Text strong>完成进度</Text>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {stats?.doneTodos || 0} / {stats?.totalTodos || 0} 项完成
          </Text>
        </div>
        <Progress
          percent={stats?.progress || 0}
          strokeColor={stats?.progress === 100 ? '#52c41a' : '#1677ff'}
          trailColor="#e8e8e8"
        />
      </div>

      {/* 基本信息 */}
      <div style={{ padding: '16px 24px', borderBottom: '1px solid #f0f0f0' }}>
        <Text strong style={{ display: 'block', marginBottom: 12 }}>基本信息</Text>
        <Descriptions column={2} size="small">
          <Descriptions.Item label="开始日期">{detail.startDate || '-'}</Descriptions.Item>
          <Descriptions.Item label="结束日期">{detail.endDate || '-'}</Descriptions.Item>
          <Descriptions.Item label="任务周期">
            {detail.cycle === 'once' ? '一次性' : detail.cycle === 'daily' ? '每日' : detail.cycle === 'weekly' ? '每周' : detail.cycle === 'monthly' ? '每月' : '每年'}
          </Descriptions.Item>
          <Descriptions.Item label="执行人">{detail.assignee || '-'}</Descriptions.Item>
          <Descriptions.Item label="创建时间">{dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="更新时间">{dayjs(detail.updatedAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          {detail.remark && (
            <Descriptions.Item label="备注" span={2}>{detail.remark}</Descriptions.Item>
          )}
        </Descriptions>
      </div>

      {/* 待办事项 */}
      <div style={{ padding: '16px 24px' }}>
        <Text strong style={{ display: 'block', marginBottom: 12 }}>
          待办事项 ({stats?.totalTodos || 0})
        </Text>

        {/* 新增待办 */}
        <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
          <Input
            placeholder="输入待办内容，回车添加..."
            value={newTodoTitle}
            onChange={(e) => setNewTodoTitle(e.target.value)}
            onPressEnter={handleAddTodo}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddTodo}>
            添加
          </Button>
        </Space.Compact>

        {/* 待办列表 */}
        {(detail.todos || []).length > 0 ? (
          <List
            size="small"
            dataSource={detail.todos}
            renderItem={(todo) => {
              const isDone = todo.status === 'done';
              return (
                <List.Item
                  style={{
                    padding: '8px 12px',
                    borderRadius: 6,
                    marginBottom: 4,
                    background: isDone ? '#fafafa' : '#fff',
                    border: '1px solid #f5f5f5',
                  }}
                  actions={[
                    <Tooltip key="delete" title="删除">
                      <Popconfirm title="确定删除？" onConfirm={() => handleDeleteTodo(todo.id)}>
                        <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                      </Popconfirm>
                    </Tooltip>,
                  ]}
                >
                  <Checkbox
                    checked={isDone}
                    onChange={(e) => handleCheckTodo(todo, e.target.checked)}
                  >
                    <span
                      style={{
                        textDecoration: isDone ? 'line-through' : 'none',
                        color: isDone ? '#bfbfbf' : '#262626',
                        fontSize: 14,
                      }}
                    >
                      {todo.title}
                    </span>
                  </Checkbox>
                  {todo.dueDate && (
                    <Tag
                      style={{
                        marginLeft: 8,
                        fontSize: 12,
                        color: dayjs(todo.dueDate).isBefore(dayjs()) && !isDone ? '#ff4d4f' : '#8c8c8c',
                        border: 'none',
                        background: dayjs(todo.dueDate).isBefore(dayjs()) && !isDone ? '#fff1f0' : '#fafafa',
                      }}
                    >
                      📅 {todo.dueDate}
                    </Tag>
                  )}
                </List.Item>
              );
            }}
          />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无待办" />
        )}
      </div>
    </Drawer>
  );
}
