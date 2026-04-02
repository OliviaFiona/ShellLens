import { useEffect, useState } from "react";
import { X, UserX, Crown, ShieldCheck, FileEdit, Eye, ChevronDown, Loader2, Users, Link2, Activity, Trash2, Copy, Check, AlertTriangle } from "lucide-react";
import { getToken } from "../lib/auth";
import { apiUrl, buildShareLink } from "../lib/api";
import ShareLinkModal from "./ShareLinkModal";

interface PermEntry {
  user_id: number;
  email: string;
  role: "admin" | "editor" | "viewer";
  granted_by: number | null;
  granted_by_email: string | null;
  created_at: string;
}

interface ShareLink {
  token: string;
  role: string;
  expires_at: string | null;
  max_uses: number | null;
  use_count: number;
  created_at: string;
  created_by_email: string;
}

interface AccessLogEntry {
  action: string;
  created_at: string;
  email: string;
}

interface Props {
  reportId: string | number;
  isOwner: boolean;
  currentUserId: number | null;
  onClose: () => void;
  onShare: () => void;
}

const ROLE_META = {
  admin:  { label: "Admin",  color: "bg-purple-100 text-purple-700", Icon: ShieldCheck },
  editor: { label: "Editor", color: "bg-blue-100 text-blue-700",   Icon: FileEdit },
  viewer: { label: "Viewer", color: "bg-slate-100 text-slate-600", Icon: Eye },
};

function RoleBadge({ role }: { role: "admin" | "editor" | "viewer" }) {
  const { label, color, Icon } = ROLE_META[role];
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${color}`}>
      <Icon size={11} />
      {label}
    </span>
  );
}

function Avatar({ email }: { email: string }) {
  const initials = email.slice(0, 2).toUpperCase();
  return (
    <div className="w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 text-sm font-semibold shrink-0">
      {initials}
    </div>
  );
}

export default function PermissionsPanel({ reportId, isOwner, currentUserId, onClose, onShare }: Props) {
  const [tab, setTab] = useState<"members" | "links" | "audit">("members");
  const [permissions, setPermissions] = useState<PermEntry[]>([]);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [accessLog, setAccessLog] = useState<AccessLogEntry[]>([]);
  const [accessStats, setAccessStats] = useState<any[]>([]);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<number | null>(null);
  const [cascadeTarget, setCascadeTarget] = useState<PermEntry | null>(null);
  const [roleChanging, setRoleChanging] = useState<number | null>(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [selectedUsers, setSelectedUsers] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (tab === "members") fetchPermissions();
    else if (tab === "links") fetchShareLinks();
    else if (tab === "audit") fetchAccessLog();
  }, [tab]);

  async function fetchPermissions() {
    setLoading(true);
    const res = await fetch(apiUrl(`/api/reports/${reportId}/permissions`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.ok) setPermissions(await res.json());
    else setError("加载失败");
    setLoading(false);
  }

  async function fetchShareLinks() {
    setLoading(true);
    const res = await fetch(apiUrl(`/api/reports/${reportId}/share-links`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.ok) setShareLinks(await res.json());
    else setError("加载失败");
    setLoading(false);
  }

  async function fetchAccessLog() {
    setLoading(true);
    const res = await fetch(apiUrl(`/api/reports/${reportId}/access-log`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.ok) {
      const data = await res.json();
      setAccessLog(data.logs);
      setAccessStats(data.stats);
      setAnomalies(data.anomalies);
    } else setError("加载失败");
    setLoading(false);
  }

  function hasGrantees(userId: number) {
    return permissions.some((p) => p.granted_by === userId);
  }

  function canRemove(entry: PermEntry) {
    if (isOwner) return true;
    return entry.granted_by === currentUserId;
  }

  async function doRemove(entry: PermEntry, cascade: boolean) {
    setRemoving(entry.user_id);
    setCascadeTarget(null);
    const res = await fetch(
      apiUrl(`/api/reports/${reportId}/permissions/${entry.user_id}?cascade=${cascade}`),
      { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } }
    );
    if (res.ok) await fetchPermissions();
    else {
      const d = await res.json();
      setError(d.error || "删除失败");
    }
    setRemoving(null);
  }

  function handleRemoveClick(entry: PermEntry) {
    if (hasGrantees(entry.user_id)) setCascadeTarget(entry);
    else doRemove(entry, false);
  }

  async function handleRoleChange(entry: PermEntry, newRole: string) {
    setRoleChanging(entry.user_id);
    const res = await fetch(apiUrl(`/api/reports/${reportId}/permissions/${entry.user_id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ role: newRole }),
    });
    if (res.ok) await fetchPermissions();
    else {
      const d = await res.json();
      setError(d.error || "修改失败");
    }
    setRoleChanging(null);
  }

  async function handleBatchRemove() {
    if (selectedUsers.size === 0) return;
    if (!confirm(`确定移除 ${selectedUsers.size} 个用户？`)) return;
    const res = await fetch(apiUrl(`/api/reports/${reportId}/permissions`), {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ userIds: Array.from(selectedUsers), cascade: false }),
    });
    if (res.ok) {
      setSelectedUsers(new Set());
      await fetchPermissions();
    } else {
      const d = await res.json();
      setError(d.error || "批量删除失败");
    }
  }

  async function handleRevokeLink(token: string) {
    if (!confirm("确定撤销此链接？")) return;
    const res = await fetch(apiUrl(`/api/reports/${reportId}/share-links/${token}`), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (res.ok) await fetchShareLinks();
    else setError("撤销失败");
  }

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  async function handleCopyLink(token: string) {
    const link = buildShareLink(token);
    await navigator.clipboard.writeText(link);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  return (
    <>
      <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 shrink-0">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">权限管理</h2>
              <p className="text-xs text-slate-500 mt-0.5">管理报告访问权限</p>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
              <X size={18} />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-100 px-6 shrink-0">
            {[
              { key: "members", label: "成员", Icon: Users },
              { key: "links", label: "邀请链接", Icon: Link2 },
              { key: "audit", label: "访问记录", Icon: Activity },
            ].map(({ key, label, Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key as any)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tab === key
                    ? "border-slate-900 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 size={22} className="animate-spin text-slate-400" />
              </div>
            ) : error ? (
              <p className="text-center py-10 text-red-500 text-sm">{error}</p>
            ) : tab === "members" ? (
              <MembersTab
                permissions={permissions}
                isOwner={isOwner}
                roleChanging={roleChanging}
                removing={removing}
                selectedUsers={selectedUsers}
                onToggleSelect={(uid) => {
                  const next = new Set(selectedUsers);
                  if (next.has(uid)) next.delete(uid);
                  else next.add(uid);
                  setSelectedUsers(next);
                }}
                onRoleChange={handleRoleChange}
                onRemove={handleRemoveClick}
                canRemove={canRemove}
              />
            ) : tab === "links" ? (
              <LinksTab
                links={shareLinks}
                copiedToken={copiedToken}
                onCopy={handleCopyLink}
                onRevoke={handleRevokeLink}
              />
            ) : (
              <AuditTab logs={accessLog} stats={accessStats} anomalies={anomalies} />
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-slate-100 shrink-0 flex gap-3">
            {tab === "members" && selectedUsers.size > 0 && isOwner && (
              <button
                onClick={handleBatchRemove}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700"
              >
                批量移除 ({selectedUsers.size})
              </button>
            )}
            {tab === "members" && (
              <button
                onClick={onShare}
                className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800"
              >
                + 添加用户
              </button>
            )}
            {tab === "links" && (
              <button
                onClick={() => setShowLinkModal(true)}
                className="flex-1 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800"
              >
                + 生成邀请链接
              </button>
            )}
          </div>
        </div>
      </div>

      {cascadeTarget && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <h3 className="text-base font-semibold text-slate-900 mb-2">移除 {cascadeTarget.email}</h3>
            <p className="text-sm text-slate-600 mb-5">该用户曾分享给其他人，请选择如何处理：</p>
            <div className="space-y-3 mb-5">
              <button
                onClick={() => doRemove(cascadeTarget, false)}
                className="w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-slate-400"
              >
                <p className="text-sm font-medium text-slate-800">仅移除该用户</p>
                <p className="text-xs text-slate-500 mt-0.5">下级转交 Owner</p>
              </button>
              <button
                onClick={() => doRemove(cascadeTarget, true)}
                className="w-full text-left p-3.5 rounded-xl border-2 border-red-100 hover:border-red-300"
              >
                <p className="text-sm font-medium text-red-600">级联移除全部下级</p>
                <p className="text-xs text-slate-500 mt-0.5">同时移除所有下级用户</p>
              </button>
            </div>
            <button
              onClick={() => setCascadeTarget(null)}
              className="w-full py-2 text-sm text-slate-500 hover:text-slate-700"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {showLinkModal && (
        <ShareLinkModal
          reportId={reportId}
          onClose={() => setShowLinkModal(false)}
          onCreated={() => { setShowLinkModal(false); fetchShareLinks(); }}
        />
      )}
    </>
  );
}

function MembersTab({ permissions, isOwner, roleChanging, removing, selectedUsers, onToggleSelect, onRoleChange, onRemove, canRemove }: any) {
  if (permissions.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <UserX size={32} className="mx-auto mb-3 opacity-40" />
        <p className="text-sm">暂未分享给任何人</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-50">
      {permissions.map((entry: PermEntry) => (
        <li key={entry.user_id} className="flex items-center gap-3 px-6 py-3.5 hover:bg-slate-50">
          {isOwner && (
            <input
              type="checkbox"
              checked={selectedUsers.has(entry.user_id)}
              onChange={() => onToggleSelect(entry.user_id)}
              className="w-4 h-4 rounded border-slate-300"
            />
          )}
          <Avatar email={entry.email} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">{entry.email}</p>
            <p className="text-xs text-slate-400 truncate">
              {entry.granted_by_email ? `由 ${entry.granted_by_email} 授权` : "由 Owner 授权"}
              {" · "}
              {new Date(entry.created_at).toLocaleDateString("zh-CN")}
            </p>
          </div>
          {isOwner ? (
            <div className="relative shrink-0">
              {roleChanging === entry.user_id ? (
                <Loader2 size={14} className="animate-spin text-slate-400" />
              ) : (
                <div className="relative">
                  <select
                    value={entry.role}
                    onChange={(e) => onRoleChange(entry, e.target.value)}
                    className="appearance-none text-xs font-medium pl-2 pr-6 py-1 rounded-full border border-slate-200 bg-white cursor-pointer"
                  >
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                  <ChevronDown size={10} className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                </div>
              )}
            </div>
          ) : (
            <RoleBadge role={entry.role} />
          )}
          {canRemove(entry) && (
            <button
              onClick={() => onRemove(entry)}
              disabled={removing === entry.user_id}
              className="shrink-0 p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 disabled:opacity-40"
            >
              {removing === entry.user_id ? <Loader2 size={15} className="animate-spin" /> : <UserX size={15} />}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function LinksTab({ links, copiedToken, onCopy, onRevoke }: any) {
  if (links.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <Link2 size={32} className="mx-auto mb-3 opacity-40" />
        <p className="text-sm">暂无邀请链接</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-50">
      {links.map((link: ShareLink) => {
        const expired = link.expires_at && new Date(link.expires_at) < new Date();
        const exhausted = link.max_uses !== null && link.use_count >= link.max_uses;
        const invalid = expired || exhausted;
        return (
          <li key={link.token} className={`px-6 py-4 ${invalid ? "opacity-50" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <RoleBadge role={link.role as any} />
                  {invalid && (
                    <span className="text-xs text-red-600 font-medium">已失效</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mb-2">
                  创建于 {new Date(link.created_at).toLocaleDateString("zh-CN")} · 由 {link.created_by_email}
                </p>
                <p className="text-xs text-slate-400">
                  {link.expires_at
                    ? `${new Date(link.expires_at).toLocaleDateString("zh-CN")} 过期`
                    : "永久有效"}
                  {" · "}
                  {link.max_uses === null
                    ? "不限次数"
                    : `${link.use_count}/${link.max_uses} 次`}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => onCopy(link.token)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                  title="复制链接"
                >
                  {copiedToken === link.token ? <Check size={15} className="text-green-600" /> : <Copy size={15} />}
                </button>
                <button
                  onClick={() => onRevoke(link.token)}
                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500"
                  title="撤销链接"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function AuditTab({ logs, stats, anomalies }: any) {
  return (
    <div className="p-6 space-y-6">
      {/* Stats */}
      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-4">
          {stats.map((s: any) => (
            <div key={s.action} className="p-4 bg-slate-50 rounded-xl">
              <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                {s.action === "view" ? "查看次数" : "下载次数"}
              </p>
              <p className="text-2xl font-bold text-slate-900">{s.count}</p>
              <p className="text-xs text-slate-400 mt-1">{s.unique_users} 位用户</p>
            </div>
          ))}
        </div>
      )}

      {/* Anomalies */}
      {anomalies.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-amber-600" />
            <p className="text-sm font-semibold text-amber-900">异常检测</p>
          </div>
          <ul className="text-xs text-amber-800 space-y-1">
            {anomalies.map((a: any, i: number) => (
              <li key={i}>
                {a.email} 在 1 小时内下载了 {a.cnt} 次
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Logs */}
      {logs.length === 0 ? (
        <p className="text-center py-10 text-slate-400 text-sm">暂无访问记录</p>
      ) : (
        <div>
          <h3 className="text-sm font-semibold text-slate-700 mb-3">最近访问</h3>
          <ul className="space-y-2 max-h-64 overflow-y-auto">
            {logs.map((log: AccessLogEntry, i: number) => (
              <li key={i} className="flex items-center justify-between text-xs py-2 px-3 bg-slate-50 rounded-lg">
                <span className="text-slate-700">{log.email}</span>
                <span className="text-slate-500">
                  {log.action === "view" ? "查看" : "下载"} ·{" "}
                  {new Date(log.created_at).toLocaleString("zh-CN")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
