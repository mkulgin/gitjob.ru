from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field, field_validator
from app.currency import CurrencyCode, normalize_currency

RoleCategory = Literal[
    "backend", "frontend", "fullstack", "devops", "qa",
    "data_ml", "mobile", "product", "project", "design", "analytics", "security", "management", "architecture", "support", "gamedev", "1c", "other"
]
GradeType = Literal["intern", "junior", "middle", "senior", "lead", "any"]
WorkFormatType = Literal["remote", "hybrid", "office", "unknown"]
EmploymentType = Literal["fulltime", "freelance", "parttime"]
ContractType = Literal["tk_rf", "gph", "ip", "self_employed", "b2b", "internship"]


class NormalizedVacancy(BaseModel):
    has_clear_tasks: bool = Field(description="True если в посте понятно, какие задачи предстоит решать")
    title: str = Field(description="Короткое чистое название роли на русском, без мусора и хештегов")
    task_summary: str = Field(description="1-2 ёмких предложения на русском: что конкретно предстоит делать в проекте")
    company: str | None = Field(default=None, description="Название компании, если указано")
    role_category: RoleCategory = Field(default="other")
    grade: GradeType = Field(default="any")
    work_format: WorkFormatType = Field(default="unknown")
    employment_type: EmploymentType = Field(default="fulltime", description="fulltime (в штат/постоянная), freelance (разовый заказ/подряд), parttime (частичная)")
    contract_types: list[str] = Field(default_factory=list, description="Способы оформления: tk_rf, gph, ip, self_employed, b2b, internship (может быть несколько или пустой список)")
    location: str | None = Field(default=None, description="Город или страна, например Москва, СПб, СНГ")
    office_address: str | None = Field(default=None, description="Точный адрес офиса (улица, дом, БЦ или станция метро), если явно указан в вакансии")
    salary_from: int | None = Field(default=None, description="Нижняя граница ЗП в месяц (целое число)")
    salary_to: int | None = Field(default=None, description="Верхняя граница ЗП в месяц (целое число)")
    salary_currency: CurrencyCode | None = Field(default=None)

    @field_validator("salary_currency", mode="before")
    @classmethod
    def _coerce_currency(cls, v):
        return normalize_currency(v)
    is_english: bool = Field(default=False, description="True если вакансия на английском или требует свободный English")
    tags: list[str] = Field(default_factory=list, description="До 6 нормализованных тегов в нижнем регистре для SEO и поиска, например python, kubernetes, react")
    apply_url: str | None = Field(default=None, description="Прямая ссылка для отклика (hh, habr, форма и т.п.), если есть в тексте")
    contact: str | None = Field(default=None, description="Контакт HR/тимлида (@username или email), если есть")
    details: str = Field(description="Чистое структурированное описание вакансии (задачи, требования, условия) без подвала канала и спама")
    fit_quiz: list[dict] = Field(default_factory=list, description="3 нетривиальных прикладных блиц-вопроса по стеку и задачам вакансии")


class VacancyOut(BaseModel):
    id: int
    title: str
    task_summary: str
    company: str | None
    role_category: str
    grade: str
    work_format: str
    employment_type: str = "fulltime"
    contract_types: list[str] = Field(default_factory=list)
    location: str | None
    country_code: str | None = None
    office_address: str | None = None
    geo_lat: float | None = None
    geo_lon: float | None = None
    metro: str | None = None
    salary_from: int | None
    salary_to: int | None
    salary_currency: str | None
    is_english: bool
    tags: list[str]
    details: str
    apply_url: str | None
    contact: str | None
    source_url: str
    source_kind: str = "telegram"
    published_at: datetime
    contact_posts_30d: int = 0
    contact_repeats_30d: int = 0
    contact_entity: str | None = None
    contact_key: str | None = None
    has_fit_quiz: bool = False

    model_config = {"from_attributes": True}
