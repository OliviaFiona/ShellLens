import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setAuth } from "../lib/auth";
import { apiUrl } from "../lib/api";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    try {
      const endpoint = isLogin ? "/api/login" : "/api/register";
      const res = await fetch(apiUrl(endpoint), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "操作失败");
        return;
      }

      if (isLogin) {
        setAuth(data.token, data.userId);
        const shareToken = searchParams.get("share");
        navigate(shareToken ? `/share/${shareToken}` : "/");
      } else {
        setIsLogin(true);
        setError("注册成功，请登录");
      }
    } catch (err) {
      setError("网络错误");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="p-8">
            <h2 className="text-3xl font-semibold text-center mb-8 text-slate-900">
              {isLogin ? "登录" : "注册"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="邮箱"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                />
              </div>

              <div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="密码"
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition-all"
                />
              </div>

              {error && <p className="text-red-600 text-sm">{error}</p>}

              <button
                type="submit"
                className="w-full py-3 px-4 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium"
              >
                {isLogin ? "登录" : "注册"}
              </button>
            </form>
          </div>

          <div className="border-t border-slate-100 p-6 bg-slate-50">
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-sm text-slate-600 hover:text-slate-900 transition-colors"
            >
              {isLogin ? "没有账号？去注册" : "已有账号？去登录"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
