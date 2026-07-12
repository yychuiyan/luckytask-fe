import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { login, getCaptcha } from '../api/auth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Lightbulb, User, Lock, RefreshCw } from 'lucide-react';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaSvg, setCaptchaSvg] = useState('');
  const [captchaLoading, setCaptchaLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const fetchCaptcha = useCallback(async () => {
    setCaptchaLoading(true);
    try {
      const res = await getCaptcha();
      setCaptchaId(res.captchaId);
      setCaptchaSvg(res.svg);
      setCaptchaCode('');
    } catch {
      toast.error('验证码加载失败');
    } finally {
      setCaptchaLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCaptcha();
  }, [fetchCaptcha]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captchaCode.trim()) {
      toast.error('请输入验证码');
      return;
    }
    setLoading(true);
    try {
      const res = await login({ username, password, captchaId, captchaCode });
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      setUser(res.user);
      toast.success('登录成功');
      navigate('/');
    } catch {
      // 登录失败刷新验证码（错误 toast 已在 axios 拦截器中处理）
      fetchCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen flex-col md:flex-row">
      {/* Brand Side */}
      <div className="flex shrink-0 flex-col items-center justify-center bg-linear-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-6 md:flex-1 md:p-12 text-white">
        <div className="rounded-2xl bg-white/10 p-3 mb-4 md:p-4 md:mb-8 backdrop-blur">
          <Lightbulb size={36} className="text-blue-400 md:block" />
        </div>
        <h1 className="text-2xl font-bold mb-1 md:text-4xl md:mb-3 tracking-tight">Luckytask</h1>
        <p className="text-zinc-400 text-sm md:text-lg">高效管理你的每一项任务</p>
      </div>

      {/* Login Side */}
      <div className="flex flex-1 flex-col justify-center bg-white p-6 md:w-140 md:flex-initial md:p-12">
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-zinc-900 mb-1">欢迎回来</h2>
          <p className="text-zinc-500">登录你的账号继续使用</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username">用户名</Label>
            <div className="relative">
              <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                id="username"
                placeholder="请输入用户名"
                className="pl-10"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <Input
                id="password"
                type="password"
                placeholder="请输入密码"
                className="pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="captcha">验证码</Label>
            <div className="flex gap-2 items-center">
              <div
                className="h-10 w-28 bg-zinc-100 rounded-md flex items-center justify-center cursor-pointer border border-zinc-200 overflow-hidden shrink-0"
                onClick={fetchCaptcha}
                dangerouslySetInnerHTML={{ __html: captchaSvg }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-10 w-10 shrink-0"
                onClick={fetchCaptcha}
                disabled={captchaLoading}
              >
                <RefreshCw size={16} className={captchaLoading ? 'animate-spin' : ''} />
              </Button>
              <Input
                id="captcha"
                placeholder="请输入验证码"
                className="h-10"
                value={captchaCode}
                onChange={(e) => setCaptchaCode(e.target.value)}
                required
                maxLength={4}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading ? '登录中...' : '登录'}
          </Button>
        </form>

        <p className="mt-8 text-center text-xs text-zinc-400">
          Luckytask v1.0
        </p>
      </div>
    </div>
  );
}
