import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getToken } from "../lib/auth";
import { apiUrl } from "../lib/api";

export default function ShareAccept() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("无效的分享链接");
      return;
    }

    const authToken = getToken();
    if (!authToken) {
      navigate(`/auth?share=${encodeURIComponent(token)}`, { replace: true });
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch(apiUrl(`/api/share/${token}/accept`), {
          method: "POST",
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "接受分享失败");
        }
        if (!cancelled) {
          navigate(`/?report=${data.reportId}`, { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "接受分享失败";
          setError(message);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-md w-full text-center">
          <p className="text-slate-900 font-medium mb-2">无法加入共享报告</p>
          <p className="text-sm text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-md w-full text-center">
        <p className="text-slate-900 font-medium">正在处理分享链接...</p>
      </div>
    </div>
  );
}
