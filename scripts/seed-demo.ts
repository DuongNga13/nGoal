/**
 * Idempotent demo data seeder for nGoal (Cloud Computing coursework).
 *
 * Uses the running nGoal HTTP API so authentication, password hashing,
 * default workflow columns, and invariants match real user flows.
 *
 * Usage:
 *   bun run db:seed
 *
 * Optional env vars:
 *   API_URL        (default: http://localhost:3010)
 *   APP_URL        (default: http://localhost:3001)
 *   DEMO_EMAIL     (default: demo@ngoal.test)
 *   DEMO_PASSWORD  (default: DemoPass123!)
 *   DEMO_NAME      (default: Demo Lecturer)
 */

const API_URL = (process.env.API_URL ?? 'http://localhost:3010').replace(/\/+$/, '');
const APP_URL = (process.env.APP_URL ?? 'http://localhost:3001').replace(/\/+$/, '');
const DEMO_EMAIL = process.env.DEMO_EMAIL ?? 'demo@ngoal.test';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'DemoPass123!';
const DEMO_NAME = process.env.DEMO_NAME ?? 'Demo Lecturer';
const PROJECT_KEY = 'CLD';
const PROJECT_NAME = 'Cloud Computing Tasks';

interface Column {
  id: number;
  name: string;
  stateType?: string;
}

interface Issue {
  id: number;
  title: string;
}

interface SampleTask {
  title: string;
  description: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  dueDate: string;
  target: 'todo' | 'in_progress' | 'done';
}

const SAMPLE_TASKS: SampleTask[] = [
  {
    title: 'Thiết kế sơ đồ kiến trúc Cloud Azure',
    description:
      'Vẽ luồng kết nối từ trình duyệt qua HTTPS đến Web, API, PostgreSQL và Observability.',
    priority: 'high',
    dueDate: '2026-12-15',
    target: 'done',
  },
  {
    title: 'Bổ sung endpoint kiểm tra sức khỏe GET /health',
    description: 'Kiểm tra kết nối PostgreSQL (SELECT 1) và trả HTTP 200/503 tương ứng.',
    priority: 'high',
    dueDate: '2026-12-20',
    target: 'done',
  },
  {
    title: 'Cấu hình biến môi trường và bảo mật .env',
    description: 'Đảm bảo không commit secret, mật khẩu hay connection string lên GitHub.',
    priority: 'urgent',
    dueDate: '2026-12-18',
    target: 'done',
  },
  {
    title: 'Đóng gói API và Web bằng Dockerfile v1.0',
    description:
      'Build image multi-stage từ apps/api/Dockerfile và apps/web/Dockerfile với tag v1.0.',
    priority: 'high',
    dueDate: '2026-12-22',
    target: 'in_progress',
  },
  {
    title: 'Triển khai ứng dụng lên nền tảng Azure',
    description:
      'Tạo Compute, Azure Database for PostgreSQL, cấu hình firewall chỉ mở cổng cần thiết.',
    priority: 'urgent',
    dueDate: '2026-12-21',
    target: 'todo',
  },
  {
    title: 'Thực nghiệm backup pg_dump và restore pg_restore',
    description:
      'Sao lưu database ngoal sang file .dump và khôi phục sang database mới để đối chiếu.',
    priority: 'medium',
    dueDate: '2026-12-28',
    target: 'todo',
  },
  {
    title: 'Thiết lập giám sát log, metrics và Budget Alert',
    description: 'Theo dõi CPU, RAM, số request/lỗi HTTP và tạo cảnh báo chi phí trên Azure.',
    priority: 'medium',
    dueDate: '2026-12-30',
    target: 'todo',
  },
  {
    title: 'Viết báo cáo PDF (10-20 trang) và quay video demo',
    description:
      'Tổng hợp kết quả kiểm thử T1-T7, chi phí 1 tháng, khó khăn và bài học kinh nghiệm.',
    priority: 'low',
    dueDate: '2027-01-05',
    target: 'todo',
  },
];

function extractCookies(res: Response): string {
  const getSetCookie = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const list = typeof getSetCookie === 'function' ? getSetCookie.call(res.headers) : [];
  if (list.length > 0) return list.map((c) => c.split(';')[0]).join('; ');
  const single = res.headers.get('set-cookie');
  return single ? single.split(';')[0] : '';
}

async function signInOrSignUp(): Promise<string> {
  const signIn = await fetch(`${API_URL}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: APP_URL },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD }),
  });
  if (signIn.ok) {
    console.log(`Signed in as existing demo user: ${DEMO_EMAIL}`);
    return extractCookies(signIn);
  }

  const signUp = await fetch(`${API_URL}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: APP_URL },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASSWORD, name: DEMO_NAME }),
  });
  if (!signUp.ok) {
    throw new Error(`Failed to sign up demo user (${signUp.status}): ${await signUp.text()}`);
  }
  console.log(`Created demo user: ${DEMO_EMAIL}`);
  return extractCookies(signUp);
}

function pickColumnId(columns: Column[], target: SampleTask['target']): number {
  const byType = (types: string[]) =>
    columns.find((c) => c.stateType && types.includes(c.stateType.toLowerCase()));
  const byName = (pattern: RegExp) => columns.find((c) => pattern.test(c.name));

  if (target === 'done') {
    return (
      byType(['completed', 'done']) ??
      byName(/done|complete/i) ??
      columns[columns.length - 1]
    ).id;
  }
  if (target === 'in_progress') {
    return (
      byType(['started', 'in_progress']) ??
      byName(/progress|doing/i) ??
      columns[Math.min(1, columns.length - 1)]
    ).id;
  }
  return (byType(['unstarted', 'backlog', 'todo']) ?? byName(/todo|backlog|open/i) ?? columns[0])
    .id;
}

async function main() {
  const health = await fetch(`${API_URL}/health`);
  if (!health.ok) {
    throw new Error(`API not healthy at ${API_URL}/health (HTTP ${health.status})`);
  }

  const cookie = await signInOrSignUp();
  const headers = { 'Content-Type': 'application/json', Cookie: cookie, Origin: APP_URL };

  // 1) Resolve default team
  const teamsRes = await fetch(`${API_URL}/teams`, { headers });
  if (!teamsRes.ok)
    throw new Error(`GET /teams failed (${teamsRes.status}): ${await teamsRes.text()}`);
  const teams = (await teamsRes.json()) as Array<{ id: number; name: string }>;
  if (!teams.length) throw new Error('Demo user has no team yet.');
  const teamId = teams[0].id;

  // 2) Ensure demo project exists
  const projectsRes = await fetch(`${API_URL}/projects`, { headers });
  if (!projectsRes.ok) throw new Error(`GET /projects failed (${projectsRes.status})`);
  const projects = (await projectsRes.json()) as Array<{ id: number; key: string }>;

  if (!projects.some((p) => p.key === PROJECT_KEY)) {
    const createProjRes = await fetch(`${API_URL}/teams/${teamId}/projects`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        key: PROJECT_KEY,
        name: PROJECT_NAME,
        description: 'Dự án mẫu phục vụ kiểm thử môn Cloud Computing & Cloud Database.',
      }),
    });
    if (!createProjRes.ok) {
      throw new Error(
        `POST /teams/${teamId}/projects failed (${createProjRes.status}): ${await createProjRes.text()}`,
      );
    }
    console.log(`Created project: ${PROJECT_KEY} (${PROJECT_NAME})`);
  } else {
    console.log(`Project already exists: ${PROJECT_KEY}`);
  }

  // 3) Read project columns and existing issues
  const projDetailRes = await fetch(`${API_URL}/projects/${PROJECT_KEY}`, { headers });
  if (!projDetailRes.ok) {
    throw new Error(
      `GET /projects/${PROJECT_KEY} failed (${projDetailRes.status}): ${await projDetailRes.text()}`,
    );
  }
  const projDetail = (await projDetailRes.json()) as { columns: Column[] };
  const columns = projDetail.columns ?? [];
  if (!columns.length) throw new Error(`Project ${PROJECT_KEY} has no workflow columns.`);

  const issuesRes = await fetch(`${API_URL}/projects/${PROJECT_KEY}/issues`, { headers });
  if (!issuesRes.ok) {
    throw new Error(`GET /projects/${PROJECT_KEY}/issues failed (${issuesRes.status})`);
  }
  const existingBody = (await issuesRes.json()) as Issue[] | { items?: Issue[]; issues?: Issue[] };
  const existingList = Array.isArray(existingBody)
    ? existingBody
    : (existingBody.items ?? existingBody.issues ?? []);
  const existingTitles = new Set(existingList.map((i) => i.title));

  // 4) Seed missing tasks idempotently
  let created = 0;
  for (const task of SAMPLE_TASKS) {
    if (existingTitles.has(task.title)) continue;
    const columnId = pickColumnId(columns, task.target);
    const res = await fetch(`${API_URL}/projects/${PROJECT_KEY}/issues`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
        columnId,
      }),
    });
    if (!res.ok) {
      throw new Error(`Failed to create task "${task.title}" (${res.status}): ${await res.text()}`);
    }
    created += 1;
  }

  console.log(
    `Seed complete: ${created} created, ${SAMPLE_TASKS.length - created} already existed.`,
  );
  console.log(`Demo login -> ${APP_URL}/login | email: ${DEMO_EMAIL} | project: ${PROJECT_KEY}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
