import { useState } from "react";
import { X, Link2, Copy, Check, Clock, Users } from "lucide-react";
import { getToken } from "../lib/auth";
import { apiUrl, buildShareLink } from "../lib/api";

interface Props {
  reportId: string | number;
  onClose: () => void;
  onCreated: () => void; // refresh links list
}

const ROLE_LABELS: Record<string, string> = {
  admin:  "Admin（可管理·可下载）",
  editor: "Editor（可下载）",
  viewer: "Viewer（仅查看）",
};

const EXPIRY_OPTIONS = [
  { label: "7 天", value: 7 },
  { label: "30 天", value: 30 },
  { label: "永久有效", value: 0 },
];

const MAX_USES_OPTIONS = [
  { label: "不限", value: 0 },
  { label: "1 次", value: 1 },
  { label: "10 次", value: 10 },
  { label: "100 次", value: 100 },
];

export default function ShareLinkModal({ reportId, onClose, onCreated }: Props) {
  const [role, setRole] = useState("viewer");
  const [expiryDays, setExpiryDays] = useState(7);
  const [maxUses, setMaxUses] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleCreate() {
    setLoading(true);
    setError("");
    const res = await fetch(apiUrl(`/api/reports/${reportId}/share-links`), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({
        role,
        expires_in_days: expiryDays > 0 ? expiryDays : null,
        max_uses: maxUses > 0 ? maxUses : null,
      }),
    });
    setLoading(false);
    if (res.ok) {
      const data = await res.json();
      const fullLink = buildShareLink(data.token);
      setCreatedLink(fullLink);
      onCreated();
    } else {
      const d = await res.json();
      setError(d.error || "生成失败");
    }
  }

  async function handleCopy() {
    if (!createdLink) return;
    await navigator.clipboard.writeText(createdLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Link2 size={18} className="text-slate-500" />
            <h2 className="text-lg font-semibold text-slate-900">生成邀请链接</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
            <X size={18} />
          </button>
        </div>

        {!createdLink ? (
          <>
            <div className="p-6 space-y-5">
              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">权限级别</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {Object.entries(ROLE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>

              {/* Expiry */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                  <Clock size={13} /> 有效期
                </label>
                <div className="flex gap-2">
                  {EXPIRY_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => setExpiryDays(o.value)}
                      className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                        expiryDays === o.value
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 hover:border-slate-400 text-slate-600"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Max uses */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                  <Users size={13} /> 使用次数上限
                </label>
                <div className="flex gap-2">
                  {MAX_USES_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      onClick={() => setMaxUses(o.value)}
                      className={`flex-1 py-2 text-sm rounded-lg border transition-colors ${
                        maxUses === o.value
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 hover:border-slate-400 text-slate-600"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-red-600 text-sm">{error}</p>}
            </div>

            <div className="flex border-t border-slate-100">
              <button
                onClick={onClose}
                className="flex-1 py-4 text-slate-600 hover:bg-slate-50 font-medium text-sm transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="flex-1 py-4 bg-slate-900 text-white hover:bg-slate-800 font-medium text-sm transition-colors disabled:opacity-60"
              >
                {loading ? "生成中…" : "生成链接"}
              </button>
            </div>
          </>
        ) : (
          <div className="p-6 space-y-4">
            <p className="text-sm text-slate-600">链接已生成，复制后发送给对方：</p>
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <p className="flex-1 text-xs text-slate-700 break-all font-mono">{createdLink}</p>
              <button
                onClick={handleCopy}
                className="shrink-0 p-1.5 rounded-md hover:bg-slate-200 transition-colors text-slate-500"
              >
                {copied ? <Check size={15} className="text-green-600" /> : <Copy size={15} />}
              </button>
            </div>
            <p className="text-xs text-slate-400">
              权限：{ROLE_LABELS[role]} ·{" "}
              {expiryDays > 0 ? `${expiryDays} 天后过期` : "永久有效"} ·{" "}
              {maxUses > 0 ? `最多 ${maxUses} 次` : "不限次数"}
            </p>
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              完成
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
