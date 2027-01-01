export interface SalaryPageDef {
  slug: string;
  label: string;
  genitive: string;
  role?: string;
  tag?: string;
  hubSlug: string;
}

export const SALARY_PAGES: SalaryPageDef[] = [
  // Направления (16)
  { slug: "backend", label: "Backend", genitive: "Backend-разработчика", role: "backend", hubSlug: "backend" },
  { slug: "frontend", label: "Frontend", genitive: "Frontend-разработчика", role: "frontend", hubSlug: "frontend" },
  { slug: "fullstack", label: "Fullstack", genitive: "Fullstack-разработчика", role: "fullstack", hubSlug: "fullstack" },
  { slug: "mobile", label: "Mobile", genitive: "Mobile-разработчика", role: "mobile", hubSlug: "mobile" },
  { slug: "devops", label: "DevOps / SRE", genitive: "DevOps-инженера", role: "devops", hubSlug: "devops" },
  { slug: "qa", label: "QA", genitive: "QA-инженера и тестировщика", role: "qa", hubSlug: "qa" },
  { slug: "data-ml", label: "Data / ML", genitive: "Data Scientist и ML-инженера", role: "data_ml", hubSlug: "data-ml" },
  { slug: "analytics", label: "Аналитика", genitive: "IT-аналитика (системного и продуктового)", role: "analytics", hubSlug: "analytics" },
  { slug: "product", label: "Product Manager", genitive: "Product Manager", role: "product", hubSlug: "product" },
  { slug: "project", label: "Project Manager", genitive: "Project Manager в IT", role: "project", hubSlug: "project" },
  { slug: "design", label: "UX/UI Дизайн", genitive: "UX/UI-дизайнера", role: "design", hubSlug: "design" },
  { slug: "security", label: "Инфобез / AppSec", genitive: "специалиста по информационной безопасности", role: "security", hubSlug: "security" },
  { slug: "1c", label: "1С", genitive: "1С-разработчика", role: "1c", hubSlug: "1c" },
  { slug: "architecture", label: "Архитектор", genitive: "IT-архитектора (Solution / Enterprise)", role: "architecture", hubSlug: "architecture" },
  { slug: "gamedev", label: "GameDev", genitive: "GameDev-разработчика", role: "gamedev", hubSlug: "gamedev" },
  { slug: "management", label: "CTO / Team Lead", genitive: "Team Lead и IT-руководителя", role: "management", hubSlug: "management" },
  // Топ технологии (14)
  { slug: "python", label: "Python", genitive: "Python-разработчика", tag: "python", hubSlug: "python" },
  { slug: "go", label: "Go (Golang)", genitive: "Go-разработчика", tag: "go", hubSlug: "go" },
  { slug: "java", label: "Java", genitive: "Java-разработчика", tag: "java", hubSlug: "java" },
  { slug: "typescript", label: "TypeScript", genitive: "TypeScript-разработчика", tag: "typescript", hubSlug: "typescript" },
  { slug: "react", label: "React", genitive: "React-разработчика", tag: "react", hubSlug: "react" },
  { slug: "kubernetes", label: "Kubernetes", genitive: "инженера с Kubernetes", tag: "kubernetes", hubSlug: "kubernetes" },
  { slug: "postgresql", label: "PostgreSQL", genitive: "разработчика с PostgreSQL", tag: "postgresql", hubSlug: "postgresql" },
  { slug: "cpp", label: "C++", genitive: "C++-разработчика", tag: "c++", hubSlug: "cpp" },
  { slug: "csharp", label: "C# / .NET", genitive: "C# / .NET-разработчика", tag: "c#", hubSlug: "csharp" },
  { slug: "php", label: "PHP", genitive: "PHP-разработчика", tag: "php", hubSlug: "php" },
  { slug: "ios", label: "iOS (Swift)", genitive: "iOS-разработчика", tag: "ios", hubSlug: "ios" },
  { slug: "android", label: "Android (Kotlin)", genitive: "Android-разработчика", tag: "android", hubSlug: "android" },
  { slug: "flutter", label: "Flutter", genitive: "Flutter-разработчика", tag: "flutter", hubSlug: "flutter" },
  { slug: "llm", label: "AI / LLM", genitive: "AI / LLM-инженера", tag: "llm", hubSlug: "llm" },
];

export function getSalaryPage(slug: string): SalaryPageDef | undefined {
  return SALARY_PAGES.find((p) => p.slug === slug);
}
