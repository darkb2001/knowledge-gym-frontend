"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRightIcon as ArrowRight, BookOpenIcon as BookOpen, CheckIcon as Check, ChartLineIcon as ChartLine, MagnifyingGlassIcon as MagnifyingGlass, RepeatIcon as Repeat, CompassIcon as Compass, GearSixIcon as GearSix, NotebookIcon as Notebook, SignOutIcon as SignOut, StackIcon as Stack, GaugeIcon as Gauge, TextAlignLeftIcon as TextAlignLeft, UserCircleIcon as UserCircle, UsersThreeIcon as UsersThree } from "@phosphor-icons/react";
import { ApiError, clearSession, ensureAccessToken, getAccessToken, hasUsableAccessToken, RefreshUnreachableError } from "@/lib/api-client";
import { logout, readStoredUser, verifySession } from "@/lib/auth";
import { LanguageSwitch, useLocale } from "@/components/locale";
import type { User } from "@/lib/types";
import { MountainScene } from "./MountainScene";
import { ThemeToggle } from "./theme";

const navigation = [
  { href: "/learn", label: "Chọn chủ đề", icon: Compass },
  { href: "/questions", label: "Thư viện câu hỏi", icon: BookOpen },
  { href: "/search", label: "Tìm kiếm", icon: MagnifyingGlass },
  { href: "/review", label: "Ôn tập hôm nay", icon: Repeat },
  { href: "/mock-interview", label: "Luyện phỏng vấn", icon: UsersThree },
  { href: "/english", label: "Phòng học tiếng Anh", icon: BookOpen },
  { href: "/dashboard", label: "Tiến độ học tập", icon: ChartLine },
  { href: "/profile", label: "Hồ sơ", icon: UserCircle },
  { href: "/notes", label: "Ghi chú", icon: Notebook },
  { href: "/blog", label: "Bài viết", icon: TextAlignLeft },
];

function Brand() {
  return <Link href="/learn" className="inline-flex min-w-0 max-w-full items-center gap-2.5 text-strong sm:gap-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent sm:h-10 sm:w-10"><Stack size={22} weight="bold" aria-hidden /></span>
    <span className="truncate text-base font-semibold leading-tight tracking-[-0.035em] sm:text-[17px]">Knowledge Gym<span className="text-accent">.</span></span>
  </Link>;
}

function Navigation({ user, onNavigate }: { user: User | null; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t, locale } = useLocale();
  const adminLabels: Record<string, string> = { "/admin/content": "Content library", "/admin/blog": "Blog & AI drafts", "/admin/users": "Accounts, comments & learning", "/admin/knowledge": "AI knowledge intake", "/admin/knowledge/drafts": "AI learning drafts", "/admin/system": "System administration", "/admin/architecture": "Architecture & auth flows", "/admin/design-patterns": "Applied design patterns", "/admin/rate-limit": "API gateway rate limiting" };
  const admin = user?.role === "ADMIN" || user?.role === "ROLE_ADMIN";
  const links = (items: typeof navigation) => items.map(({ href, label, icon: Icon }) => {
    const active = (pathname === href || pathname.startsWith(href + "/")) && !items.some(item => item.href !== href && item.href.startsWith(href + "/") && (pathname === item.href || pathname.startsWith(item.href + "/")));
    return <Link key={href} href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors ${active ? "bg-sage text-strong" : "text-body hover:bg-surface/60 hover:text-strong"}`}><Icon size={19} className="shrink-0" weight={active ? "fill" : "regular"} aria-hidden /><span className="min-w-0">{locale === "en" && adminLabels[href] ? adminLabels[href] : t(label)}</span></Link>;
  });
  // Khách vãng lai chỉ thấy mục công khai — tránh bấm vào link rồi bị đá về /login.
  const learnerLinks = user ? navigation : navigation.filter(item => item.href === "/blog");
  const adminGroups: { label: string; items: typeof navigation }[] = [
    {
      label: "Thư viện & người học",
      items: [
        { href: "/admin/content", label: "Quản trị thư viện", icon: BookOpen },
        { href: "/admin/users", label: "Tài khoản, bình luận & dữ liệu học", icon: UserCircle },
      ],
    },
    {
      label: "Nội dung & AI",
      items: [
        { href: "/admin/blog", label: "Bài viết & hàng chờ AI", icon: Notebook },
        { href: "/admin/knowledge", label: "AI thu nạp kiến thức", icon: GearSix },
        { href: "/admin/knowledge/drafts", label: "Duyệt nội dung AI", icon: Check },
      ],
    },
    {
      label: "Hệ thống",
      items: [
        { href: "/admin/system", label: "Hệ thống & tìm kiếm", icon: GearSix },
        { href: "/admin/architecture", label: "Kiến trúc & xác thực", icon: Stack },
        { href: "/admin/design-patterns", label: "Design patterns", icon: Stack },
        { href: "/admin/rate-limit", label: "Rate limit API gateway", icon: Gauge },
      ],
    },
  ];
  return <nav aria-label={t("Điều hướng chính")} className="space-y-1">
    {links(learnerLinks)}
    {admin && <div className="mt-7 space-y-5 border-t border-line pt-5">{adminGroups.map(group => (
      <div key={group.label}>
        <p className="mb-2 px-3.5 text-xs font-medium text-subtle">{t("Công cụ quản trị")} · {t(group.label)}</p>
        {links(group.items)}
      </div>
    ))}</div>}
  </nav>;
}

export function AppHeader({ user }: { user: User | null }) {
  const router = useRouter();
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function onLogout() {
    setBusy(true);
    try { await logout(); } catch { setError(t("Không kết nối được máy chủ. Thử lại.")); }
    finally { setBusy(false); router.replace("/login"); }
  }
  return <header className="scenic-app-header border-b border-line/70">
    <div className="flex min-h-[64px] items-center justify-between gap-2 px-4 sm:min-h-[76px] sm:gap-3 sm:px-8 xl:px-12">
      <div className="min-w-0 lg:hidden"><Brand /></div>
      <p className="hidden text-sm text-subtle lg:block">{t("Không gian học của bạn")}</p>
      <div className="flex shrink-0 items-center gap-2 sm:gap-5">
        <div className="hidden sm:block"><ThemeToggle /></div>
        <LanguageSwitch />
        {user ? <><span className="hidden max-w-40 truncate text-sm font-medium text-strong sm:inline">{user.displayName}</span><button type="button" onClick={onLogout} disabled={busy} aria-label={t("Đăng xuất")} title={t("Đăng xuất")} className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-subtle hover:bg-muted disabled:opacity-50"><SignOut size={20} aria-hidden /></button></> : <Link href="/login" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-accent hover:bg-muted" aria-label={t("Đăng nhập")}><UserCircle size={21} className="sm:hidden" aria-hidden /><span className="hidden text-sm font-medium sm:inline">{t("Đăng nhập")}</span></Link>}
      </div>
    </div>
    {error && <p role="alert" className="px-5 pb-3 text-sm text-danger">{error}</p>}
  </header>;
}

export function AppFrame({ user, children }: { user: User | null; children: ReactNode }) {
  const { t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const [currentUser, setCurrentUser] = useState(user);
  useEffect(() => {
    setCurrentUser(user);
    const update = () => setCurrentUser(readStoredUser());
    window.addEventListener("kg:user-changed", update);
    return () => window.removeEventListener("kg:user-changed", update);
  }, [user]);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  return <div className="kg-shell lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
    <a href="#main-content" className="fixed left-5 top-3 z-50 -translate-y-24 rounded-lg bg-accent px-4 py-3 text-on-accent focus:translate-y-0">{t("Đi đến nội dung")}</a>
    <aside className="sticky top-0 hidden h-[100dvh] flex-col overflow-y-auto border-r border-line/70 bg-sand/60 px-4 py-7 lg:flex">
      <div className="mb-10 px-3"><Brand /></div>
      <Navigation user={currentUser} />
      <div className="mt-auto px-3 pt-8"><p className="text-sm font-medium leading-relaxed text-strong">{t("Chọn điều muốn hiểu. Luyện cho đến khi nhớ.")}</p><p className="mt-3 text-xs leading-relaxed text-subtle">{t("Nội dung học giữ nguyên ngôn ngữ gốc.")}</p></div>
    </aside>
    <div className="flex min-h-[100dvh] min-w-0 flex-col">
      <AppHeader user={currentUser} />
      <div className="scenic-mobile-nav border-b border-line/70 px-5 py-2 lg:hidden"><div className="flex items-center justify-between gap-3"><button type="button" aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(open => !open)} className="flex min-h-11 items-center gap-2 text-sm font-medium text-strong"><TextAlignLeft size={20} aria-hidden />{t(menuOpen ? "Đóng điều hướng" : "Mở điều hướng")}</button><div className="sm:hidden"><ThemeToggle /></div></div>{menuOpen && <div id="mobile-navigation" className="pb-3"><Navigation user={currentUser} onNavigate={() => setMenuOpen(false)} /></div>}</div>
      <main id="main-content" tabIndex={-1} className="kg-main outline-none">{children}</main>
    </div>
  </div>;
}

/** Public reading routes remain public; no auth bypass or refresh request is introduced. */
export function PublicShell({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { setUser(readStoredUser()); }, []);
  return <AppFrame user={user}>{children}</AppFrame>;
}

/**
 * Chỉ tin phiên sau khi server xác nhận.
 *
 * Cache theo **giá trị access token**: điều hướng trong app không gọi lại `GET /users/me`, nhưng mỗi
 * lần token được đổi mới (hoặc tab mới) thì kiểm tra lại — nên token hết hạn/thu hồi không thể
 * "đi tiếp" bằng dữ liệu cũ trong sessionStorage.
 */
let verifiedToken: string | null = null;

async function verifySessionOnce(): Promise<void> {
  const token = getAccessToken();
  if (token && token === verifiedToken) return;
  await verifySession();
  verifiedToken = getAccessToken();
}

/** Chặn trang nội bộ: bắt buộc có access token **còn hạn** + server xác nhận phiên. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { t } = useLocale();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const refreshed = await ensureAccessToken();
        if (cancelled) return;
        if (!refreshed || !hasUsableAccessToken()) {
          verifiedToken = null;
          router.replace("/login");
          return;
        }
        await verifySessionOnce();
        if (cancelled) return;
        setUser(readStoredUser());
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          // Token/phiên đã chết ở tầng API — dọn phiên và đưa về đăng nhập.
          verifiedToken = null;
          clearSession();
          router.replace("/login");
          return;
        }
        setRestoreError(err instanceof RefreshUnreachableError ? "Không kết nối được máy chủ để làm mới phiên" : "Không kết nối được máy chủ. Thử lại.");
      }
    })();
    return () => { cancelled = true; };
  }, [router]);
  if (restoreError) return <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-canvas px-5"><p className="max-w-lg text-center text-danger" role="alert">{t(restoreError)}</p><button type="button" className="kg-secondary" onClick={() => window.location.reload()}>{t("Thử lại")}</button><Link href="/login" className="inline-flex min-h-11 items-center text-accent underline">{t("← Quay lại đăng nhập")}</Link><LanguageSwitch /></main>;
  if (!ready) return <main className="flex min-h-[100dvh] items-center justify-center bg-canvas text-subtle"><p role="status">{t("Đang mở phòng tập…")}</p></main>;
  return <AppFrame user={user}>{children}</AppFrame>;
}

function AdminGate({ children }: { children: ReactNode }) {
  const { locale, t } = useLocale();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    const update = () => setUser(readStoredUser());
    update();
    window.addEventListener("kg:user-changed", update);
    return () => window.removeEventListener("kg:user-changed", update);
  }, []);
  if (user === undefined) return <p role="status">{t("Đang tải…")}</p>;
  if (user?.role !== "ADMIN" && user?.role !== "ROLE_ADMIN") return <section className="kg-panel"><h1 className="kg-page-heading">{locale === "en" ? "Admin access required" : "Cần quyền quản trị"}</h1><p className="mt-4 text-subtle">{locale === "en" ? "This workspace is available to administrators only." : "Khu vực này chỉ dành cho tài khoản quản trị."}</p><Link href="/learn" className="kg-secondary mt-5">{t("Chọn chủ đề")}</Link></section>;
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  return <RequireAuth><AdminGate>{children}</AdminGate></RequireAuth>;
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { t } = useLocale();
  return <div className="auth-layout">
    <header className="auth-header"><Brand /><div className="auth-tools"><ThemeToggle /><LanguageSwitch /></div></header>
    <div className="auth-stage"><div className="auth-card">
      <aside className="auth-story"><MountainScene portrait /><div className="auth-story-copy"><h2>{t("Học theo cách của bạn.")}</h2><p>{t("Một nơi để ôn kiến thức, thử sức và lưu lại những điều bạn học được.")}</p><div className="auth-story-note"><BookOpen size={18} aria-hidden /><span>{t("Đọc một chút. Hiểu thêm một chút.")}</span></div></div></aside>
      <main className="auth-form"><h1>{t(title)}</h1>{subtitle && <p className="auth-subtitle">{t(subtitle)}</p>}<div className="auth-fields">{children}</div></main>
    </div></div>
  </div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useLocale();
  return <label className="mb-5 block text-sm font-medium text-strong"><span className="mb-2 block">{t(label)}</span>{children}</label>;
}

export function PageHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  const { t } = useLocale();
  return <header className="mb-7 flex flex-wrap items-start justify-between gap-4 sm:mb-8"><div className="min-w-0 max-w-3xl"><h1 className="kg-page-heading">{t(title)}</h1>{description && <p className="kg-intro">{t(description)}</p>}</div>{action}</header>;
}

export function ContentLanguageNotice() {
  const { t } = useLocale();
  return <p className="mt-5 text-xs text-subtle">{t("Nội dung học giữ nguyên ngôn ngữ gốc.")}</p>;
}

export const inputClass = "kg-field";
export const primaryBtnClass = "kg-button w-full";
export const ghostBtnClass = "kg-secondary w-full";
export { ArrowRight };
