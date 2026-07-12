import dayjs from "dayjs";
import { Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { type AdminUser, createUser, deleteUser, getUsers, updateUser } from "../api/admin";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { useAuth } from "../contexts/AuthContext";

const ROLE_CONFIG: Record<string, { color: string; label: string }> = {
  admin: { color: "bg-red-100 text-red-700", label: "管理员" },
  user: { color: "bg-blue-100 text-blue-700", label: "普通用户" },
  guest: { color: "bg-zinc-100 text-zinc-600", label: "访客" },
};

export default function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [isCreate, setIsCreate] = useState(false);
  const [form, setForm] = useState({ nickname: "", username: "", role: "user", password: "" });
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-400">
        <div className="text-center">
          <ShieldAlert size={48} className="mx-auto mb-3 text-zinc-300" />
          <p className="text-lg mb-1">需要管理员权限</p>
          <p className="text-sm">仅管理员可访问此页面</p>
        </div>
      </div>
    );
  }

  const fetchAll = useCallback(async () => {
    try {
      setUsers(await getUsers());
    } catch {
      /* 无权限 */
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleRoleChange = async (userId: number, role: string) => {
    await updateUser(userId, { role });
    fetchAll();
  };

  const openEdit = (u: AdminUser) => {
    setEditing(u);
    setIsCreate(false);
    setForm({ nickname: u.nickname, username: u.username, role: u.role, password: "" });
    setDialogOpen(true);
  };

  const openCreate = () => {
    setEditing(null);
    setIsCreate(true);
    setForm({ nickname: "", username: "", role: "user", password: "" });
    setDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      toast.success("删除成功");
      fetchAll();
    } catch {
      toast.error("删除失败");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleSave = async () => {
    if (!form.nickname.trim() || !form.username.trim()) return;
    if (isCreate && !form.password.trim()) return;
    try {
      if (isCreate) {
        await createUser({
          username: form.username.trim(),
          nickname: form.username.trim(),
          role: form.role,
          password: form.password,
        });
        toast.success("创建成功");
      } else if (editing) {
        const payload: any = { username: form.username, role: form.role };
        if (form.password) payload.password = form.password;
        await updateUser(editing.id, payload);
        toast.success("保存成功");
      }
      setDialogOpen(false);
      fetchAll();
    } catch {
      toast.error("操作失败");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-800">用户管理</h2>
        <Button size="sm" onClick={openCreate} className="gap-1.5 text-xs">
          <Plus size={14} />
          添加用户
        </Button>
      </div>

      <div className="bg-white rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>用户名</TableHead>
              <TableHead>昵称</TableHead>
              <TableHead className="w-28">角色</TableHead>
              <TableHead className="w-44">注册时间</TableHead>
              <TableHead className="w-20">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium text-sm">{u.username}</TableCell>
                <TableCell className="text-sm text-zinc-600">{u.nickname}</TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => handleRoleChange(u.id, v)}>
                    <SelectTrigger className="h-7 border-0 bg-transparent p-0 focus:ring-0 text-xs whitespace-nowrap">
                      <Badge className={`${ROLE_CONFIG[u.role]?.color} border-0 text-xs`}>
                        {ROLE_CONFIG[u.role]?.label}
                      </Badge>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ROLE_CONFIG).map(([k, v]) => (
                        <SelectItem key={k} value={k}>
                          {v.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-xs text-zinc-400">
                  {dayjs(u.createdAt).format("YYYY-MM-DD HH:mm")}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openEdit(u)}
                    >
                      <Pencil size={13} />
                    </Button>
                    {u.id !== user?.id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-400 hover:text-red-600"
                        onClick={() => setDeleteTarget(u)}
                      >
                        <Trash2 size={13} />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent
          className="max-w-sm"
          onOpenAutoFocus={!isCreate ? (e) => e.preventDefault() : undefined}
        >
          <DialogHeader>
            <DialogTitle>{isCreate ? "新建用户" : "编辑用户"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>用户名</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>密码</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={isCreate ? "请输入密码" : "留空则不修改"}
              />
            </div>
            <div className="space-y-2">
              <Label>角色</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(ROLE_CONFIG).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={!form.nickname.trim() || !form.username.trim()}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="删除用户"
        description={`确定删除用户「${deleteTarget?.username}」？此操作不可撤销。`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
